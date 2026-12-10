#!/usr/bin/env bash
set -euo pipefail

echo ">>> Instalando Modo Deus + Chrome Turbo no Antigravity Cloud..."
mkdir -p "$HOME/.gemini/config/plugins"

cp -r "$(dirname "$0")/plugins/modo-deus-universal-ai" "$HOME/.gemini/config/plugins/"
cp -r "$(dirname "$0")/plugins/antigravity-in-chrome" "$HOME/.gemini/config/plugins/"
cp "$(dirname "$0")/config/GEMINI.md" "$HOME/.gemini/GEMINI.md"

echo ">>> Concluido! Skills /modo-deus, /chrome-turbo, /github-auto e GEMINI.md instalados em ~/.gemini/"
