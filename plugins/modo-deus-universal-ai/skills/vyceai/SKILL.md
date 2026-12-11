---
name: vyceai
description: Integração do VyceAI (`https://vyceai.com/v1`, compatível com OpenAI & Anthropic) no Modo Deus com credencial zero-leak via `agy-vault` (`vault://vyceai.api_key`). Suporta `claude-sonnet-4-6`, `gpt-astra`, `deepseek-v4-flash` e `auto`.
---

# VyceAI — Provedor Multi-Modelo Integrado (Modo Deus)

O **VyceAI** está integrado ao Modo Deus via endpoint compatível com OpenAI/Anthropic (`https://vyceai.com/v1`) e credencial zero-leak no `agy-vault`.

## Configuração da Chave (Zero-Leak)
```powershell
agy-vault set vyceai api_key "sk-..."
```

## Uso via CLI (`vyceai`)
- Listar modelos disponíveis:
  ```powershell
  vyceai models
  ```
- Consultar um modelo (`auto`, `claude-sonnet-4-6`, `gpt-astra`, `deepseek-v4-flash`):
  ```powershell
  vyceai ask "Resuma este erro" --model auto
  vyceai ask "Revise este código" --model claude-sonnet-4-6
  ```

## Configuração para IDEs (OpenCode / Cursor / Continue)
- **Provider ID:** `vyceai`
- **Display Name:** `VyceAI`
- **Base URL:** `https://vyceai.com/v1`
- **Modelos recomendados:** `claude-sonnet-4-6`, `gpt-astra`, `deepseek-v4-flash`, `auto`
