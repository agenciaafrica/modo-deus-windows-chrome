---
name: skim
description: Otimização inteligente de contexto de código em Rust (`skim` / `rskim`) — reduz 60–90% dos tokens ao ler arquivos, explorar repositórios, buscar símbolos (`skim search`), rastrear grafos de chamadas (`skim graph`), comprimir saídas de `git diff`, testes, builds e linters, e gerar mapas de calor (`skim heatmap`). Integrado nativamente ao Modo Deus.
---

# Skim — Motor de Otimização de Contexto (Modo Deus)

Use `skim` (instalado globalmente via `rskim`) sempre que precisar entender arquiteturas, explorar repositórios grandes, buscar definições/chamadas ou comprimir saídas de terminal sem desperdiçar tokens.

## 1. Leitura e Compressão de Código
- `skim <arquivo>` — extrai apenas a estrutura (assinaturas/classes/funções, ~60% menos tokens).
- `skim <arquivo> --mode=signatures` — apenas assinaturas (~88% menos tokens).
- `skim <arquivo> --mode=types` — apenas definições de tipos (~92% menos tokens).
- `skim <arquivo> --mode=pseudo` — pseudocódigo compacto.
- `skim <pasta>` ou `skim 'src/**/*.ts'` — processa diretórios/globs em paralelo.
- `skim <pasta> --tokens 4000` — cascata automática de orçamento de tokens.

## 2. Busca Semântica e Grafo de Chamadas
- `skim search <NOME>` — lista definição + locais de chamada agrupados por função.
- `skim search <NOME> --def` — imprime o corpo da definição única.
- `skim search "palavras chave"` — busca ranqueada por relevância em arquivos-fonte.
- `skim graph callers <NOME> --depth 2` — quem chama `<NOME>`.
- `skim graph impact <NOME>` — raio de impacto de alterações em `<NOME>`.
- `skim graph path <A> <B>` — caminho de chamadas entre `A` e `B`.

## 3. Compressão de Git, Testes, Build e Lint
- `skim git diff` / `skim git diff --staged` / `skim git show HEAD` — diffs AST-aware sem ruído.
- `skim git status` / `skim git log` — saídas compactas.
- `skim cargo test`, `skim pytest`, `skim vitest`, `skim jest`, `skim go test` — mantém apenas falhas, asserções e resumo.
- `skim cargo build`, `skim tsc`, `skim eslint`, `skim ruff`, `skim npm` — extrai apenas erros e avisos relevantes.

## 4. Mapa de Calor do Repositório (`heatmap`)
- `skim heatmap` — visão resumida (top hotspots, acoplamento e arquivos de risco).
- `skim heatmap --map --tokens 1000` — mapa compacto do repositório com símbolos.
- `skim heatmap <arquivo>` — cartão "antes de editar" com parceiros de co-change e histórico de fixes.

## 5. Regra de Segurança
- Quando precisar do conteúdo exato byte-a-byte (ex.: antes de editar um trecho específico), leia o trecho exato com `read_file` ou use `SKIM_PASSTHROUGH=1`.
