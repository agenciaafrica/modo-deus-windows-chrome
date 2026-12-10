#!/usr/bin/env python3
"""
win-auto: Universal Windows Desktop Automation CLI (Shizuku for Windows)
Uses Windows UI Automation (uiautomation), PyAutoGUI, psutil, and pyperclip.
Outputs compact JSON for maximum token economy.
"""

import argparse
import json
import os
import subprocess
import sys
import time
import warnings

warnings.filterwarnings("ignore")

import pyautogui
import psutil
import pyperclip
import uiautomation as auto
import win32gui
import win32process

pyautogui.FAILSAFE = False


def out(data, code=0):
    print(json.dumps(data, ensure_ascii=False, indent=2))
    sys.exit(code)


def get_windows():
    fg_handle = win32gui.GetForegroundWindow()
    results = []

    def enum_cb(hwnd, _):
        if not win32gui.IsWindowVisible(hwnd):
            return
        title = (win32gui.GetWindowText(hwnd) or "").strip()
        if not title:
            return
        left, top, right, bottom = win32gui.GetWindowRect(hwnd)
        if right - left <= 0 or bottom - top <= 0:
            return
        _, pid = win32process.GetWindowThreadProcessId(hwnd)
        results.append({
            "title": title,
            "pid": pid,
            "class": win32gui.GetClassName(hwnd),
            "handle": hwnd,
            "active": hwnd == fg_handle,
            "rect": [left, top, right, bottom],
        })

    win32gui.EnumWindows(enum_cb, None)
    return results


def find_window(title_substr=None):
    if not title_substr:
        return auto.GetForegroundControl()
    target = title_substr.lower()
    root = auto.GetRootControl()
    for ctrl in root.GetChildren():
        try:
            if ctrl.Name and target in ctrl.Name.lower():
                return ctrl
        except Exception:
            continue
    return None


def dump_tree(ctrl, max_depth=4):
    nodes = []
    interactive_types = {
        "ButtonControl", "EditControl", "CheckBoxControl", "RadioButtonControl",
        "ComboBoxControl", "ListItemControl", "MenuItemControl", "TabItemControl",
        "HyperlinkControl", "TreeItemControl", "SliderControl", "DataItemControl",
        "TextControl", "DocumentControl"
    }

    def walk(c, depth):
        if depth > max_depth or len(nodes) >= 250:
            return
        try:
            ctype = c.ControlTypeName
            name = (c.Name or "").strip()
            rect = c.BoundingRectangle
            if ctype in interactive_types and (name or ctype == "EditControl") and rect.width() > 0 and rect.height() > 0:
                entry = {
                    "type": ctype.replace("Control", ""),
                    "name": name[:120],
                    "center": [int((rect.left + rect.right) / 2), int((rect.top + rect.bottom) / 2)],
                    "rect": [rect.left, rect.top, rect.right, rect.bottom],
                }
                if c.AutomationId:
                    entry["id"] = c.AutomationId
                nodes.append(entry)
            for child in c.GetChildren():
                walk(child, depth + 1)
        except Exception:
            pass

    walk(ctrl, 0)
    return nodes


def cmd_windows(args):
    out({"windows": get_windows()})


def cmd_tree(args):
    win = find_window(args.window)
    if not win:
        out({"ok": False, "error": f"Window not found: {args.window}"}, 1)
    nodes = dump_tree(win, max_depth=args.depth)
    out({
        "ok": True,
        "window": win.Name,
        "pid": win.ProcessId,
        "count": len(nodes),
        "elements": nodes,
    })


def cmd_focus(args):
    win = find_window(args.window)
    if not win:
        out({"ok": False, "error": f"Window not found: {args.window}"}, 1)
    try:
        win.SetFocus()
        win.SetActive()
    except Exception:
        pass
    out({"ok": True, "focused": win.Name, "pid": win.ProcessId})


def cmd_launch(args):
    try:
        os.startfile(args.target)
        out({"ok": True, "launched": args.target})
    except Exception:
        p = subprocess.Popen(args.target, shell=True)
        out({"ok": True, "launched": args.target, "pid": p.pid})


def cmd_click_ui(args):
    win = find_window(args.window)
    if not win:
        out({"ok": False, "error": f"Window not found: {args.window}"}, 1)
    nodes = dump_tree(win, max_depth=args.depth)
    q = args.name.lower()
    t = args.type.lower() if args.type else None
    match = None
    for n in nodes:
        if q in n["name"].lower() and (not t or n["type"].lower() == t):
            match = n
            break
    if not match:
        out({"ok": False, "error": f"Element not found: {args.name}", "window": win.Name}, 1)
    x, y = match["center"]
    if args.double:
        pyautogui.doubleClick(x, y)
    else:
        pyautogui.click(x, y, button=args.button)
    out({"ok": True, "clicked": match})


def cmd_click(args):
    if args.double:
        pyautogui.doubleClick(args.x, args.y)
    else:
        pyautogui.click(args.x, args.y, button=args.button)
    out({"ok": True, "x": args.x, "y": args.y, "button": args.button, "double": args.double})


def cmd_type(args):
    # Clipboard paste ensures full Portuguese/Unicode support
    old_clip = ""
    try:
        old_clip = pyperclip.paste()
    except Exception:
        pass
    pyperclip.copy(args.text)
    time.sleep(0.05)
    pyautogui.hotkey("ctrl", "v")
    time.sleep(0.05)
    if args.enter:
        pyautogui.press("enter")
    try:
        pyperclip.copy(old_clip)
    except Exception:
        pass
    out({"ok": True, "typed_len": len(args.text), "enter": args.enter})


