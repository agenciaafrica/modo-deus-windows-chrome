---
name: mcp-chrome
description: Chrome MCP Server (`hangwin/mcp-chrome`) — automação avançada no Chrome real do usuário via extensão + `mcp-chrome-bridge` (`http://127.0.0.1:12306/mcp`), com busca semântica vetorial entre abas (SIMD WebAssembly), histórico, favoritos, rede e contexto cross-tab. Integrado ao Modo Deus.
---

# Chrome MCP Server (`hangwin/mcp-chrome`) — Modo Deus

O **Chrome MCP Server** expõe o Chrome real do usuário como servidor MCP local (`http://127.0.0.1:12306/mcp`) usando `mcp-chrome-bridge` e a extensão descompactada em `d:\Antigravity\mcp-chrome\extension-release`.

## Configuração & Ativação
- **Bridge nativo global:** `mcp-chrome-bridge` (registrado com `mcp-chrome-bridge register`).
- **Extensão Chrome:** `chrome://extensions/` → ativar *Modo do desenvolvedor* → *Carregar sem compactação* → selecionar `d:\Antigravity\mcp-chrome\extension-release` → clicar no ícone da extensão e clicar em **Connect**.
- **MCP registrado em:** `C:\Users\Agência AFRICA\.gemini\config\mcp_config.json` (`chrome-mcp-server`, Streamable HTTP `http://127.0.0.1:12306/mcp`).

## Capacidades Principais
- **Busca semântica entre abas:** banco vetorial local (SIMD WebAssembly) para localizar conteúdo nas abas abertas.
- **Automação com sessão real:** reutiliza cookies, logins e perfil do Chrome sem abrir instância separada (leve para 4 GB RAM).
- **20+ ferramentas:** contexto cross-tab, rede, histórico, favoritos, extração inteligente e interações.
