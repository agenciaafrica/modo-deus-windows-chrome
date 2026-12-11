#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = process.env.VYCEAI_BASE_URL || "https://vyceai.com/v1";
const DEFAULT_MODEL = process.env.VYCEAI_MODEL || "auto";

function getApiKey() {
  if (process.env.VYCEAI_API_KEY) return process.env.VYCEAI_API_KEY.trim();
  try {
    const vaultScript = path.join(__dirname, "agy-vault.mjs");
    const out = execFileSync(process.execPath, [vaultScript, "get", "vyceai", "api_key"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    if (out && !out.startsWith("{")) return out;
    const parsed = JSON.parse(out);
    if (parsed?.api_key) return String(parsed.api_key).trim();
  } catch {
    // fall through
  }
  console.error(
    "Erro: chave API do VyceAI não encontrada. Salve com:\n  agy-vault set vyceai api_key \"sk-...\""
  );
  process.exit(1);
}

async function listModels(apiKey) {
  const res = await fetch(`${BASE_URL}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
  const data = await res.json();
  const ids = (data.data || []).map((m) => m.id);
  console.log(ids.length ? ids.join("\n") : JSON.stringify(data, null, 2));
}

async function ask(apiKey, prompt, model) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? JSON.stringify(data, null, 2);
  console.log(content);
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "-h" || cmd === "--help") {
  console.log(`VyceAI CLI (Modo Deus — ${BASE_URL})
Uso:
  vyceai models
  vyceai ask "<prompt>" [--model auto|claude-sonnet-4-6|gpt-astra|deepseek-v4-flash]
`);
  process.exit(0);
}

const apiKey = getApiKey();

if (cmd === "models") {
  await listModels(apiKey);
} else if (cmd === "ask") {
  let model = DEFAULT_MODEL;
  const promptParts = [];
  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--model" && args[i + 1]) {
      model = args[++i];
    } else {
      promptParts.push(args[i]);
    }
  }
  const prompt = promptParts.join(" ").trim();
  if (!prompt) {
    console.error('Erro: informe um prompt. Ex.: vyceai ask "Olá" --model auto');
    process.exit(1);
  }
  await ask(apiKey, prompt, model);
} else {
  console.error(`Subcomando desconhecido: ${cmd}`);
  process.exit(1);
}
