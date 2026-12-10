---
name: windows-mcp
description: Operate the user's real interactive Windows desktop via the local Windows-MCP server (http://127.0.0.1:8000/mcp) running as the persistent Scheduled Task `windows-mcp-server`. Use when opening native apps, inspecting UI trees, clicking buttons, typing, sending shortcuts, or automating Windows tasks outside isolated terminal sessions.
---

# Windows-MCP Interactive Desktop Skill

## Endpoint & Service
- **MCP Endpoint**: `http://127.0.0.1:8000/mcp` (`streamable-http`)
- **Scheduled Task**: `windows-mcp-server` (runs 24/7 at every login with `ExecutionTimeLimit = PT0S`, `RestartCount = 3`)
- **Project & Venv**: `D:\MR.ROBOT\Windows-MCP-main\.venv\Scripts\python.exe`
- **PowerShell Helpers** (`$PROFILE`): `Status-WindowsMCP`, `Start-WindowsMCP`, `Stop-WindowsMCP`

## Key MCP Tools
- `App` (`mode: "launch"|"switch"|"resize"`, `name: "<AppName>"`) — open or focus any Windows app on the real interactive desktop.
- `Snapshot` (`use_vision: false|true`) — inspect focused/open windows and interactive UI Automation elements with `(x, y)` coordinates.
- `Click` (`loc: [x, y]`) — click UI elements.
- `Type` (`loc: [x, y]`, `text: "..."`, `clear: true`, `press_enter: true`) — type text into focused inputs.
- `Shortcut` (`shortcut: "win+r"`) — send Windows keyboard shortcuts (string format, e.g. `"win+r"`, `"ctrl+c"`).

## Notes
- If `PHYSICAL_INPUT_HELD` is returned, pause briefly while the user finishes moving the mouse/keyboard.
- For driver `.cab` downloads from Microsoft Update Catalog, resolve the GUID via `https://www.catalog.update.microsoft.com/DownloadDialog.aspx`, download with `curl.exe`, extract with `expand.exe`, and install via elevated `pnputil /add-driver ... /install`.
