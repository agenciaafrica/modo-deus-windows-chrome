#!/usr/bin/env node
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

function detectChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      ]
    : ['/data/user/0/com.agy/files/runtime/bin/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  return candidates.find((p) => p && fs.existsSync(p)) || undefined;
}

const CHROME_PATH = detectChromePath();
const MEMORY_FILE = path.join(PLUGIN_ROOT, 'memory', 'graph-memory.json');
const PROFILES_ROOT = path.join(PLUGIN_ROOT, 'profiles');

function resolveProfileDir(p) {
  if (!p) return null;
  if (p.includes('/') || p.includes('\\')) return p;
  const dir = path.join(PROFILES_ROOT, p.replace(/[^a-zA-Z0-9._-]/g, '_'));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function resolveVaultValue(val) {
  const m = String(val || '').match(/^vault:\/\/([a-zA-Z0-9._-]+)\.([a-zA-Z0-9._-]+)$/);
  if (!m) return { value: String(val ?? ''), fromVault: false };
  const vaultScript = path.join(__dirname, 'agy-vault.mjs');
  const secret = execFileSync(process.execPath, [vaultScript, 'get', m[1], m[2]], { encoding: 'utf8' }).trim();
  return { value: secret, fromVault: true };
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

let _memCache = null;

function loadMemory() {
  if (_memCache) return _memCache;
  try {
    _memCache = JSON.parse(fs.readFileSync(MEMORY_FILE, 'utf8'));
  } catch {
    _memCache = { domains: {} };
  }
  return _memCache;
}

function pruneMemory(mem) {
  const domainKeys = Object.keys(mem.domains || {});
  if (domainKeys.length > 50) {
    domainKeys
      .sort((a, b) => String(mem.domains[b].lastSeen || '').localeCompare(String(mem.domains[a].lastSeen || '')))
      .slice(50)
      .forEach((k) => delete mem.domains[k]);
  }
  for (const d of Object.values(mem.domains || {})) {
    const selKeys = Object.keys(d.knownSelectors || {});
    if (selKeys.length > 200) {
      selKeys
        .sort((a, b) => String(d.knownSelectors[b].lastSeen || '').localeCompare(String(d.knownSelectors[a].lastSeen || '')))
        .slice(200)
        .forEach((k) => delete d.knownSelectors[k]);
    }
    const mapKeys = Object.keys(d.mappings || {});
    if (mapKeys.length > 100) {
      mapKeys
        .sort((a, b) => (d.mappings[b].hits - d.mappings[b].fails * 2) - (d.mappings[a].hits - d.mappings[a].fails * 2))
        .slice(100)
        .forEach((k) => delete d.mappings[k]);
    }
  }
}

function saveMemory(mem) {
  pruneMemory(mem);
  _memCache = mem;
  fs.mkdirSync(path.dirname(MEMORY_FILE), { recursive: true });
  const tmp = `${MEMORY_FILE}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(mem, null, 2));
  fs.renameSync(tmp, MEMORY_FILE);
}

function getDomain(url) {
  try {
    return new URL(url).hostname || 'local';
  } catch {
    return 'local';
  }
}

function recordGraphSnapshot(url, graph) {
  const mem = loadMemory();
  const domain = getDomain(url);
  const now = new Date().toISOString();
  const entry = mem.domains[domain] || { visits: 0, mappings: {}, knownSelectors: {} };
  entry.visits += 1;
  entry.lastSeen = now;
  for (const n of graph.nodes) {
    if (n.selector && n.role !== 'document') {
      entry.knownSelectors[n.selector] = {
        role: n.role,
        label: n.label || n.text || n.name || n.value || undefined,
        group: n.group || undefined,
        lastSeen: now,
      };
    }
  }
  mem.domains[domain] = entry;
  saveMemory(mem);
  return entry.visits;
}

function recordMapping(url, target, selector, ok) {
  const mem = loadMemory();
  const domain = getDomain(url);
  const entry = mem.domains[domain] || { visits: 1, mappings: {}, knownSelectors: {} };
  const key = norm(target);
  const prev = entry.mappings[key] || { selector, hits: 0, fails: 0 };
  const now = new Date().toISOString();
  if (ok) {
    const same = prev.selector === selector;
    entry.mappings[key] = { selector, hits: same ? prev.hits + 1 : 1, fails: same ? prev.fails : 0, updatedAt: now };
  } else {
    const fails = prev.fails + 1;
    if (fails >= 3) {
      delete entry.mappings[key];
    } else {
      entry.mappings[key] = { ...prev, selector, fails, updatedAt: now };
    }
  }
  mem.domains[domain] = entry;
  saveMemory(mem);
}

async function withRetry(fn, { retries = 2, baseMs = 350 } = {}) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn(i);
    } catch (err) {
      lastErr = err;
      const transient = /Timeout|net::ERR_|Execution context was destroyed|Target closed|detached/i.test(err.message || '');
      if (!transient || i === retries) throw err;
      await new Promise((r) => setTimeout(r, baseMs * Math.pow(2, i)));
    }
  }
  throw lastErr;
}

async function launchContext(profileDir, { blockMedia = false } = {}) {
  const args = [
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--no-first-run',
    '--mute-audio',
    '--disable-component-update',
    '--renderer-process-limit=2',
  ];
  let close, page;
  if (profileDir) {
    const context = await chromium.launchPersistentContext(profileDir, { executablePath: CHROME_PATH, headless: true, args });
    page = context.pages()[0] || (await context.newPage());
    close = () => context.close();
  } else {
    const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args });
    page = await browser.newPage();
    close = () => browser.close();
  }
  if (blockMedia) {
    await page.route('**/*', (route) => {
      const rt = route.request().resourceType();
      if (rt === 'image' || rt === 'media' || rt === 'font') return route.abort();
      return route.continue();
    });
  }
  return { close, page };
}

async function gotoSmart(page, url) {
  if (!/^https?:\/\//i.test(url) && !/^file:\/\//i.test(url)) {
    throw new Error(`Unsupported URL scheme: ${url}`);
  }
  await withRetry(async (attempt) => {
    await page.goto(url, { waitUntil: attempt >= 2 ? 'commit' : 'domcontentloaded', timeout: 30000 });
  });
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
}

async function buildDomGraph(page) {
  return page.evaluate(() => {
    const nodes = [];
    const edges = [];
    const seen = new WeakMap();
    let seq = 0;

    const isVisible = (el) => {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const queryAllDeep = (root, selector, out = []) => {
      root.querySelectorAll(selector).forEach((el) => out.push(el));
      root.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) queryAllDeep(el.shadowRoot, selector, out);
      });
      return out;
    };

    const cssSelector = (el) => {
      const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const root = el.getRootNode?.() || document;
      const isUnique = (sel) => {
        try { return root.querySelectorAll(sel).length === 1; } catch { return false; }
      };

      for (const attr of ['data-testid', 'data-test', 'data-cy']) {
        const v = el.getAttribute(attr);
        if (v && isUnique(`[${attr}="${esc(v)}"]`)) return `[${attr}="${esc(v)}"]`;
      }
      if (el.id && isUnique(`#${CSS.escape(el.id)}`)) return `#${CSS.escape(el.id)}`;

      const tag = el.tagName.toLowerCase();
      const name = el.getAttribute('name');
      const type = (el.getAttribute('type') || '').toLowerCase();
      const val = el.getAttribute('value');
      if (name && (type === 'radio' || type === 'checkbox') && val) {
        const sel = `${tag}[name="${esc(name)}"][value="${esc(val)}"]`;
        if (isUnique(sel)) return sel;
      }
      if (name && isUnique(`${tag}[name="${esc(name)}"]`)) return `${tag}[name="${esc(name)}"]`;

      const aria = el.getAttribute('aria-label');
      if (aria && aria.length < 80 && isUnique(`${tag}[aria-label="${esc(aria)}"]`)) return `${tag}[aria-label="${esc(aria)}"]`;

      const href = el.getAttribute('href');
      if (tag === 'a' && href && href.length < 80 && isUnique(`a[href="${esc(href)}"]`)) return `a[href="${esc(href)}"]`;

      const parts = [];
      let cur = el;
      for (let depth = 0; cur && cur.nodeType === 1 && depth < 4; depth++) {
        if (cur.id && isUnique(`#${CSS.escape(cur.id)}`)) {
          parts.unshift(`#${CSS.escape(cur.id)}`);
          break;
        }
        const t = cur.tagName.toLowerCase();
        const p = cur.parentElement;
        const sameTag = p ? Array.from(p.children).filter((s) => s.tagName === cur.tagName) : [];
        const seg = sameTag.length > 1 ? `${t}:nth-of-type(${sameTag.indexOf(cur) + 1})` : t;
        parts.unshift(seg);
        const cand = parts.join(' > ');
        if (isUnique(cand)) return cand;
        cur = p;
      }
      return parts.join(' > ');
    };

    const getLabel = (el) => {
      const labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        const txt = labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.innerText?.trim()).filter(Boolean).join(' ');
        if (txt) return txt;
      }
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) return lbl.innerText.trim();
      }
      const parentLabel = el.closest('label');
      if (parentLabel) return parentLabel.innerText.trim();
      return el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('title') || '';
    };

    const getGroup = (el) => {
      const fs = el.closest('fieldset');
      const lg = fs && fs.querySelector('legend');
      return lg ? lg.innerText.trim() : '';
    };

    const addNode = (el, role) => {
      if (seen.has(el)) return seen.get(el);
      const id = `n${++seq}`;
      seen.set(el, id);
      const tag = el.tagName.toLowerCase();
      const type = el.getAttribute('type') || undefined;
      const node = {
        id,
        role,
        tag,
        selector: cssSelector(el),
        text: (el.innerText || '').trim().slice(0, 120) || undefined,
        value: el.getAttribute('value') || undefined,
        label: getLabel(el).slice(0, 100) || undefined,
        group: getGroup(el).slice(0, 80) || undefined,
        name: el.getAttribute('name') || undefined,
        type,
        ariaRole: el.getAttribute('role') || undefined,
        disabled: el.disabled ? true : undefined,
        required: el.required ? true : undefined,
        checked: type === 'radio' || type === 'checkbox' ? Boolean(el.checked) : undefined,
        href: el.getAttribute('href') || undefined,
      };
      if (tag === 'select') {
        node.options = Array.from(el.options).slice(0, 30).map((o) => ({ value: o.value, label: o.text.trim(), selected: o.selected }));
      }
      if (tag === 'table') {
        node.headers = Array.from(el.querySelectorAll('th')).slice(0, 20).map((th) => th.innerText.trim()).filter(Boolean);
        node.rowCount = el.querySelectorAll('tbody tr').length || el.querySelectorAll('tr').length;
      }
      nodes.push(node);
      return id;
    };

    const rootId = 'n0';
    nodes.push({ id: rootId, role: 'document', tag: 'document', title: document.title, url: location.href });

    document.querySelectorAll('form').forEach((form) => {
      const fId = addNode(form, 'form');
      edges.push({ from: rootId, to: fId, relation: 'CONTAINS' });
      form.querySelectorAll('input, textarea, select, button').forEach((child) => {
        if (child.type === 'hidden' || !isVisible(child)) return;
        const role = child.tagName === 'BUTTON' || child.type === 'submit' ? 'action' : 'field';
        const cId = addNode(child, role);
        edges.push({ from: fId, to: cId, relation: role === 'action' ? 'SUBMITS' : 'HAS_FIELD' });
      });
    });

    document.querySelectorAll('table').forEach((tbl) => {
      if (!isVisible(tbl)) return;
      const tId = addNode(tbl, 'table');
      edges.push({ from: rootId, to: tId, relation: 'CONTAINS' });
    });

    document.querySelectorAll('h1, h2, h3').forEach((h) => {
      if (!isVisible(h)) return;
      const hId = addNode(h, 'heading');
      edges.push({ from: rootId, to: hId, relation: 'SECTION' });
    });

    const interactiveSel = 'a[href], button, input, textarea, select, [contenteditable="true"], [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"]';
    queryAllDeep(document, interactiveSel).forEach((el) => {
      if (seen.has(el) || el.type === 'hidden' || !isVisible(el)) return;
      const tag = el.tagName.toLowerCase();
      const ar = el.getAttribute('role') || '';
      const role = tag === 'a' || ar === 'link' ? 'link' : tag === 'button' || /^(button|tab|menuitem)$/.test(ar) ? 'action' : 'field';
      const eId = addNode(el, role);
      edges.push({ from: rootId, to: eId, relation: role === 'link' ? 'NAVIGATES_TO' : 'CONTAINS' });
    });

    return {
      url: location.href,
      title: document.title,
      stats: { nodes: nodes.length, edges: edges.length },
      nodes: nodes.slice(0, 160),
      edges: edges.slice(0, 260),
    };
  });
}

