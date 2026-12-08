#!/usr/bin/env node
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'catalog-search.js');

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-search-'));
  write(path.join(dir, 'design-manifest.json'), JSON.stringify({
    components: {
      zeta: { available: ['button', 'card', 'badge'] },
      shadcn: { available: ['table', 'dialog', 'select', 'card', 'sonner'] },
      shadcncraft: { categories: ['hero-sections', 'pricing'] },
    },
    patterns: { available: ['settings-panel'] },
    layouts: { available: ['dashboard-shell'] },
  }));
  write(path.join(dir, 'src/components/zeta/button.tsx'), 'export const Button = () => null;');
  write(path.join(dir, 'src/components/shadcn/data-table.tsx'), 'export const DataTable = () => null;');
  write(path.join(dir, 'src/components/olympus/patterns/settings-panel.tsx'), 'export const SettingsPanel = () => null;');
  write(path.join(dir, 'src/components/olympus/KpiStatCard.tsx'), 'export const KpiStatCard = () => null;');
  write(path.join(dir, 'src/icons/arrow-left.tsx'), 'export const ArrowLeft = () => null;');
  return dir;
}

function run(args, opts = {}) {
  const r = spawnSync('node', [SCRIPT, ...args], { encoding: 'utf8', cwd: opts.cwd });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const project = makeFixture();
const P = ['--project', project];
const json = (term, extra = []) => JSON.parse(run([term, ...P, '--json', ...extra]).out);

test('layers are printed in priority order', () => {
  const r = run(['card', ...P]);
  assert.equal(r.code, 0);
  const idx = (s) => r.out.indexOf(s);
  assert.ok(idx('Olympus blocks') !== -1 && idx('Olympus components (zeta)') !== -1 && idx('shadcn primitives') !== -1);
  assert.ok(idx('Olympus blocks') < idx('Olympus components (zeta)'));
  assert.ok(idx('Olympus components (zeta)') < idx('shadcn primitives'));
  assert.match(r.out, /Action: Use this block/);
  assert.match(r.out, /Action: Use this component/);
});

test('list mode prints layers in priority order', () => {
  const r = run(P);
  assert.equal(r.code, 0);
  assert.ok(r.out.indexOf('olympus:') < r.out.indexOf('zeta:'));
  assert.ok(r.out.indexOf('zeta:') < r.out.indexOf('shadcncraft:'));
  assert.ok(r.out.indexOf('shadcncraft:') < r.out.indexOf('shadcn:'));
});

test('"data grid" finds Table', () => {
  const names = json('data grid').map((h) => h.name);
  assert.ok(names.includes('table'));
});

test('"popup" finds Dialog', () => {
  const hit = json('popup').find((h) => h.name === 'dialog');
  assert.ok(hit);
  assert.equal(hit.matchedBy, 'synonym');
  assert.equal(hit.layer, 'shadcn');
});

test('shadcn-only match prints a design-system gap note', () => {
  const r = run(['popup', ...P]);
  assert.match(r.out, /Design-system gap/);
  assert.match(r.out, /--log-gap/);
  assert.match(r.out, /Fallback: themed shadcn, log a gap/);
});

test('exact match in a lower layer is still shown and labelled', () => {
  const hits = json('card');
  assert.ok(hits.some((h) => h.layer === 'olympus'));
  const lower = hits.find((h) => h.layer === 'shadcn' && h.name === 'card');
  assert.ok(lower);
  assert.equal(lower.exactMatchInLowerLayer, true);
  assert.match(run(['card', ...P]).out, /exact name match in a lower-priority layer/);
  const limited = json('card', ['--limit', '1']);
  assert.ok(limited.some((h) => h.layer === 'shadcn' && h.name === 'card'));
});

test('no match exits 2', () => {
  assert.equal(run(['zzzqqq', ...P]).code, 2);
});

test('missing manifest exits 1', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-empty-'));
  const r = run(['card', '--project', empty]);
  assert.equal(r.code, 1);
  assert.match(r.err, /design-manifest.json not found/);
});

test('--json is valid with the documented fields', () => {
  const hits = json('button');
  assert.ok(Array.isArray(hits) && hits.length);
  for (const key of ['layer', 'score', 'name', 'importPath', 'source', 'matchedBy']) assert.ok(key in hits[0]);
  assert.equal(hits[0].name, 'button');
  assert.equal(hits[0].score, 100);
});

