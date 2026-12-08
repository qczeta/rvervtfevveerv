/**
 * Unit tests for hardened audit-hand-built-ui.js
 */
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { auditFile, appShellViolations, imageAssetViolations, runAudit } = require('./audit-hand-built-ui')

function expectBlocker(rel, src, substr) {
  const { blockers } = auditFile(rel, src)
  assert.ok(
    blockers.some((b) => b.includes(substr)),
    `expected blocker containing ${JSON.stringify(substr)}, got:\n${blockers.join('\n') || '(none)'}`,
  )
}

function expectClean(rel, src) {
  const { blockers } = auditFile(rel, src)
  assert.deepStrictEqual(blockers, [], `expected clean, got:\n${blockers.join('\n')}`)
}

function expectWarning(rel, src, substr) {
  const { warnings } = auditFile(rel, src)
  assert.ok(
    warnings.some((w) => w.includes(substr)),
    `expected warning containing ${JSON.stringify(substr)}, got:\n${warnings.join('\n') || '(none)'}`,
  )
}

{
  const src = `
import { AppShell as Shell } from "@/components/zeta/layouts/appshell";
export function NestedShell() { return <Shell><Shell /></Shell>; }
`
  assert.ok(appShellViolations('src/components/features/NestedShell.tsx', src, false).some(message => message.includes('nested AppShell')))
}

{
  const src = `
import { AppShell } from "@/components/zeta/layouts/appshell";
export function Page() { return <AppShell />; }
`
  assert.ok(auditFile('src/app/(app)/page.tsx', src, undefined, true).blockers.some(message => message.includes('shell-wired route/feature')))
}

{
  const src = `
import { AppShell } from "@/components/zeta/layouts/appshell";
import { LayoutDefault } from "@/components/zeta/layouts/layout-default";
export function ShellLayout() { return <AppShell layout={<LayoutDefault />} />; }
`
  assert.deepStrictEqual(appShellViolations('src/components/ShellLayout.tsx', src, true), [])
}

