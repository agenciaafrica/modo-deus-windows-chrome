---
name: github-auto
description: Automação total no GitHub combinando Git + GitHub CLI (`gh`) no Windows com navegação autenticada no Google Chrome (`antigravity-in-chrome`). Use para clonar, commitar, criar repositórios, abrir PRs, gerenciar issues, Actions, releases e workflows no GitHub.
---

# GitHub Auto — Automação Total (Windows CLI + Chrome)

## 1. Ferramentas Instaladas no Windows
- **Git**: `%USERPROFILE%\.local\tools\git\cmd\git.exe` (no `PATH` global)
- **GitHub CLI (`gh`)**: `%USERPROFILE%\.local\tools\gh\bin\gh.exe` (no `PATH` global)

## 2. Comandos Principais (`gh` + `git`)
- **Autenticação**: `gh auth status` / `gh auth login --web -p https` (abre o login direto no Chrome).
- **Repositórios**: `gh repo list`, `gh repo create <nome> --public|--private --clone`, `gh repo clone <owner/repo>`.
- **Issues & PRs**: `gh issue list`, `gh issue create`, `gh pr list`, `gh pr create --fill`, `gh pr merge --squash`.
- **GitHub Actions**: `gh run list`, `gh run watch`, `gh workflow run <nome>`.
- **Releases**: `gh release create <tag> --generate-notes`.

## 3. Integração com Google Chrome (`antigravity-in-chrome`)
- Use `antigravity-in-chrome` (`tabs_context_mcp`, `browser_batch`, `read_page`, `fill_form`) para operações visuais no `github.com` usando a sessão já logada no Chrome (ex.: aprovar OAuth/device login do `gh auth login`, configurar Secrets/Settings visuais, revisar diffs).
- Nunca exponha tokens PAT em logs; se usar token, armazene no `agy-vault` (`agy-vault set github token "<valor>"`).