def cmd_hotkey(args):
    pyautogui.hotkey(*args.keys)
    out({"ok": True, "keys": args.keys})


def cmd_scroll(args):
    pyautogui.scroll(args.amount)
    out({"ok": True, "amount": args.amount})


def cmd_screenshot(args):
    img = pyautogui.screenshot()
    path = os.path.abspath(args.path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    out({"ok": True, "path": path, "size": list(img.size)})


def cmd_clipboard(args):
    if args.action == "get":
        out({"ok": True, "text": pyperclip.paste()})
    else:
        pyperclip.copy(args.text or "")
        out({"ok": True, "set_len": len(args.text or "")})


def cmd_kill(args):
    target = args.target.lower()
    killed = []
    for p in psutil.process_iter(["pid", "name"]):
        try:
            if str(p.info["pid"]) == target or (p.info["name"] and target in p.info["name"].lower()):
                p.terminate()
                killed.append(p.info)
        except Exception:
            continue
    out({"ok": True, "killed": killed})


def cmd_batch(args):
    actions = json.loads(args.actions_json)
    results = []
    for act in actions:
        t = act.get("type")
        if t == "wait":
            time.sleep(act.get("ms", 500) / 1000.0)
            results.append({"type": "wait", "ok": True})
        elif t == "launch":
            os.startfile(act["target"])
            results.append({"type": "launch", "target": act["target"], "ok": True})
        elif t == "focus":
            win = find_window(act.get("window"))
            if win:
                win.SetFocus()
                results.append({"type": "focus", "window": win.Name, "ok": True})
            else:
                results.append({"type": "focus", "ok": False})
        elif t == "click":
            pyautogui.click(act["x"], act["y"], button=act.get("button", "left"))
            results.append({"type": "click", "x": act["x"], "y": act["y"], "ok": True})
        elif t == "type":
            pyperclip.copy(act["text"])
            time.sleep(0.05)
            pyautogui.hotkey("ctrl", "v")
            if act.get("enter"):
                pyautogui.press("enter")
            results.append({"type": "type", "ok": True})
        elif t == "hotkey":
            pyautogui.hotkey(*act["keys"])
            results.append({"type": "hotkey", "keys": act["keys"], "ok": True})
        elif t == "screenshot":
            img = pyautogui.screenshot()
            path = os.path.abspath(act["path"])
            img.save(path)
            results.append({"type": "screenshot", "path": path, "ok": True})
    out({"ok": True, "results": results})


def main():
    parser = argparse.ArgumentParser(prog="win-auto", description="Universal Windows Desktop Automation CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("windows", help="List visible top-level windows").set_defaults(func=cmd_windows)

    p_tree = sub.add_parser("tree", help="Dump UI Automation tree of active or matching window")
    p_tree.add_argument("window", nargs="?", default=None)
    p_tree.add_argument("--depth", type=int, default=4)
    p_tree.set_defaults(func=cmd_tree)

    p_focus = sub.add_parser("focus", help="Focus window by title substring")
    p_focus.add_argument("window")
    p_focus.set_defaults(func=cmd_focus)

    p_launch = sub.add_parser("launch", help="Launch app, file, or command")
    p_launch.add_argument("target")
    p_launch.set_defaults(func=cmd_launch)

    p_cui = sub.add_parser("click-ui", help="Click UI element by name")
    p_cui.add_argument("name")
    p_cui.add_argument("--window", default=None)
    p_cui.add_argument("--type", default=None)
    p_cui.add_argument("--depth", type=int, default=5)
    p_cui.add_argument("--button", default="left")
    p_cui.add_argument("--double", action="store_true")
    p_cui.set_defaults(func=cmd_click_ui)

    p_click = sub.add_parser("click", help="Click screen coordinates")
    p_click.add_argument("x", type=int)
    p_click.add_argument("y", type=int)
    p_click.add_argument("--button", default="left")
    p_click.add_argument("--double", action="store_true")
    p_click.set_defaults(func=cmd_click)

    p_type = sub.add_parser("type", help="Type Unicode text")
    p_type.add_argument("text")
    p_type.add_argument("--enter", action="store_true")
    p_type.set_defaults(func=cmd_type)

    p_hk = sub.add_parser("hotkey", help="Press hotkey combination")
    p_hk.add_argument("keys", nargs="+")
    p_hk.set_defaults(func=cmd_hotkey)

    p_sc = sub.add_parser("scroll", help="Scroll mouse wheel")
    p_sc.add_argument("amount", type=int)
    p_sc.set_defaults(func=cmd_scroll)

    p_ss = sub.add_parser("screenshot", help="Capture full screen screenshot")
    p_ss.add_argument("path")
    p_ss.set_defaults(func=cmd_screenshot)

    p_cb = sub.add_parser("clipboard", help="Get or set clipboard")
    p_cb.add_argument("action", choices=["get", "set"])
    p_cb.add_argument("text", nargs="?", default="")
    p_cb.set_defaults(func=cmd_clipboard)

    p_kill = sub.add_parser("kill", help="Terminate process by name or PID")
    p_kill.add_argument("target")
    p_kill.set_defaults(func=cmd_kill)

    p_batch = sub.add_parser("batch", help="Run JSON batch of actions")
    p_batch.add_argument("actions_json")
    p_batch.set_defaults(func=cmd_batch)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