{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-shell-wiring-'))
  fs.mkdirSync(path.join(tmp, '.proto'), { recursive: true })
  fs.mkdirSync(path.join(tmp, 'src', 'app', '(app)'), { recursive: true })
  fs.mkdirSync(path.join(tmp, 'src', 'components'), { recursive: true })
  fs.writeFileSync(path.join(tmp, '.proto', 'preflight.json'), JSON.stringify({ shell: { wired: true } }))
  fs.writeFileSync(path.join(tmp, 'src', 'components', 'ShellLayout.tsx'), 'export function ShellLayout() { return null }')
  fs.writeFileSync(path.join(tmp, 'src', 'app', '(app)', 'layout.tsx'), 'export default function Layout() { return null }')
  fs.writeFileSync(path.join(tmp, 'src', 'app', '(app)', 'page.tsx'), `import { AppShell } from "@/components/zeta/layouts/appshell"; export default function Page() { return <AppShell /> }`)
  try {
    assert.ok(runAudit(tmp).blockers.some(message => message.includes('shell-wired route/feature')))
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

// Passes old audit (icon import) but must fail hardened rules
expectBlocker(
  'src/components/features/KpiStatCard.tsx',
  `
import BlocksTrendUp from "@/icons/blocks-trend-up";
const card = { padding: 16, borderRadius: 8, fontFamily: "Lato, sans-serif" };
export function KpiStatCard() {
  return (
    <div style={card} data-block="Statistic">
      <BlocksTrendUp />
      <span>42</span>
    </div>
  );
}
`,
  'inline style',
)

expectBlocker(
  'src/components/features/KpiStatCard.tsx',
  `
import BlocksTrendUp from "@/icons/blocks-trend-up";
export function KpiStatCard() {
  return (
    <div data-block="Statistic">
      <BlocksTrendUp />
    </div>
  );
}
`,
  'icon-only',
)

expectBlocker(
  'src/components/features/KpiStatCard.tsx',
  `
import BlocksTrendUp from "@/icons/blocks-trend-up";
export function KpiStatCard() {
  return (
    <div data-block="Statistic">
      <BlocksTrendUp />
    </div>
  );
}
`,
  'data-block="Statistic"',
)

// Compliant composition: structure import, no inline styles
expectClean(
  'src/components/features/Dashboard.tsx',
  `
import { ToggleGroup } from "@/components/shadcn/toggle-group";
import { Card } from "@/components/zeta/card";
export function Dashboard() {
  return (
    <div>
      <ToggleGroup type="single" />
      <Card />
    </div>
  );
}
`,
)

// App layout shell wrapper stays clean
expectClean(
  'src/app/(app)/layout.tsx',
  `
import { ShellLayout } from "@/components/ShellLayout";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <ShellLayout>{children}</ShellLayout>;
}
`,
)

expectBlocker(
  'src/components/ui/Button.tsx',
  `export function Button() { return <button>x</button>; }`,
  'src/components/ui/',
)

expectBlocker(
  'src/components/features/CampaignMediaStepper.tsx',
  `
import { Card } from "@/components/zeta/card";
export function CampaignMediaStepper() {
  return <section className="rounded-2xl p-6"><Card /></section>;
}
`,
  'non-token radius class "rounded-2xl"',
)

expectBlocker(
  'src/components/features/CampaignMediaStepper.tsx',
  `
import { Card } from "@/components/zeta/card";
export function CampaignMediaStepper() {
  return <section className="rounded-[20px] p-[22px]"><Card /></section>;
}
`,
  'ad hoc chrome utility "rounded-[20px]"',
)

expectBlocker(
  'src/components/features/CampaignMediaStepper.tsx',
  `
import { Card } from "@/components/zeta/card";
import { cn } from "@/lib/utils";
export function CampaignMediaStepper() {
  return <section className={cn("rounded-lg gap-[18px]")}><Card /></section>;
}
`,
  'non-token radius class "rounded-lg"',
)

expectClean(
  'src/components/features/CampaignMediaStepper.tsx',
  `
import { Card } from "@/components/zeta/card";
export function CampaignMediaStepper() {
  return <section className="rounded-[var(--radius-xl)]"><Card /></section>;
}
`,
)

expectBlocker(
  'src/components/features/EmptyState.tsx',
  `
import Image from "next/image";
export function EmptyState() {
  return <Image src="/generated-empty-state.png" alt="" width={400} height={300} />;
}
`,
  'unapproved image reference "/generated-empty-state.png"',
)

expectBlocker(
  'src/components/features/EmptyState.tsx',
  `
export function EmptyState() {
  return <img src="./generated-empty-state.png" alt="" />;
}
`,
  'relative image reference "./generated-empty-state.png"',
)

expectClean(
  'src/components/features/EmptyState.tsx',
  `
import Image from "next/image";
export function EmptyState() {
  return <Image src="/illustrations/8.png" alt="" width={400} height={300} />;
}
`,
)

expectWarning(
  'src/components/features/Pagination.tsx',
  `
import { Card } from "@/components/zeta/card";
export function Pagination() {
  return <Card><p>Page 2 of 5 complete</p></Card>;
}
`,
  'possible redundant visible copy',
)

expectWarning(
  'src/components/features/CampaignSetup.tsx',
  `
import { Card } from "@/components/zeta/card";
export function CampaignSetup() {
  return <Card><p>Begin by choosing a campaign goal, then select the outcome to optimize.</p></Card>;
}
`,
  'possible procedural helper copy',
)

expectWarning(
  'src/components/features/SingleTabPanel.tsx',
  `
import { Card } from "@/components/zeta/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
export function SingleTabPanel() {
  return (
    <Card>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>
      </Tabs>
    </Card>
  );
}
`,
  'single-option tab/navigation chrome',
)

{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-images-'))
  fs.mkdirSync(path.join(tmp, 'public', 'illustrations'), { recursive: true })
  fs.mkdirSync(path.join(tmp, 'public'), { recursive: true })
  fs.writeFileSync(path.join(tmp, 'public', 'illustrations', '1.png'), '')
  fs.writeFileSync(path.join(tmp, 'public', 'generated-empty-state.png'), '')
  const blockers = imageAssetViolations(tmp)
  assert.ok(
    blockers.some((b) => b.includes('public/generated-empty-state.png')),
    `expected image asset blocker, got:\n${blockers.join('\n') || '(none)'}`,
  )
}

// Faux CSS-grid table without primitives/Table must fail
expectBlocker(
  'src/components/features/CampaignTable.tsx',
  `
import { Checkbox } from "@/components/shadcn/checkbox";
import { Button } from "@/components/shadcn/button";
const ROW_GRID = "grid grid-cols-[36px_minmax(0,2fr)_1fr] gap-md";
function StatusPill() { return <span>Sending</span>; }
function HeaderCell() { return <span>Name</span>; }
export function CampaignTable() {
  return (
    <section>
      <div className={ROW_GRID}><HeaderCell /><StatusPill /></div>
      <div className={ROW_GRID}><Checkbox /><Button>View</Button></div>
    </section>
  );
}
`,
  'hand-built CSS-grid',
)

// Real primitives/Table is clean
expectClean(
  'src/components/features/AccountsTable.tsx',
  `
import { Table } from "@/components/shadcn/table";
import { Badge } from "@/components/shadcn/badge";
export function AccountsTable({ rows }: { rows: { id: string; name: string }[] }) {
  return (
    <Table
      columns={[
        { key: "name", title: "Name", dataIndex: "name" },
        { key: "status", title: "Status", render: () => <Badge>Active</Badge> },
      ]}
      data={rows}
      rowKey="id"
    />
  );
}
`,
)

// Library approval comes from project selection, and only covers the missing feature.
const libraryProject = fs.mkdtempSync(path.join(os.tmpdir(), 'ods-library-audit-'))
try {
  const features = path.join(libraryProject, 'src/components/features')
  const feature = path.join(features, 'BudgetChart.tsx')
  const manifest = path.join(libraryProject, 'libraries.json')
  const chart = `
import { PieChart as BudgetChart, Pie } from 'recharts';
export function Budget() {
  return (<section><BudgetChart><Pie dataKey="amount" /></BudgetChart></section>);
}
`
  const select = external => fs.writeFileSync(manifest, JSON.stringify({ external }))
  const audit = () => runAudit(libraryProject).blockers
  fs.mkdirSync(features, { recursive: true })
  fs.writeFileSync(feature, chart)
  fs.writeFileSync(path.join(libraryProject, 'package.json'), JSON.stringify({ dependencies: { recharts: '3.10.1' } }))
  assert.match(audit()[0], /no Olympus design-system import/)

  for (const external of [[{ npm: 'recharts' }], [{ npm: 'recharts', preset: 'd3' }], [{ custom: true, docsUrl: 'https://recharts.github.io' }]]) {
    select(external)
    assert.match(audit()[0], /no Olympus design-system import/)
  }
  select([{ npm: 'recharts', preset: 'recharts' }])
  assert.deepStrictEqual(audit(), [])

  fs.writeFileSync(feature, chart.replace('<BudgetChart><Pie dataKey="amount" /></BudgetChart>', '{/* <BudgetChart /> */}'))
  assert.match(audit()[0], /no Olympus design-system import/)

  fs.writeFileSync(feature, chart.replace('<section>', '<section className="rounded-2xl" data-block="PieChart"><button>Change budget</button>'))
  const blockers = audit().join('\n')
  assert.match(blockers, /non-token radius class/)
  assert.match(blockers, /data-block="PieChart" without importing a matching Olympus design-system component/)
  assert.match(blockers, /hand-built <button>/)

  fs.writeFileSync(feature, `import * as Flow from '@xyflow/react'; export function Graph() { return (<div><Flow.ReactFlow<CustomNode> /></div>); }`)
  select([{ npm: '@xyflow/react', preset: 'react-flow' }])
  assert.deepStrictEqual(audit(), [])

  fs.writeFileSync(feature, `import { select as d3Select } from 'd3'; export function Chart() { return (<div><svg ref={node => d3Select(node)} /></div>); }`)
  select([{ npm: 'd3', preset: 'd3' }])
  assert.deepStrictEqual(audit(), [])

  fs.writeFileSync(feature, `import Timeline from '@custom/timeline/view'; export function Plan() { return (<div><Timeline /></div>); }`)
  select([{ npm: '@custom/timeline', custom: true }])
  assert.deepStrictEqual(audit(), [])
} finally {
  fs.rmSync(libraryProject, { recursive: true, force: true })
}

console.log('audit-hand-built-ui tests passed')
