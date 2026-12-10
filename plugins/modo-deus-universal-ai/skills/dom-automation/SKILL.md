---
name: dom-automation
description: Full headless DOM automation on Windows using playwright-core and local Chrome/Edge. Use when inspecting live JS-rendered DOM trees, clicking buttons, filling forms, scraping structured data, running custom page scripts, or taking screenshots.
---

# DOM Automation (Playwright + Local Chrome/Edge on Windows)

Automate any web page directly via the DOM using `playwright-core` and your local Windows Chrome (or Microsoft Edge) installation.

## Quick CLI Helper (`dom-auto`)

Global command on Windows: `dom-auto` (via `C:\Users\Agência AFRICA\.gemini\config\plugins\modo-deus-universal-ai\bin\dom-auto.cmd`) or directly via Node.js:

```powershell
node "C:\Users\Agência AFRICA\.gemini\config\plugins\modo-deus-universal-ai\scripts\dom-auto.mjs" <command> ...
```

*(Chrome/Edge is auto-detected on Windows; optionally set `$env:CHROME_PATH` to override.)*

### 0. Graphify (DOM Knowledge Graph)
Builds a semantic graph of nodes (forms, fields, actions, links, headings) and edges (`CONTAINS`, `HAS_FIELD`, `SUBMITS`, `NAVIGATES_TO`):

```powershell
dom-auto graphify "https://httpbin.org/forms/post"
```

### 0b. Natural Language Bidirectional Automation (`nl` & `auto`)
Automatically detects PT/EN language, graphs the live DOM, maps natural-language intents bidirectionally to selectors (with self-learning memory), and executes them:

```powershell
dom-auto nl "https://httpbin.org/forms/post" "preencher nome com João, marcar medio, marcar queijo e clicar em enviar"
dom-auto auto "Acesse https://httpbin.org/forms/post, preencher nome com João e clicar em enviar"
```

### 0c. Self-Learning Memory (`memory`)
Inspects learned domain selectors and hit counts stored in `memory/graph-memory.json`:

```powershell
dom-auto memory
```

### 1. Inspect interactive DOM elements
Lists headings, links, buttons, and form inputs with selectors:

```powershell
dom-auto inspect "https://example.com"
```

### 2. Run a multi-step DOM action sequence
Pass a JSON array of actions (`click`, `fill`, `press`, `wait`, `eval`, `extract`, `screenshot`):

```powershell
dom-auto run "https://example.com" '[{"type":"wait","selector":"h1"},{"type":"extract","selector":"h1","attr":"text"}]'
```

Supported action objects:
- `{"type": "click", "selector": "..."}` — clicks element
- `{"type": "fill", "selector": "...", "value": "..."}` — fills input/textarea (supports `vault://service.key`)
- `{"type": "press", "selector": "...", "key": "Enter"}` — presses key
- `{"type": "wait", "selector": "...", "timeout": 10000}` — waits for selector (or `ms` for delay)
- `{"type": "extract", "selector": "...", "attr": "text|html|href|value"}` — extracts matching elements
- `{"type": "eval", "js": "document.title"}` — evaluates JS in page context
- `{"type": "screenshot", "path": "out.png", "fullPage": true}` — captures screenshot

### 3. Capture a full-page screenshot

```powershell
dom-auto screenshot "https://example.com" "page.png"
```
