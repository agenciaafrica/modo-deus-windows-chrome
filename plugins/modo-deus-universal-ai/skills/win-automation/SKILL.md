---
name: win-automation
description: Full Windows desktop automation (Shizuku for Windows) via Windows UI Automation (UIA), PyWinAuto, PyAutoGUI, psutil, and pyperclip. Use to control any native Windows app, inspect window UI trees, click buttons, type Unicode text, press hotkeys, manage windows/processes, and run batched desktop workflows.
---

# Windows Desktop Automation (`win-auto`)

Global CLI installed at `C:\Users\Agência AFRICA\.gemini\config\plugins\modo-deus-universal-ai\bin\win-auto.cmd` (or `python "C:\Users\Agência AFRICA\.gemini\config\plugins\modo-deus-universal-ai\scripts\win-auto.py"`).

## Commands
- `win-auto windows` — list all visible top-level windows (title, pid, active, rect) as compact JSON.
- `win-auto tree [window_title] [--depth 4]` — dump UI Automation (UIA) elements (buttons, inputs, menus, coordinates) of the active or matching window.
- `win-auto focus "<window_title>"` — focus a window.
- `win-auto launch "<app_or_file_or_url>"` — launch any Windows app or file.
- `win-auto click-ui "<element_name>" [--window "<title>"] [--type Button|Edit|MenuItem] [--double]` — find and click a UI element by name.
- `win-auto click <x> <y> [--button left|right] [--double]` — click screen coordinates.
- `win-auto type "<text>" [--enter]` — type full Unicode/PT-BR text via clipboard paste.
- `win-auto hotkey <k1> <k2> ...` — send keyboard shortcut (e.g. `win-auto hotkey win r`, `win-auto hotkey ctrl c`).
- `win-auto scroll <amount>` — scroll mouse wheel.
- `win-auto screenshot "<path.png>"` — capture full screen screenshot.
- `win-auto clipboard get|set ["<text>"]` — read/write Windows clipboard.
- `win-auto kill "<process_name_or_pid>"` — terminate a process.
- `win-auto batch '<json_array>'` — run multiple desktop actions (`launch`, `wait`, `focus`, `click`, `type`, `hotkey`, `screenshot`) in one call.
