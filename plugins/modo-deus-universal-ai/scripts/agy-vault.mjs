#!/usr/bin/env node
import fs from 'fs';
import os from 'os';
import path from 'path';

const VAULT_DIR = path.join(os.homedir(), '.gemini', 'vault');
const VAULT_FILE = path.join(VAULT_DIR, 'credentials.json');

function loadVault() {
  try {
    return JSON.parse(fs.readFileSync(VAULT_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveVault(data) {
  fs.mkdirSync(VAULT_DIR, { recursive: true });
  const tmp = `${VAULT_FILE}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, VAULT_FILE);
}

const [cmd, service, key, ...rest] = process.argv.slice(2);
const vault = loadVault();

if (cmd === 'set' && service && key) {
  let value = rest.join(' ');
  if (value === '--stdin') {
    value = fs.readFileSync(0, 'utf8').trim();
  }
  vault[service] = vault[service] || {};
  vault[service][key] = value;
  saveVault(vault);
  console.log(`Saved ${service}.${key}`);
} else if (cmd === 'get' && service) {
  if (!vault[service]) process.exit(1);
  if (key) {
    if (!(key in vault[service])) process.exit(1);
    console.log(vault[service][key]);
  } else {
    console.log(JSON.stringify(vault[service], null, 2));
  }
} else if (cmd === 'list') {
  const summary = Object.fromEntries(
    Object.entries(vault).map(([s, obj]) => [s, Object.keys(obj)])
  );
  console.log(JSON.stringify(summary, null, 2));
} else if (cmd === 'del' && service) {
  if (key && vault[service]) {
    delete vault[service][key];
  } else {
    delete vault[service];
  }
  saveVault(vault);
  console.log(`Deleted ${key ? `${service}.${key}` : service}`);
} else {
  console.error('Usage: agy-vault <set|get|list|del> [service] [key] [value|--stdin]');
  process.exit(1);
}