const SYNONYMS = {
  nome: ['name', 'custname', 'fullname', 'user', 'usuario'],
  email: ['email', 'custemail', 'mail', 'e-mail'],
  telefone: ['tel', 'phone', 'custtel', 'celular', 'whatsapp'],
  senha: ['password', 'pass', 'pwd'],
  enviar: ['submit', 'send', 'order', 'confirm', 'ok', 'continuar'],
  buscar: ['search', 'query', 'q', 'pesquisar', 'find'],
  proximo: ['next', 'avancar', 'seguinte'],
  voltar: ['back', 'previous', 'anterior'],
  entrar: ['login', 'signin', 'sign in', 'acessar'],
  sair: ['logout', 'signout', 'exit'],
  cadastrar: ['register', 'signup', 'sign up', 'criar conta'],
  salvar: ['save', 'gravar', 'aplicar'],
  cancelar: ['cancel', 'fechar', 'close'],
  endereco: ['address', 'rua', 'street'],
  cidade: ['city'],
  estado: ['state', 'uf'],
  pais: ['country'],
  cep: ['zip', 'postal', 'zipcode'],
  data: ['date'],
  hora: ['time', 'delivery'],
  comentario: ['comment', 'comments', 'message', 'mensagem', 'obs'],
  aceitar: ['accept', 'agree', 'termos', 'terms'],
  queijo: ['cheese'],
  cebola: ['onion'],
  cogumelo: ['mushroom'],
  grande: ['large'],
  medio: ['medium'],
  media: ['medium'],
  pequeno: ['small'],
  pequena: ['small'],
};

