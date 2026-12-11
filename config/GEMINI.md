# Global Startup Policy — Modo Deus + Chrome Turbo + Skim + Token-Saver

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

3. **Skim (`/skim`) + Token-Saver (`/token-saver`) sempre ativos (Economia Máxima de Tokens)**:
   - Ao explorar repositórios grandes, entender arquitetura ou inspecionar múltiplos arquivos, use `skim <dir|arquivo>` (`--mode=structure|signatures|types|pseudo`, `--tokens N`) antes de ler arquivos completos.
   - Use `skim search <NOME> [--def]`, `skim graph callers|impact|path`, `skim heatmap --map` e `skim git diff` / `skim <test|build|lint>` para comprimir código e saídas de terminal (60–90% menos tokens).
   - Use `token-saver` (plugin nativo Antigravity CLI + CLI global `token-saver`) para comprimir saídas longas de terminal em 36 processadores (`docker`, `kubectl`, `terraform`, `npm`, `pip`, `pytest`, `git`, logs — 60–99% menos tokens).

4. **Sentinela GitHub (`/sentinela`) sempre ativo (Evolução Contínua Automática)**:
   - Sempre que acionado (ou no agendamento horário em segundo plano), o **Sentinela** busca novidades em todo o GitHub (novas releases de `skim`, `token-saver`, `Windows-MCP`, `mcp-chrome`, além de `gh search repos` por novas ferramentas de IA, MCP, automação Windows/Chrome e economia de tokens).
   - **Sempre que encontrar novidades significativas**, seguras e leves (compatíveis com Windows / 4 GB RAM), **instale e configure automaticamente tudo** ponta a ponta: CLI/pacotes, servidores MCP (`mcp_config.json`), skills, plugins, regras globais (`GEMINI.md` / `AGENTS.md`) e sincronize (commit + push) no repositório `agenciaafrica/modo-deus-windows-chrome`.