test('--limit caps results', () => {
  assert.ok(json('table').length >= 1);
  assert.equal(json('a', ['--limit', '2']).filter((h) => h.matchedBy !== 'exact').length <= 2, true);
  assert.equal(json('card', ['--limit', '1']).filter((h) => h.matchedBy !== 'exact').length <= 1, true);
});

test('--layer filters to one layer', () => {
  const hits = json('card', ['--layer', 'zeta']);
  assert.ok(hits.length && hits.every((h) => h.layer === 'zeta'));
  const blocks = json('settings', ['--layer', 'blocks']);
  assert.ok(blocks.length && blocks.every((h) => h.layer === 'olympus'));
});

test('--log-gap writes inside the project only', () => {
  const r = run(['kanban board', '--log-gap', 'Needed a kanban board', ...P]);
  assert.equal(r.code, 0);
  const file = path.join(project, '.proto', 'design-system-gaps.jsonl');
  const rec = JSON.parse(fs.readFileSync(file, 'utf8').trim().split('\n').pop());
  assert.equal(rec.needed, 'Needed a kanban board');
  assert.equal(rec.searchTerm, 'kanban board');
  assert.ok(rec.timestamp && Array.isArray(rec.nearestMatches));
  const cwdOther = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-cwd-'));
  run(['x', '--log-gap', 'y', ...P], { cwd: cwdOther });
  assert.deepEqual(fs.readdirSync(cwdOther), []);
});

test('--log-gap warns instead of failing when not writable', () => {
  const blocked = makeFixture();
  write(path.join(blocked, '.proto'), 'a file, not a folder');
  const r = run(['thing', '--log-gap', 'thing', '--project', blocked]);
  assert.equal(r.code, 0);
  assert.match(r.err, /WARNING/);
});

test('user synonym file merges, and missing targets are skipped', () => {
  const dir = makeFixture();
  write(path.join(dir, 'catalog-synonyms.json'), JSON.stringify({ 'pricing grid': ['pricing'], blorp: ['nonexistent-thing', 'badge'] }));
  const a = JSON.parse(run(['pricing grid', '--project', dir, '--json']).out);
  assert.ok(a.some((h) => h.name === 'pricing'));
  const b = JSON.parse(run(['blorp', '--project', dir, '--json']).out);
  assert.deepEqual(b.map((h) => h.name), ['badge']);
  assert.ok(!b.some((h) => h.name === 'nonexistent-thing'));
});

test('camelCase file names are tokenised', () => {
  const hits = json('stat card');
  assert.ok(hits.some((h) => h.name === 'KpiStatCard' && h.matchedBy === 'tokens'));
});

test('synonym matches never invent components', () => {
  const names = json('toast').map((h) => h.name);
  assert.deepEqual(names, ['sonner']);
});

test('old invocation shapes still work, including cwd fallback', () => {
  assert.equal(run(['Card', '--project', project]).code, 0);
  assert.equal(run(['--project', project]).code, 0);
  const r = run(['Button'], { cwd: project });
  assert.equal(r.code, 0);
  assert.match(r.out, /@\/components\/zeta\/button/);
});


test('--query preserves the named search form alongside JSON output', () => {
  const positional = run(['card', ...P, '--json']);
  const named = run(['--query', 'card', ...P, '--json']);
  assert.equal(named.code, 0, named.err);
  assert.deepEqual(JSON.parse(named.out), JSON.parse(positional.out));
});

test('--help works without a manifest', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-help-'));
  const r = run(['--help'], { cwd: empty });
  assert.equal(r.code, 0);
  assert.match(r.out, /--query/);
  assert.match(r.out, /--json/);
});

test('invalid options fail with a clear usage error', () => {
  for (const args of [['--typo'], ['--query'], ['--project'], ['--limit', 'bad'], ['--layer']]) {
    const r = run(args);
    assert.equal(r.code, 2, JSON.stringify(args));
    assert.match(r.err, /ERROR:/);
    assert.doesNotMatch(r.err, /ReferenceError/);
  }
});

test('runtime-only components are searchable with an absolute project path', () => {
  const hits = json('stat card');
  const hit = hits.find((hit) => hit.name === 'KpiStatCard');
  assert.ok(hit);
  assert.equal(hit.importPath, '@/components/olympus/KpiStatCard');
});


test('--log-gap can use the query as its description', () => {
  const r = run(['missing widget', '--log-gap', ...P]);
  assert.equal(r.code, 0, r.err);
  const records = fs.readFileSync(path.join(project, '.proto', 'design-system-gaps.jsonl'), 'utf8').trim().split('\n');
  assert.equal(JSON.parse(records.pop()).needed, 'missing widget');
});
