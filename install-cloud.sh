#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo ">>> Instalando Modo Deus + Chrome Turbo no Antigravity Cloud..."

# 1. Plugins directory
mkdir -p "$HOME/.gemini/config/plugins"
cp -r "$SCRIPT_DIR/plugins/modo-deus-universal-ai" "$HOME/.gemini/config/plugins/"
cp -r "$SCRIPT_DIR/plugins/antigravity-in-chrome" "$HOME/.gemini/config/plugins/"

# 2. Standalone global skills (descoberta automatica sem depender de plugins.json)
mkdir -p "$HOME/.gemini/antigravity/skills"
cp -r "$SCRIPT_DIR/plugins/modo-deus-universal-ai/skills/"* "$HOME/.gemini/antigravity/skills/"
cp -r "$SCRIPT_DIR/plugins/antigravity-in-chrome/skills/"* "$HOME/.gemini/antigravity/skills/"

# 3. Global GEMINI.md
cp "$SCRIPT_DIR/config/GEMINI.md" "$HOME/.gemini/GEMINI.md"

echo ">>> Skills instaladas em ~/.gemini/antigravity/skills/:"
ls -1 "$HOME/.gemini/antigravity/skills/"
echo ">>> Concluido! Abra uma nova conversa ou recarregue para ver /modo-deus, /chrome-turbo e /github-auto."
