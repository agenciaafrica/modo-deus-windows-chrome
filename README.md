# Modo Deus — Automação Total Windows + Chrome + GitHub

Suite completa de automação universal integrando **Modo Deus**, **Antigravity in Chrome**, **Windows-MCP (24/7)**, **PowerShell Automation Profile** e **GitHub CLI**.

## Estrutura do Repositório
- `plugins/modo-deus-universal-ai/` — CLI `dom-auto`, `win-auto`, `agy-vault` e skills (`/modo-deus`, `/windows-mcp`, `/dom-automation`, `/win-automation`, `/github-auto`)
- `plugins/antigravity-in-chrome/` — Extensão e skills do Chrome (`/chrome-turbo`, `/antigravity-in-chrome`, `/chrome-qa`, `/chrome-workflows`)
- `windows-mcp/` — Servidor MCP nativo para controle da área de trabalho interativa do Windows (`http://127.0.0.1:8000/mcp`)
- `config/` — `GEMINI.md` (ativação global) e `mcp_config.json`
- `powershell/` — `Microsoft.PowerShell_profile.ps1` com todos os comandos de automação (`Start-WindowsMCP`, `Open-App`, `Status-System`, `Clean-Temp`, `ModoDeus-Help`)