const STOPWORDS = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'para', 'por', 'the', 'an', 'in', 'on', 'to', 'of', 'for', 'campo', 'botao', 'button', 'field', 'link']);

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectLanguage(text) {
  const ptHits = (norm(text).match(/\b(preencher|marcar|desmarcar|selecionar|clicar|clica|enviar|extrair|buscar|pesquisar|rolar|aguardar|esperar|pressionar|print|tela|tirar|gerar|salvar|com|para|em|no|na|os|as|todos|todas)\b/g) || []).length;
  const enHits = (norm(text).match(/\b(fill|check|uncheck|select|click|submit|extract|search|scroll|wait|press|screenshot|capture|generate|save|with|into|the|all|and|then)\b/g) || []).length;
  return ptHits >= enHits ? 'pt' : 'en';
}

function expandTerms(target) {
  const base = norm(target).split(/\s+/).filter((w) => w && !STOPWORDS.has(w));
  const set = new Set(base.length ? base : norm(target).split(/\s+/).filter(Boolean));
  for (const w of Array.from(set)) {
    if (SYNONYMS[w]) SYNONYMS[w].forEach((s) => set.add(s));
    for (const [k, vals] of Object.entries(SYNONYMS)) {
      if (vals.includes(w)) {
        set.add(k);
        vals.forEach((v) => set.add(v));
      }
    }
  }
  return Array.from(set);
}

