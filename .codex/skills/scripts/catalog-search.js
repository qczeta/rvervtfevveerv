#!/usr/bin/env node
/**
 * Search the materialized Olympus design-system manifest and runtime files.
 *
 * Usage:
 *   node catalog-search.js "card" --project dir
 *   node catalog-search.js --project dir                 (list mode)
 *   node catalog-search.js "data grid" --json --limit 5 --layer zeta
 *   node catalog-search.js "Kanban board" --log-gap "Needed a kanban board" --project dir
 *
 * Layer priority: olympus blocks/patterns/layouts, zeta, shadcncraft, shadcn, icons.
 * Exit codes: 0 match / list mode / gap logged, 1 missing or unreadable manifest, 2 no match.
 * Self-contained: Node built-ins only.
 */
const fs = require('fs');
const path = require('path');

// Layer order is the priority order. "olympus" holds blocks, patterns and layouts.
const LAYERS = [
  { id: 'olympus', heading: 'Olympus blocks, patterns and layouts (preferred)', action: 'Use this block' },
  { id: 'zeta', heading: 'Olympus components (zeta)', action: 'Use this component' },
  { id: 'shadcncraft', heading: 'shadcncraft (fallback)', action: 'Fallback: themed shadcncraft, log a gap' },
  { id: 'shadcn', heading: 'shadcn primitives (last resort)', action: 'Fallback: themed shadcn, log a gap' },
  { id: 'icons', heading: 'Icons', action: 'Use this icon' },
];
const LAYER_ALIASES = { block: 'olympus', blocks: 'olympus', pattern: 'olympus', patterns: 'olympus', layout: 'olympus', layouts: 'olympus' };
const GAP_FILE = path.join('.proto', 'design-system-gaps.jsonl');

// Data-driven synonyms: phrase -> names it may point at. Targets only count if they exist in the project.
// Extend here or through catalog-synonyms.json ({ "phrase": ["target", ...] }).
const SYNONYMS = {
  'data grid': ['table', 'data-table'], datagrid: ['table', 'data-table'], grid: ['table', 'data-table'],
  spreadsheet: ['table', 'data-table'], list: ['table'],
  popup: ['dialog'], modal: ['dialog'], overlay: ['dialog', 'sheet'], sheet: ['drawer'],
  dropdown: ['select', 'dropdown-menu'], combobox: ['select', 'combobox'], picker: ['select'],
  toast: ['sonner', 'toast'], snackbar: ['sonner', 'toast'], notification: ['sonner', 'toast'],
  tabs: ['tabs', 'segmented-control'], segmented: ['tabs', 'segmented-control'],
  sidebar: ['sidebar', 'navigation'], nav: ['navigation', 'sidebar'], navigation: ['sidebar', 'navigation'],
  drawer: ['sidebar', 'sheet', 'drawer'],
  chip: ['badge', 'tag'], pill: ['badge', 'tag'], label: ['badge', 'tag'], status: ['badge', 'tag'], tag: ['badge', 'tag'],
  stepper: ['stepper', 'steps', 'wizard'], wizard: ['stepper', 'steps', 'wizard'],
  'empty state': ['empty', 'empty-state'],
  kpi: ['statistic', 'stat'], metric: ['statistic', 'stat'], stat: ['statistic'], statistic: ['stat'],
  'search bar': ['search', 'input'], searchbar: ['search', 'input'],
  avatar: ['avatar'], profile: ['avatar'],
  tooltip: ['tooltip', 'popover', 'hover-card'], popover: ['popover', 'hover-card'], 'hover card': ['hover-card', 'popover'],
  accordion: ['accordion', 'collapsible'], collapse: ['collapsible', 'accordion'], collapsible: ['accordion', 'collapsible'],
  breadcrumb: ['breadcrumb'], breadcrumbs: ['breadcrumb'],
  pagination: ['pagination'], pager: ['pagination'],
  switch: ['switch', 'toggle'], toggle: ['switch', 'toggle'],
  checkbox: ['checkbox'], radio: ['radio-group', 'radio'], slider: ['slider'], range: ['slider'],
  progress: ['progress'], skeleton: ['skeleton'], loading: ['skeleton', 'spinner', 'progress'], spinner: ['spinner', 'progress'],
  card: ['card'], panel: ['card'],
  form: ['form', 'field'], input: ['input', 'text-field'], textfield: ['input', 'text-field'], 'text field': ['input', 'text-field'],
  textarea: ['textarea'], 'text area': ['textarea'],
  'date picker': ['date-picker', 'calendar'], datepicker: ['date-picker', 'calendar'], calendar: ['calendar', 'date-picker'], date: ['calendar', 'date-picker'],
  upload: ['file-upload', 'dropzone', 'upload'], dropzone: ['file-upload', 'dropzone'], file: ['file-upload'],
  alert: ['alert', 'banner', 'callout'], banner: ['alert', 'banner'], callout: ['alert', 'callout'],
  menu: ['dropdown-menu', 'context-menu', 'menu'], 'context menu': ['context-menu', 'dropdown-menu'],
  header: ['page-header', 'panel-header', 'header'], 'page header': ['page-header', 'header'], 'panel header': ['panel-header', 'header'],
  chart: ['chart'], graph: ['chart'], button: ['button'],
};

