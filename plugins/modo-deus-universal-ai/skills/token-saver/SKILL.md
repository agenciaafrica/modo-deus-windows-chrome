---
name: token-saver
description: Compressão automática local de saídas de terminal (`token-saver` v3.0.1) — 36 processadores especializados para git, pytest, jest, npm, pip, cargo, docker, kubectl, terraform, aws, gcloud, logs e mais, reduzindo 60–99% dos tokens sem perder diagnósticos. Integrado nativamente ao Modo Deus e Antigravity CLI.
---

# Token-Saver — Compressão Local de Saídas de Terminal (Modo Deus)

O **Token-Saver** comprime automaticamente saídas ruidosas de terminal (AfterTool hook no Antigravity CLI) e oferece CLI global (`token-saver`) para análise, benchmark, estatísticas e wrapper explícito.

## Comandos Principais
- `token-saver version` — verifica a versão instalada.
- `token-saver stats` — exibe estatísticas acumuladas de economia de tokens.
- `token-saver benchmark '<comando>'` — mede a economia real em um comando (ex.: `token-saver benchmark 'git log --oneline -50'`).
- `token-saver explain '<comando>'` — explica qual dos 36 processadores trata o comando e o que é comprimido.
- `python "C:\Users\Agência AFRICA\AppData\Roaming\token-saver\scripts\wrap.py" '<comando>'` — executa qualquer comando com compressão explícita de saída quando necessário fora do hook automático.

## Quando usar em conjunto com `skim`
- Use **`skim`** para ler código-fonte, explorar repositórios, buscar símbolos (`skim search`), grafos (`skim graph`) e `skim heatmap`.
- Use **`token-saver`** para comprimir saídas longas de terminal (`docker`, `kubectl`, `terraform`, `npm install`, `pip install`, `pytest`, `git log`, logs estruturados, etc.).
