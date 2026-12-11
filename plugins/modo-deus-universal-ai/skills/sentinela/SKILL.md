---
name: sentinela
description: Sentinela GitHub do Modo Deus — monitora continuamente novidades em todo o GitHub (releases, trending, ferramentas de IA, economia de tokens, MCP, automação Windows/Chrome), avalia ganho real e aplica automaticamente melhorias nas ferramentas locais e no repositório `agenciaafrica/modo-deus-windows-chrome`.
---

# Sentinela — Radar Global do GitHub & Auto-Evolução (Modo Deus)

Ao ativar `/sentinela` (ou durante ciclos de verificação do Modo Deus), execute o fluxo completo de descoberta, avaliação e aplicação de novidades do GitHub:

## 1. Busca Global de Novidades no GitHub
- **Releases dos repositórios-base monitorados** (via `gh release list` / `gh api`):
  - `dean0x/skim` (otimização AST de contexto)
  - `ppgranger/token-saver` (compressão local de saída de terminal)
  - `agenciaafrica/Windows-MCP` / upstream `Windows-MCP`
  - `agenciaafrica/mcp-windows`
- **Descoberta ativa em todo o GitHub** (via `gh search repos` ordenado por `--sort updated` / `--sort stars`):
  - Agentes IA, skills, plugins MCP para Windows/Chrome, automação headless, compressão de tokens e produtividade para Antigravity/Claude/Gemini.

## 2. Filtro de Qualidade & Segurança
- Priorize ferramentas leves (compatíveis com Windows e notebooks de 4 GB de RAM), com licença aberta, manutenção ativa e ganho real mensurável.
- Nunca instale código suspeito ou que quebre credenciais zero-leak (`agy-vault`).

## 3. Instalação & Configuração Automática Ponta a Ponta
- **Sempre que encontrar novidades significativas** (novas releases ou novos projetos de alto impacto):
  1. **Instale automaticamente** os binários/pacotes/repositórios (ex.: `git clone`, `npm install -g`, `pip`/`uv`, `mcp-chrome-bridge register`, `python install.py --target antigravity`).
  2. **Configure automaticamente** servidores MCP (`~/.gemini/config/mcp_config.json`), skills (`skills/<nome>/SKILL.md`), plugins, regras do plugin (`rules/AGENTS.md`) e política global padrão (`~/.gemini/GEMINI.md`).
  3. **Sincronize automaticamente** (commit + push) todas as melhorias no repositório `agenciaafrica/modo-deus-windows-chrome`.