const args = process.argv.slice(2);
let term = '';
let project = process.cwd();
let asJson = false;
let limit = 0;
let layerFilter = '';
let gapText = null;
function optionValue(index, flag) {
  const value = args[index];
  if (!value || value.startsWith('--')) {
    console.error(`ERROR: ${flag} requires a value`);
    process.exit(2);
  }
  return value;
}
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') {
    console.log('Usage: catalog-search.js [search-term | --query search-term] [--project directory] [--json] [--limit count] [--layer name] [--log-gap description]');
    console.log('       catalog-search.js --project directory (list mode)');
    process.exit(0);
  } else if (a === '--project') project = path.resolve(optionValue(++i, a));
  else if (a === '--query') term = optionValue(++i, a);
  else if (a === '--json') asJson = true;
  else if (a === '--limit') {
    const value = optionValue(++i, a);
    if (!/^\d+$/.test(value)) {
      console.error('ERROR: --limit requires a non-negative integer');
      process.exit(2);
    }
    limit = Number(value);
  } else if (a === '--layer') layerFilter = optionValue(++i, a).toLowerCase();
  else if (a === '--log-gap') gapText = args[i + 1] && !args[i + 1].startsWith('-') ? args[++i] : '';
  else if (a === '--node-id') {
    console.log('Node-id lookup is not available in the Olympus runtime catalog. Search by component or Figma name.');
    process.exit(2);
  } else if (a === '--screen') {
    console.log('Screen recipes are not available in the Olympus runtime catalog. Search for layout or component names.');
    process.exit(2);
  } else if (a.startsWith('-')) {
    console.error(`ERROR: Unknown option "${a}". Run catalog-search.js --help for usage.`);
    process.exit(2);
  } else if (!term) term = a;
}
layerFilter = LAYER_ALIASES[layerFilter] || layerFilter;

function loadJson(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

function listFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const ent of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (!ext || ent.name.endsWith(ext)) results.push(full);
    }
  }
  return results.sort();
}

