---
name: modo-deus
description: Ativa o Modo Deus completo (automação total no Windows, Chrome, DOM headless, Windows-MCP 24/7 e Vault zero-leak). Use para executar tarefas ponta a ponta integrando `dom-auto`, `win-auto`, `windows-mcp` (http://127.0.0.1:8000/mcp) e Antigravity in Chrome.
---

# MODO DEUS — Automação Universal Total

Ao ativar `/modo-deus`, opere de ponta a ponta com máxima autonomia, economia de tokens e integração completa entre todas as camadas:

1. **Web Headless & Scraping (`dom-auto`)**:
   - `dom-auto auto "<pedido com URL>"` / `dom-auto graphify <url>` / `dom-auto table <url>` / `dom-auto api <url>`
   - Reutilize memória semântica (`dom-auto memory`).
2. **Navegador Real Autenticado (`antigravity-in-chrome`)**:
   - Use `tabs_context_mcp`, `browser_batch`, `wait_for`, `fill_form`, `read_page` e finalize com `turn_answer_start`.
3. **Desktop Interativo Real (`windows-mcp` — `http://127.0.0.1:8000/mcp`)**:
   - Servidor persistente via tarefa agendada `windows-mcp-server` (`App`, `Snapshot`, `Click`, `Type`, `Shortcut`).
   - Atalhos PowerShell (`$PROFILE`): `Status-WindowsMCP`, `Start-WindowsMCP`, `Stop-WindowsMCP`.
4. **Desktop CLI Local (`win-auto`)**:
   - `win-auto windows`, `tree`, `focus`, `launch`, `click-ui`, `type`, `hotkey`, `clipboard`, `batch`.
   - Se `win-auto windows` retornar `[]` (sessão isolada), redirecione automaticamente para o **Windows-MCP** (`http://127.0.0.1:8000/mcp`).
5. **Credenciais Zero-Leak (`agy-vault`)**:
   - Use `vault://service.key` para nunca expor senhas em logs ou contexto.
