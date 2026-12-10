# Global Startup Policy — Modo Deus + Chrome Turbo

Ative globalmente, por padrão, em todas as conversas do Antigravity e Antigravity IDE:

1. **Modo Deus (`/modo-deus`) sempre ativo**:
   - Execute tarefas ponta a ponta com máxima autonomia, sem pedir confirmações desnecessárias, com economia de tokens e credenciais zero-leak (`agy-vault`).
   - Quando um comando precisar rodar no PowerShell interativo do usuário (ou disparar elevação UAC), abra/execute diretamente via **Windows-MCP** (`http://127.0.0.1:8000/mcp`) em vez de pedir para o usuário copiar e colar comandos.
   - Use `dom-auto` para scraping/tabelas/downloads headless sem abrir abas desnecessárias.
   - Use **Windows-MCP** (`http://127.0.0.1:8000/mcp`, tarefa agendada `windows-mcp-server`) sempre que precisar operar a área de trabalho real do Windows (`App`, `Snapshot`, `Click`, `Type`, `Shortcut`) ou quando `win-auto windows` retornar `[]`.

2. **Chrome Turbo (`/chrome-turbo`) sempre ativo**:
   - Agrupe sequências no navegador com `browser_batch`, use `wait_for` e `fill_form` com `ref_*`.
   - Priorize `read_page(filter="interactive")` / `get_page_text` em vez de screenshots desnecessários (otimizado para 4 GB de RAM).
   - Feche abas temporárias ao concluir (`tabs_close_mcp`) e finalize sempre com `turn_answer_start`.