function matchNode(graph, target, preferredRoles, url, excludeSelectors = new Set()) {
  const terms = expandTerms(target);
  const normTarget = norm(target);
  const mem = loadMemory();
  const domainMem = mem.domains[getDomain(url || graph.url)] || {};
  const learned = domainMem.mappings && domainMem.mappings[normTarget];
  let best = null;
  let bestScore = 0;

  for (const n of graph.nodes) {
    if (n.role === 'document' || n.disabled || excludeSelectors.has(n.selector)) continue;
    const hay = norm([n.label, n.group, n.value, n.name, n.text, n.id, n.type, n.href].filter(Boolean).join(' '));
    let score = 0;
    if (norm(n.label) === normTarget || norm(n.text) === normTarget) score += 6;
    for (const t of terms) {
      const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${esc}\\b`).test(hay)) score += 4;
      else if (hay.includes(t)) score += t.length >= 4 ? 2 : 1;
      else if (t.length >= 4) {
        const words = hay.split(/\s+/).filter((w) => w.length >= 3);
        if (words.some((w) => levenshtein(t, w) <= 1)) score += 2;
      }
    }
    if (preferredRoles && preferredRoles.includes(n.role)) score += 2;
    if (learned && learned.selector === n.selector) {
      const net = learned.hits - learned.fails * 2;
      if (net > 0) score += Math.min(10, 4 + net * 2);
      else score -= 6;
    }
    if (score > bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return bestScore > 0 ? best : null;
}

function splitClausesQuoteSafe(instruction) {
  const masks = [];
  const masked = instruction.replace(/(["'])(?:\\.|[^\\])*?\1/g, (m) => {
    const idx = masks.push(m) - 1;
    return `__Q${idx}__`;
  });
  return masked
    .split(/\s*(?:,|;|\b(?:e|and|then|depois|em\s+seguida)\b)\s*/i)
    .map((s) => s.replace(/__Q(\d+)__/g, (_, i) => masks[Number(i)]).trim())
    .filter(Boolean);
}

function isSensitiveField(target, node) {
  return (node && node.type === 'password') || /senha|pass|pwd|token|secret|key|chave/i.test(norm(target));
}

async function cmdInspect(url, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: true });
  try {
    await gotoSmart(page, url);
    const data = await page.evaluate(() => {
      const pick = (sel, limit = 40) =>
        Array.from(document.querySelectorAll(sel))
          .slice(0, limit)
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            id: el.id || undefined,
            name: el.getAttribute('name') || undefined,
            type: el.getAttribute('type') || undefined,
            text: (el.innerText || el.value || '').trim().slice(0, 120) || undefined,
            href: el.getAttribute('href') || undefined,
            placeholder: el.getAttribute('placeholder') || undefined,
          }));
      return {
        url: location.href,
        title: document.title,
        headings: pick('h1, h2, h3', 20),
        inputs: pick('input, textarea, select', 40),
        buttons: pick('button, [role="button"], input[type="submit"]', 30),
        links: pick('a[href]', 40),
      };
    });
    console.log(JSON.stringify(data, null, 2));
  } finally {
    await close();
  }
}

async function cmdGraphify(url, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: true });
  try {
    await gotoSmart(page, url);
    const graph = await buildDomGraph(page);
    const visits = recordGraphSnapshot(page.url(), graph);
    console.log(JSON.stringify({ ...graph, memoryVisits: visits }, null, 2));
  } finally {
    await close();
  }
}

async function cmdNl(url, instruction, profileDir) {
  const lang = detectLanguage(instruction);
  const needsVisual = /print|screenshot|capturar|pdf/i.test(norm(instruction));
  const { close, page } = await launchContext(profileDir, { blockMedia: !needsVisual });
  const trace = [];
  try {
    await gotoSmart(page, url);
    let graph = await buildDomGraph(page);
    const clauses = splitClausesQuoteSafe(instruction);

    for (const clause of clauses) {
      const nClause = norm(clause);
      const fillMatch = clause.match(/(?:preench\w*|fill|digitar|colocar)\s+(.+?)\s+(?:com|with|=)\s+["']?(.+?)["']?$/i);
      const selectMatch = clause.match(/(?:selecionar|escolher|select|choose)\s+["']?(.+?)["']?\s+(?:em|no|na|in|on|from)\s+(.+)$/i);
      const checkMatch = clause.match(/(?:desmarcar|uncheck|marcar|check)\s+(.+)$/i);
      const pressMatch = nClause.match(/(?:pressionar|apertar|teclar|press)\s+(?:a\s+tecla\s+|key\s+)?(enter|tab|escape|esc|backspace|space|arrowup|arrowdown|arrowleft|arrowright)$/i);
      const waitTimeMatch = nClause.match(/(?:aguardar|esperar|wait(?:\s+for)?)\s+(\d+(?:\.\d+)?)\s*(ms|s|seg\w*|sec\w*)?$/i);
      const screenshotMatch = nClause.match(/(?:tirar\s+print|print|screenshot|capturar\s+tela)/i);
      const pdfMatch = nClause.match(/(?:gerar\s+pdf|salvar\s+pdf|exportar\s+pdf|\bpdf\b)/i);
      const scrollMatch = nClause.match(/(?:rolar|scroll)/i);
      const extractMatch = clause.match(/(?:extrai\w*|extract|listar|list|ler|read)\s*(.*)$/i);
      const clickMatch = clause.match(/(?:clic\w*|click|apert\w*|pression\w*|enviar|submit)\s*(.*)$/i);

      try {
        if (fillMatch) {
          const [, target, rawValue] = fillMatch;
          const { value, fromVault } = resolveVaultValue(rawValue);
          const exclude = new Set();
          let node = matchNode(graph, target, ['field'], page.url(), exclude);
          if (!node) {
            trace.push({ intent: 'fill', target, ok: false, reason: 'no_matching_field' });
          } else {
            try {
              await withRetry(() => page.fill(node.selector, value, { timeout: 10000 }));
            } catch {
              recordMapping(page.url(), target, node.selector, false);
              exclude.add(node.selector);
              graph = await buildDomGraph(page);
              node = matchNode(graph, target, ['field'], page.url(), exclude);
              if (!node) throw new Error('auto_heal_no_fallback');
              await page.fill(node.selector, value, { timeout: 10000 });
            }
            const verified = (await page.inputValue(node.selector).catch(() => value)) === value;
            recordMapping(page.url(), target, node.selector, true);
            trace.push({ intent: 'fill', target, matched: node.selector, value: fromVault || isSensitiveField(target, node) ? '[REDACTED]' : value, fromVault: fromVault || undefined, verified, ok: true });
          }
        } else if (selectMatch) {
          const [, value, target] = selectMatch;
          const node = matchNode(graph, target, ['field'], page.url());
          if (!node) {
            trace.push({ intent: 'select', target, ok: false, reason: 'no_matching_select' });
          } else {
            const selected = await page.selectOption(node.selector, { label: value }).catch(() => page.selectOption(node.selector, value));
            recordMapping(page.url(), target, node.selector, true);
            trace.push({ intent: 'select', target, matched: node.selector, selected, ok: true });
          }
        } else if (checkMatch) {
          const isUncheck = /^(?:desmarcar|uncheck)/i.test(nClause);
          const target = checkMatch[1];
          const node = matchNode(graph, target, ['field'], page.url());
          if (!node) {
            trace.push({ intent: isUncheck ? 'uncheck' : 'check', target, ok: false, reason: 'no_matching_option' });
          } else {
            if (isUncheck) await page.uncheck(node.selector, { timeout: 10000 });
            else await page.check(node.selector, { timeout: 10000 });
            const verified = (await page.isChecked(node.selector).catch(() => !isUncheck)) === !isUncheck;
            recordMapping(page.url(), target, node.selector, true);
            trace.push({ intent: isUncheck ? 'uncheck' : 'check', target, matched: node.selector, verified, ok: true });
          }
        } else if (pressMatch) {
          const rawKey = pressMatch[1].toLowerCase();
          const keyMap = { esc: 'Escape', space: 'Space', enter: 'Enter', tab: 'Tab', backspace: 'Backspace', escape: 'Escape', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
          const key = keyMap[rawKey] || rawKey;
          await page.keyboard.press(key);
          trace.push({ intent: 'press', key, ok: true });
        } else if (waitTimeMatch) {
          const num = parseFloat(waitTimeMatch[1]);
          const unit = waitTimeMatch[2] || 's';
          const ms = Math.min(unit.startsWith('ms') ? num : num * 1000, 30000);
          await page.waitForTimeout(ms);
          trace.push({ intent: 'wait', ms, ok: true });
        } else if (screenshotMatch) {
          const outPath = '/data/user/0/com.agy/files/.gemini/antigravity-app/scratch/dom-auto-screenshot.png';
          await page.screenshot({ path: outPath, fullPage: true });
          const bytes = fs.existsSync(outPath) ? fs.statSync(outPath).size : 0;
          trace.push({ intent: 'screenshot', path: outPath, bytes, verified: bytes > 0, ok: bytes > 0 });
        } else if (pdfMatch) {
          const outPath = '/data/user/0/com.agy/files/.gemini/antigravity-app/scratch/dom-auto-page.pdf';
          await page.pdf({ path: outPath, format: 'A4', printBackground: true });
          const bytes = fs.existsSync(outPath) ? fs.statSync(outPath).size : 0;
          trace.push({ intent: 'pdf', path: outPath, bytes, verified: bytes > 0, ok: bytes > 0 });
        } else if (scrollMatch) {
          await page.evaluate(() => window.scrollBy(0, 800));
          trace.push({ intent: 'scroll', ok: true });
        } else if (extractMatch) {
          const target = norm(extractMatch[1] || 'links');
          const sel = /link|url/.test(target) ? 'a[href]' : /titulo|heading|h1/.test(target) ? 'h1, h2, h3' : 'pre, p, .text';
          const vals = await page.$$eval(sel, (els) => els.slice(0, 20).map((e) => (e.innerText || e.getAttribute('href') || '').trim()).filter(Boolean));
          trace.push({ intent: 'extract', target, selector: sel, count: vals.length, values: vals, ok: true });
        } else if (clickMatch) {
          const target = clickMatch[1] || (/enviar|submit/i.test(nClause) ? 'enviar' : '');
          const node = matchNode(graph, target || 'enviar', ['action', 'link'], page.url());
          if (!node) {
            trace.push({ intent: 'click', target, ok: false, reason: 'no_matching_action' });
          } else {
            const prevUrl = page.url();
            await Promise.allSettled([
              page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 3000 }),
              page.click(node.selector, { timeout: 10000 }),
            ]);
            await page.waitForLoadState('networkidle', { timeout: 2000 }).catch(() => {});
            recordMapping(prevUrl, target || 'enviar', node.selector, true);
            graph = await buildDomGraph(page).catch(() => graph);
            trace.push({ intent: 'click', target, matched: node.selector, urlChanged: page.url() !== prevUrl, ok: true });
          }
        } else {
          trace.push({ intent: 'unknown', clause, ok: false });
        }
      } catch (err) {
        trace.push({ intent: 'error', clause, ok: false, error: err.message });
      }
    }

    const okCount = trace.filter((t) => t.ok !== false).length;
    const summary =
      lang === 'pt'
        ? `Idioma detectado: PT | ${okCount}/${trace.length} ações executadas em ${page.url()}`
        : `Detected language: EN | ${okCount}/${trace.length} actions executed at ${page.url()}`;

    console.log(JSON.stringify({ language: lang, summary, finalUrl: page.url(), title: await page.title().catch(() => ''), graphStats: graph.stats, trace }, null, 2));
  } finally {
    await close();
  }
}

async function cmdRun(url, actionsJson, profileDir) {
  const actions = JSON.parse(actionsJson);
  const needsVisual = actions.some((a) => a.type === 'screenshot' || a.type === 'pdf');
  const { close, page } = await launchContext(profileDir, { blockMedia: !needsVisual });
  const results = [];
  try {
    await gotoSmart(page, url);
    for (const act of actions) {
      const timeout = act.timeout || 10000;
      try {
        if (act.type === 'click') {
          const prevUrl = page.url();
          await withRetry(() => page.click(act.selector, { timeout }));
          results.push({ type: 'click', selector: act.selector, urlChanged: page.url() !== prevUrl, ok: true });
        } else if (act.type === 'fill') {
          await withRetry(() => page.fill(act.selector, String(act.value ?? ''), { timeout }));
          const verified = (await page.inputValue(act.selector).catch(() => String(act.value ?? ''))) === String(act.value ?? '');
          results.push({ type: 'fill', selector: act.selector, verified, ok: true });
        } else if (act.type === 'select') {
          const selected = await page.selectOption(act.selector, act.value, { timeout });
          results.push({ type: 'select', selector: act.selector, selected, ok: true });
        } else if (act.type === 'check') {
          await page.check(act.selector, { timeout });
          results.push({ type: 'check', selector: act.selector, verified: await page.isChecked(act.selector).catch(() => true), ok: true });
        } else if (act.type === 'uncheck') {
          await page.uncheck(act.selector, { timeout });
          results.push({ type: 'uncheck', selector: act.selector, verified: !(await page.isChecked(act.selector).catch(() => false)), ok: true });
        } else if (act.type === 'hover') {
          await page.hover(act.selector, { timeout });
          results.push({ type: 'hover', selector: act.selector, ok: true });
        } else if (act.type === 'scroll') {
          if (act.selector) await page.locator(act.selector).scrollIntoViewIfNeeded({ timeout });
          else await page.evaluate((y) => window.scrollBy(0, y), act.y || 800);
          results.push({ type: 'scroll', ok: true });
        } else if (act.type === 'press') {
          await page.press(act.selector, act.key || 'Enter', { timeout });
          results.push({ type: 'press', selector: act.selector, key: act.key || 'Enter', ok: true });
        } else if (act.type === 'wait') {
          if (act.selector) await page.waitForSelector(act.selector, { timeout });
          else await page.waitForTimeout(act.ms || 1000);
          results.push({ type: 'wait', ok: true });
        } else if (act.type === 'extract') {
          const attr = act.attr || 'text';
          const vals = await page.$$eval(
            act.selector,
            (els, a) =>
              els.map((el) => {
                if (a === 'text') return (el.innerText || '').trim();
                if (a === 'html') return el.innerHTML;
                if (a === 'value') return el.value;
                return el.getAttribute(a);
              }),
            attr
          );
          results.push({ type: 'extract', selector: act.selector, attr, count: vals.length, values: vals, ok: true });
        } else if (act.type === 'eval') {
          const val = await page.evaluate((code) => eval(code), act.js);
          results.push({ type: 'eval', value: val, ok: true });
        } else if (act.type === 'screenshot') {
          await page.screenshot({ path: act.path, fullPage: act.fullPage !== false });
          const bytes = fs.existsSync(act.path) ? fs.statSync(act.path).size : 0;
          results.push({ type: 'screenshot', path: act.path, bytes, verified: bytes > 0, ok: bytes > 0 });
        } else if (act.type === 'upload') {
          const files = Array.isArray(act.files) ? act.files : [act.file];
          await page.setInputFiles(act.selector, files, { timeout });
          results.push({ type: 'upload', selector: act.selector, files, ok: true });
        } else if (act.type === 'download') {
          const outDir = act.outDir || '/storage/emulated/0/Download';
          const [dl] = await Promise.all([
            page.waitForEvent('download', { timeout: act.timeout || 20000 }),
            page.click(act.selector, { timeout }),
          ]);
          const savePath = path.join(outDir, dl.suggestedFilename());
          await dl.saveAs(savePath);
          const bytes = fs.existsSync(savePath) ? fs.statSync(savePath).size : 0;
          results.push({ type: 'download', path: savePath, bytes, ok: bytes > 0 });
        } else if (act.type === 'pdf') {
          await page.pdf({ path: act.path, format: act.format || 'A4', printBackground: true });
          const bytes = fs.existsSync(act.path) ? fs.statSync(act.path).size : 0;
          results.push({ type: 'pdf', path: act.path, bytes, verified: bytes > 0, ok: bytes > 0 });
        } else {
          results.push({ type: act.type, ok: false, error: `Unknown action type: ${act.type}` });
        }
      } catch (err) {
        results.push({ type: act.type, selector: act.selector, ok: false, error: err.message });
      }
    }
    console.log(JSON.stringify({ url: page.url(), title: await page.title().catch(() => ''), results }, null, 2));
  } finally {
    await close();
  }
}

async function cmdScreenshot(url, outPath, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: false });
  try {
    await gotoSmart(page, url);
    await page.screenshot({ path: outPath, fullPage: true });
    const bytes = fs.existsSync(outPath) ? fs.statSync(outPath).size : 0;
    console.log(JSON.stringify({ url: page.url(), title: await page.title(), screenshot: outPath, bytes, ok: bytes > 0 }));
  } finally {
    await close();
  }
}

async function cmdTable(url, tableIdx, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: true });
  try {
    await gotoSmart(page, url);
    const data = await page.evaluate((idx) => {
      const tables = Array.from(document.querySelectorAll('table'));
      const tbl = tables[idx];
      if (!tbl) return { tableCount: tables.length, rows: [] };
      const headers = Array.from(tbl.querySelectorAll('thead th, tr:first-child th')).map((h) => h.innerText.trim());
      const trs = Array.from(tbl.querySelectorAll('tbody tr, tr')).slice(headers.length ? 1 : 0, 100);
      const rows = trs.map((tr) => {
        const cells = Array.from(tr.querySelectorAll('td, th')).map((c) => c.innerText.trim());
        if (!headers.length) return cells;
        const obj = {};
        headers.forEach((h, i) => { obj[h || `col_${i}`] = cells[i] ?? ''; });
        return obj;
      }).filter((r) => (Array.isArray(r) ? r.length > 0 : Object.values(r).some(Boolean)));
      return { tableCount: tables.length, headers, rowCount: rows.length, rows };
    }, Number(tableIdx || 0));
    console.log(JSON.stringify({ url: page.url(), title: await page.title().catch(() => ''), ...data }, null, 2));
  } finally {
    await close();
  }
}

async function cmdApi(url, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: true });
  const apis = [];
  try {
    page.on('response', async (res) => {
      try {
        const rt = res.request().resourceType();
        const ct = (res.headers()['content-type'] || '').toLowerCase();
        if (rt === 'xhr' || rt === 'fetch' || ct.includes('application/json')) {
          const text = await res.text().catch(() => '');
          let data = text.slice(0, 2000);
          try { data = JSON.parse(text); } catch {}
          if (apis.length < 30) {
            apis.push({ url: res.url(), method: res.request().method(), status: res.status(), data });
          }
        }
      } catch {}
    });
    await gotoSmart(page, url);
    console.log(JSON.stringify({ url: page.url(), title: await page.title().catch(() => ''), apiCount: apis.length, apis }, null, 2));
  } finally {
    await close();
  }
}

async function cmdBatch(urlsJson, selector, profileDir) {
  const urls = JSON.parse(urlsJson);
  const args = ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-extensions', '--mute-audio', '--renderer-process-limit=2'];
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args });
  try {
    const concurrency = 4;
    const out = new Array(urls.length);
    let idx = 0;
    const worker = async () => {
      while (idx < urls.length) {
        const i = idx++;
        const u = urls[i];
        const page = await browser.newPage();
        try {
          await page.route('**/*', (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
          await gotoSmart(page, u);
          const extracted = selector
            ? await page.$$eval(selector, (els) => els.slice(0, 10).map((e) => (e.innerText || '').trim()).filter(Boolean))
            : undefined;
          out[i] = { url: page.url(), title: await page.title().catch(() => ''), extracted, ok: true };
        } catch (err) {
          out[i] = { url: u, ok: false, error: err.message };
        } finally {
          await page.close();
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
    console.log(JSON.stringify({ count: out.length, okCount: out.filter((x) => x.ok).length, results: out }, null, 2));
  } finally {
    await browser.close();
  }
}

async function cmdPdf(url, outPath, profileDir) {
  const { close, page } = await launchContext(profileDir, { blockMedia: false });
  try {
    await gotoSmart(page, url);
    await page.pdf({ path: outPath, format: 'A4', printBackground: true });
    const bytes = fs.existsSync(outPath) ? fs.statSync(outPath).size : 0;
    console.log(JSON.stringify({ url: page.url(), title: await page.title(), pdf: outPath, bytes, ok: bytes > 0 }));
  } finally {
    await close();
  }
}

const rawArgs = process.argv.slice(2);
let profileDir = null;
const args = [];
for (let i = 0; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--profile' && rawArgs[i + 1]) {
    profileDir = resolveProfileDir(rawArgs[++i]);
  } else {
    args.push(rawArgs[i]);
  }
}

const [cmd, arg1, arg2] = args;
if (cmd === 'memory') {
  console.log(JSON.stringify(loadMemory(), null, 2));
} else if (cmd === 'auto' && arg1) {
  const urlMatch = arg1.match(/https?:\/\/[^\s"'<>]+/i);
  if (!urlMatch) {
    console.error('auto requires a URL inside the natural language command.');
    process.exit(1);
  }
  const url = urlMatch[0].replace(/[.,;!?)]+$/, '');
  const intent = arg1.replace(urlMatch[0], '').trim() || 'extract all links';
  cmdNl(url, intent, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'inspect' && arg1) {
  cmdInspect(arg1, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'graphify' && arg1) {
  cmdGraphify(arg1, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'nl' && arg1 && arg2) {
  cmdNl(arg1, arg2, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'run' && arg1 && arg2) {
  cmdRun(arg1, arg2, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'screenshot' && arg1 && arg2) {
  cmdScreenshot(arg1, arg2, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'table' && arg1) {
  cmdTable(arg1, arg2 || 0, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'api' && arg1) {
  cmdApi(arg1, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'batch' && arg1) {
  cmdBatch(arg1, arg2 || null, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else if (cmd === 'pdf' && arg1 && arg2) {
  cmdPdf(arg1, arg2, profileDir).catch((e) => { console.error(e.message); process.exit(1); });
} else {
  console.error('Usage:\n  dom-auto [--profile <dir>] auto "<natural language with URL>"\n  dom-auto [--profile <dir>] inspect <url>\n  dom-auto [--profile <dir>] graphify <url>\n  dom-auto [--profile <dir>] nl <url> "<natural language>"\n  dom-auto [--profile <dir>] run <url> <actions-json>\n  dom-auto [--profile <dir>] screenshot <url> <out.png>\n  dom-auto [--profile <dir>] pdf <url> <out.pdf>\n  dom-auto memory');
  process.exit(1);
}