function titleize(fileName) {
  return fileName.replace(/\.[^.]+$/, '').split(/[-_]+/g).filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

// Split on spaces, hyphens, underscores, slashes, dots and camelCase; lowercase; light plural stemming.
function stem(t) { return t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t; }
function tokenize(text) {
  return String(text || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/).filter(Boolean).map((t) => stem(t.toLowerCase()));
}

function layerOf(group) {
  if (group === 'olympus-pattern' || group === 'olympus-layout') return 'olympus';
  return group;
}

function makeEntry(group, name, importPath, source) {
  const base = name.split('/').pop();
  return {
    layer: layerOf(group), group, name, label: titleize(base), importPath, source,
    baseNorm: tokenize(base).join(' '), nameNorm: tokenize(name).join(' '), labelNorm: tokenize(titleize(base)).join(' '),
    tokens: tokenize(name),
  };
}

function collectManifestEntries(manifest) {
  const out = [];
  const components = manifest.components || {};
  for (const groupName of ['zeta', 'shadcn']) {
    for (const name of components[groupName]?.available || []) {
      out.push(makeEntry(groupName, String(name), `@/components/${groupName}/${name}`, 'design-manifest.json'));
    }
  }
  for (const category of components.shadcncraft?.categories || []) {
    out.push(makeEntry('shadcncraft', String(category), `@/components/shadcncraft/${category}/...`, 'design-manifest.json'));
  }
  for (const name of manifest.patterns?.available || []) {
    out.push(makeEntry('olympus-pattern', String(name), `@/components/olympus/patterns/${name}`, 'design-manifest.json'));
  }
  for (const name of manifest.layouts?.available || []) {
    out.push(makeEntry('olympus-layout', String(name), `@/components/olympus/patterns/${name}`, 'design-manifest.json'));
  }
  return out;
}

function collectRuntimeFiles() {
  const out = [];
  const roots = [
    ['zeta', 'src/components/zeta', '@/components/zeta'],
    ['shadcn', 'src/components/shadcn', '@/components/shadcn'],
    ['shadcncraft', 'src/components/shadcncraft', '@/components/shadcncraft'],
    ['olympus', 'src/components/olympus', '@/components/olympus'],
    ['icons', 'src/icons', '@/icons'],
  ];
  for (const [group, rootRel, importRoot] of roots) {
    const root = path.join(project, rootRel);
    for (const filePath of listFiles(root, '.tsx')) {
      const rel = path.relative(root, filePath).replace(/\\/g, '/').replace(/\.tsx$/, '');
      out.push(makeEntry(group, rel, `${importRoot}/${rel}`, path.relative(project, filePath).replace(/\\/g, '/')));
    }
  }
  return out;
}

function loadSynonyms() {
  const merged = {};
  const add = (map) => {
    if (!map || typeof map !== 'object') return;
    const src = map.synonyms && typeof map.synonyms === 'object' ? map.synonyms : map;
    for (const [key, targets] of Object.entries(src)) {
      if (!Array.isArray(targets)) continue;
      const k = tokenize(key).join(' ');
      if (!k) continue;
      merged[k] = [...new Set([...(merged[k] || []), ...targets.map(String)])];
    }
  };
  add(SYNONYMS);
  add(loadJson(path.join(__dirname, 'catalog-synonyms.json')));
  add(loadJson(path.join(project, 'catalog-synonyms.json')));
  return merged;
}

function synonymTargets(qTokens, synonyms) {
  const padded = ` ${qTokens.join(' ')} `;
  const targets = [];
  for (const [key, list] of Object.entries(synonyms)) {
    if (padded.includes(` ${key} `)) targets.push(...list);
  }
  return [...new Set(targets.map((t) => tokenize(t).join(' ')).filter(Boolean))];
}

function tokenHit(qt, entry) {
  return entry.tokens.some((et) => et === qt || (qt.length >= 3 && et.startsWith(qt)));
}

function scoreEntry(entry, qNorm, qTokens, synTargets, rawTerm) {
  if (qNorm === entry.baseNorm || qNorm === entry.nameNorm || qNorm === entry.labelNorm) return { score: 100, matchedBy: 'exact' };
  if (entry.baseNorm.startsWith(qNorm) || entry.nameNorm.startsWith(qNorm)) return { score: 80, matchedBy: 'prefix' };
  const hits = qTokens.filter((qt) => tokenHit(qt, entry)).length;
  if (qTokens.length && hits === qTokens.length) return { score: 60, matchedBy: 'tokens' };
  let best = null;
  if (hits > 0) best = { score: Math.round(40 * (hits / qTokens.length)), matchedBy: 'some-tokens' };
  for (const target of synTargets) {
    const tTokens = target.split(' ');
    let s = 0;
    if (target === entry.baseNorm) s = 30;
    else if (tTokens.every((tt) => entry.tokens.includes(tt))) s = 25;
    if (s && (!best || s > best.score)) best = { score: s, matchedBy: 'synonym' };
  }
  if (best) return best;
  const rel = entry.importPath.toLowerCase().replace(/^@\/(components\/)?[a-z]+\//, '');
  if (rawTerm.length >= 3 && rel.includes(rawTerm.toLowerCase())) return { score: 10, matchedBy: 'path' };
  return null;
}

function layerRank(id) { return LAYERS.findIndex((l) => l.id === id); }
function layerInfo(id) { return LAYERS[layerRank(id)]; }

function search(entries, rawTerm) {
  const qTokens = tokenize(rawTerm);
  const qNorm = qTokens.join(' ');
  const synTargets = synonymTargets(qTokens, loadSynonyms());
  const hits = [];
  for (const entry of entries) {
    const r = scoreEntry(entry, qNorm, qTokens, synTargets, rawTerm);
    if (r) hits.push({ ...entry, score: r.score, matchedBy: r.matchedBy });
  }
  hits.sort((a, b) => layerRank(a.layer) - layerRank(b.layer) || b.score - a.score || a.name.localeCompare(b.name));
  return hits;
}

function dedupe(entries) {
  const seen = new Map();
  for (const e of entries) {
    const key = `${e.layer}|${e.importPath}`;
    if (!seen.has(key)) seen.set(key, e);
  }
  return [...seen.values()];
}

function publicHit(h, bestRank) {
  return {
    layer: h.layer, score: h.score, name: h.name, importPath: h.importPath, source: h.source,
    matchedBy: h.matchedBy, action: layerInfo(h.layer).action,
    ...(h.matchedBy === 'exact' && layerRank(h.layer) > bestRank ? { exactMatchInLowerLayer: true } : {}),
  };
}

function applyLimit(hits) {
  if (!limit || hits.length <= limit) return hits;
  const kept = hits.slice(0, limit);
  for (const h of hits.slice(limit)) if (h.matchedBy === 'exact' && !kept.includes(h)) kept.push(h);
  return kept;
}

function isInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function logGap(text, searchTerm, nearest) {
  try {
    const target = path.resolve(project, GAP_FILE);
    if (!isInside(path.resolve(project), target)) throw new Error('gap file would be outside the project');
    const dir = path.dirname(target);
    fs.mkdirSync(dir, { recursive: true });
    const realProject = fs.realpathSync(project);
    if (!isInside(realProject, fs.realpathSync(dir))) throw new Error('gap folder resolves outside the project');
    const record = {
      timestamp: new Date().toISOString(), needed: text, searchTerm,
      nearestMatches: nearest.slice(0, 5).map((h) => ({ layer: h.layer, name: h.name, importPath: h.importPath })),
    };
    fs.appendFileSync(target, JSON.stringify(record) + '\n');
    console.log(`Design-system gap logged to ${GAP_FILE}: ${text}`);
  } catch (err) {
    console.warn(`WARNING: could not log design-system gap (${err.message}). Continuing.`);
  }
}

const manifestPath = path.join(project, 'design-manifest.json');
let entries = [];
let manifestOk = true;
if (!fs.existsSync(manifestPath)) {
  manifestOk = false;
  console.error('ERROR: design-manifest.json not found — use Olympus Design Studio → Refresh design system');
} else {
  const manifest = loadJson(manifestPath);
  if (!manifest) {
    manifestOk = false;
    console.error('ERROR: Could not parse design-manifest.json');
  } else {
    entries = dedupe([...collectManifestEntries(manifest), ...collectRuntimeFiles()]);
  }
}

if (gapText !== null) {
  const needed = gapText || term;
  const searchTerm = term || gapText;
  const nearest = manifestOk && searchTerm ? search(entries, searchTerm) : [];
  logGap(needed, searchTerm, nearest);
  process.exit(0);
}

if (!manifestOk) process.exit(1);
if (layerFilter) entries = entries.filter((e) => e.layer === layerFilter);

if (!term) {
  const sorted = [...entries].sort((a, b) => layerRank(a.layer) - layerRank(b.layer) || a.name.localeCompare(b.name));
  if (asJson) {
    console.log(JSON.stringify(sorted.map((e) => ({ layer: e.layer, score: 0, name: e.name, importPath: e.importPath, source: e.source, matchedBy: 'list', action: layerInfo(e.layer).action })), null, 2));
    process.exit(0);
  }
  console.log('Olympus catalog: (list mode)');
  for (const layer of LAYERS) {
    const names = sorted.filter((e) => e.layer === layer.id).map((e) => e.name);
    if (!names.length) continue;
    const suffix = names.length > 20 ? `, ... ${names.length - 20} more` : '';
    console.log(`  ${layer.id}: ${names.slice(0, 20).join(', ')}${suffix}`);
  }
  console.log('\nLookup order: olympus blocks/patterns/layouts -> zeta -> shadcncraft -> shadcn (themed, last resort)');
  process.exit(0);
}

const all = search(entries, term);
if (!all.length) {
  if (asJson) console.log('[]');
  else {
    console.log(`Olympus catalog search: "${term}"`);
    console.log('\nNO MATCH — try alternate component names before hand-building UI.');
    console.log(`If nothing fits, record the gap: node .codex/skills/scripts/catalog-search.js "${term}" --log-gap "<what was needed>" --project "$(pwd)"`);
  }
  process.exit(2);
}

const bestRank = layerRank(all[0].layer);
const shown = applyLimit(all);
if (asJson) {
  console.log(JSON.stringify(shown.map((h) => publicHit(h, bestRank)), null, 2));
  process.exit(0);
}

console.log(`Olympus catalog search: "${term}"`);
console.log(`\nMatches: ${all.length}${shown.length < all.length ? ` (showing ${shown.length})` : ''}`);
for (const layer of LAYERS) {
  const group = shown.filter((h) => h.layer === layer.id);
  if (!group.length) continue;
  console.log(`\n== ${layer.heading} ==`);
  for (const h of group) {
    const pub = publicHit(h, bestRank);
    const tag = pub.exactMatchInLowerLayer ? ' [exact name match in a lower-priority layer]' : '';
    console.log(`  ${h.label} (${h.layer})${tag}`);
    console.log(`    name: ${h.name}`);
    console.log(`    import: ${h.importPath}`);
    console.log(`    source: ${h.source}`);
    console.log(`    layer: ${h.layer}  score: ${h.score}  matched by: ${h.matchedBy}`);
    console.log(`    Action: ${layer.action}`);
  }
}
const hasPreferred = all.some((h) => h.layer === 'olympus' || h.layer === 'zeta');
const hasFallback = all.some((h) => h.layer === 'shadcn' || h.layer === 'shadcncraft');
if (!hasPreferred && hasFallback) {
  console.log('\nDesign-system gap: no Olympus block or zeta component matched. Use the themed shadcn primitive, and record the gap by running:');
  console.log(`  node .codex/skills/scripts/catalog-search.js "${term}" --log-gap "<what was needed>" --project "$(pwd)"`);
}
