---
name: chrome-turbo
description: Modo Turbo para o Google Chrome via Antigravity in Chrome — execução em lote (`browser_batch`), economia máxima de RAM (ideal para notebooks com 4 GB), limpeza automática de abas, preenchimento rápido de formulários (`fill_form`) e integração híbrida com `dom-auto` e `Windows-MCP`.
---

# Chrome Turbo — Automação Rápida e Leve

Use esta skill para operar o Google Chrome com máxima velocidade e mínimo consumo de memória:

## 1. Velocidade Máxima (`browser_batch`)
- Agrupe sequências previsíveis (`navigate` → `wait_for` → `fill_form` → `computer(left_click)` → `read_page`) em **uma única chamada** `browser_batch`.
- Sempre use `wait_for` (`text`, `selector`, `urlContains`) em vez de esperas fixas.
- Preencha múltiplos campos de uma vez com `fill_form` usando `ref_*` obtidos via `read_page(filter="interactive")` ou `find`.

## 2. Economia de RAM & Tokens (4 GB RAM Friendly)
- Prefira `read_page(filter="interactive")` ou `get_page_text` em vez de screenshots repetidos.
- Feche abas temporárias criadas no grupo **Antigravity** (`tabs_close_mcp`) assim que a tarefa terminar para manter o Chrome leve.
- Sempre finalize com `turn_answer_start` para desconectar o debugger e liberar recursos imediatamente.

## 3. Fluxo Híbrido (Chrome + Modo Deus + Windows-MCP)
- **Sessões autenticadas** (WhatsApp Web, Gmail, painéis logados): use **Antigravity in Chrome**.
- **Downloads em massa / tabelas / scraping sem login**: delegue para `dom-auto` (`modo-deus-universal-ai`) em headless sem abrir abas extras no Chrome.
- **Ações nativas do Windows** (abrir apps, salvar/mover arquivos, PowerShell): delegue para o **Windows-MCP** (`http://127.0.0.1:8000/mcp`).
