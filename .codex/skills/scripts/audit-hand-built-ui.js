#!/usr/bin/env node
/**
 * Fail if app/feature code hand-builds UI instead of design-system imports.
 *
 * Hardened rules (near-zero custom chrome):
 * 1. Ban JSX inline styles / CSSProperties chrome objects in app + features
 * 2. Ban hardcoded hex / fontFamily: "Lato in those trees
 * 3. Visual features need an Olympus component or a selected library used in the feature
 * 4. Fake data-block="X" without importing a matching DS export is a blocker
 * 5. Native <table>/<input>/… and CSS-grid faux tables require primitives/Table (not Table* dumps)
 * 6. src/components/ui/ is forbidden
 * 7. Ban ad hoc wrapper chrome: custom radius/spacing/shadow/size values must use DS variables
 * 8. Ban unapproved generated/downloaded imagery; use public/illustrations or public/backgrounds
 * 9. Warn on obvious visible copy redundancy: progress/status/count text that likely repeats component state
 * 10. Warn on obvious single-option navigation chrome
 * 11. Forbid AppShell nesting and AppShells added inside the scaffolded shell canvas
 *
 * Usage: node audit-hand-built-ui.js [project-dir]
 * Exit 0 = clean, 1 = blockers found.
 */
const fs = require('fs')
const path = require('path')
const ts = require('typescript')

/** Any DS react import (including icons). */
const DS_IMPORT_RE =
  /@\/(?:components\/(?:zeta|shadcn|shadcncraft|olympus)|icons)\//
/** Structure imports that actually provide layout chrome. */
const DS_STRUCTURE_IMPORT_RE =
  /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\//
const DS_ICON_ONLY_IMPORT_RE =
  /from\s+["']@\/icons\//
const HAS_JSX_UI_RE =
  /return\s*\([\s\S]*<(?:div|section|main|table|button|input|form|ul|nav|header|article)\b/i
const LIBRARY_PRESET_PACKAGES = new Map([
  ['recharts', 'recharts'],
  ['d3', 'd3'],
  ['react-flow', '@xyflow/react'],
])
const NPM_PACKAGE_RE = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i

/** JSX style prop — primary hardcoding vector (style={{…}} or style={obj}). */
const INLINE_STYLE_RE = /\bstyle\s*=\s*\{/
/** Typed or obvious chrome style bags. */
const CSS_PROPERTIES_RE =
  /:\s*(?:React\.)?CSSProperties\b|\b(?:padding|borderRadius|boxShadow|fontFamily)\s*:\s*(?:\d+|["']Lato)/
const HARDCODED_HEX_RE = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/
const HARDCODED_LATO_RE = /fontFamily\s*:\s*["']Lato\b/
const DATA_BLOCK_RE = /data-block\s*=\s*["']([^"']+)["']/g
const CLASS_NAME_RE =
  /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g
const CLASS_LIKE_STRING_RE =
  /["'`]([^"'`]*(?:\b(?:rounded(?:-[trbl]{1,2})?|p[trblxy]?|m[trblxy]?|gap(?:-[xy])?|space-[xy]|shadow|w|h|min-w|max-w|min-h|max-h)-)[^"'`]*)["'`]/g
const ARBITRARY_CHROME_TOKEN_RE =
  /^(?:rounded(?:-[trbl]{1,2})?|p[trblxy]?|m[trblxy]?|gap(?:-[xy])?|space-[xy]|shadow|w|h|min-w|max-w|min-h|max-h)-\[(.+)]$/
const NAMED_RADIUS_TOKEN_RE =
  /^rounded(?:-(?:none|sm|md|lg|xl|2xl|3xl|full))?$/
const DS_VAR_RE =
  /^var\(--(?:radius|spacing|space|size|shadow|container)-[a-z0-9-]+\)$/
const IMAGE_REF_RE =
  /(?:src|href)\s*=\s*(?:"([^"]+\.(?:png|jpe?g|webp|gif|svg))"|'([^']+\.(?:png|jpe?g|webp|gif|svg))'|\{["']([^"']+\.(?:png|jpe?g|webp|gif|svg))["']\})|url\(\s*["']?([^"')]+\.(?:png|jpe?g|webp|gif|svg))["']?\s*\)/gi
const IMAGE_FILE_RE = /\.(?:png|jpe?g|webp|gif|svg)$/i
const APPROVED_IMAGE_REF_RE =
  /^\/(?:illustrations|backgrounds)\/|^\/olympus-(?:logo|logo-dark|mark)\.svg$/
const REDUNDANT_VISIBLE_COPY_RE =
  /(?:current|selected|active|complete|completed|progress|page|phase|stage|item|items)[^<>{}]{0,48}(?:\d+\s*(?:\/|of)\s*\d+|selected|active|complete|completed)/gi
const PROCEDURAL_HELPER_COPY_RE =
  /\b(?:start with|begin by|then choose|then select|next choose|next select|first choose|first select)\b[^<>{}]{0,120}/gi
const DS_TABS_CHROME_RE = /<(?:Tabs|TabsList)\b/i
const DS_TAB_TRIGGER_RE = /<TabsTrigger\b/gi
const ARIA_TAB_RE = /role\s*=\s*["']tab["']/gi

/** Native / hand-rolled patterns → require a matching DS import hint. */
const CONTROL_RULES = [
  {
    id: 'table',
    markup: /<\s*table[\s>]/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Tt]able/,
    message:
      'hand-built <table> — import an Olympus Table component (see _reference/table-and-switch.md). Do not invent HTML tables',
  },
  {
    id: 'faux-table',
    markup:
      /grid-cols-\[[^\]]*(?:fr|px|minmax)[^\]]*].*?(?:HeaderCell|StatusPill|ROW_GRID|selectAll|Select all rows)|role\s*=\s*["'](?:table|rowgroup)["']/is,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Tt]able/,
    message:
      'hand-built CSS-grid / role=table list — use primitives/Table (+ Tag for status). Do not rebuild Table* dumps with Tailwind grids',
  },
  {
    id: 'switch',
    markup: /role\s*=\s*["']switch["']|function\s+Toggle\s*\(|const\s+Toggle\s*=/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Ss]witch/,
    message:
      'hand-built Toggle/switch — catalog-search "Switch / Basic" and import the DS Switch primitive/block',
  },
  {
    id: 'input',
    markup: /<\s*input\b/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Ii]nput/,
    message:
      'hand-built <input> — catalog-search "Input" and import primitives/Input or the matching block',
  },
  {
    id: 'textarea',
    markup: /<\s*textarea\b/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*(Textarea|Input|TextArea)/i,
    message:
      'hand-built <textarea> — catalog-search Textarea/Input and import the DS block',
  },
  {
    id: 'select',
    markup: /<\s*select\b/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*(Select|Dropdown|Combobox)/i,
    message:
      'hand-built <select> — catalog-search Select/Dropdown and import the DS block',
  },
  {
    id: 'button',
    markup: /<\s*button\b/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Bb]utton/,
    message:
      'hand-built <button> — catalog-search "Button" and import primitives/Button (icon-only: wrap DS Icon inside Button, not a raw <button>)',
  },
  {
    id: 'checkbox',
    markup: /<\s*input\b[^>]*type\s*=\s*["']checkbox["']|role\s*=\s*["']checkbox["']/i,
    dsHint:
      /from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/[^"']*[Cc]heckbox/,
    message:
      'hand-built checkbox — catalog-search "Checkbox" and import the DS block',
  },
]

/** Read-only design-system folders: never audited (they ARE the design system). */
const DS_DIRS = new Set(['design-system', 'zeta', 'shadcn', 'shadcncraft', 'olympus', 'icons', 'node_modules'])

function listTsx(dir, skip = new Set(['design-system'])) {
  if (!fs.existsSync(dir)) return []
  const out = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name)
      if (ent.isDirectory()) {
        if (skip.has(ent.name) || ent.name.startsWith('.')) continue
        stack.push(full)
      } else if (/\.(tsx|jsx)$/.test(ent.name)) out.push(full)
    }
  }
  return out
}

function isFeaturesPath(rel) {
  return rel.replace(/\\/g, '/').startsWith('src/components/features/')
}

function isUiPath(rel) {
  return rel.replace(/\\/g, '/').startsWith('src/components/ui/')
}

function isAppPath(rel) {
  return rel.replace(/\\/g, '/').startsWith('src/app/')
}

function collectImportedExportNames(src) {
  const names = new Set()
  const re =
    /import\s+(?:([\w$]+)|\{([^}]+)\})\s+from\s+["']@\/components\/(?:zeta|shadcn|shadcncraft|olympus)\/([^"']+)["']/g
  let m
  while ((m = re.exec(src))) {
    if (m[1]) names.add(m[1])
    if (m[2]) {
      for (const part of m[2].split(',')) {
        const bit = part.trim()
        if (!bit) continue
        const asMatch = bit.match(/(\w+)\s+as\s+(\w+)/)
        names.add(asMatch ? asMatch[2] : bit.split(/\s+/)[0])
      }
    }
    const stem = path.basename(m[3]).replace(/\.(tsx|ts|jsx|js)$/i, '')
    if (stem && stem !== 'index') names.add(stem)
  }
  return names
}

function selectedLibraryPackages(projectDir) {
  const packages = new Set()
  try {
    const { external } = JSON.parse(fs.readFileSync(path.join(projectDir, 'libraries.json'), 'utf8'))
    if (!Array.isArray(external)) return packages
    for (const entry of external) {
      if (!entry || entry.docsOnly === true || typeof entry.npm !== 'string' || !NPM_PACKAGE_RE.test(entry.npm)) continue
      const selected = entry.preset === undefined ? entry.custom === true : LIBRARY_PRESET_PACKAGES.get(entry.preset) === entry.npm
      if (selected) packages.add(entry.npm)
    }
  } catch { /* Missing or invalid project metadata grants no library fallback. */ }
  return packages
}

function usesSelectedLibrary(src, selectedPackages) {
  if (!selectedPackages?.size) return false
  const code = src.replace(/\/\*[\s\S]*?\*\/|^[ \t]*\/\/.*$/gm, '')
  const imports = /\bimport\s+(?!type\s)([\w$]+(?:\s*,\s*(?:\*\s+as\s+[\w$]+|\{[^}]*\}))?|\*\s+as\s+[\w$]+|\{[^}]*\})\s+from\s+['"]([^'"\n]+)['"]/g
  for (const [statement, clause, specifier] of code.matchAll(imports)) {
    const npm = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
    if (!selectedPackages.has(npm)) continue
    const defaultName = clause.match(/^[\w$]+/)?.[0]
    const namespaceName = clause.match(/\*\s+as\s+([\w$]+)/)?.[1]
    const namedImports = clause.match(/\{([^}]*)\}/)?.[1].split(',') ?? []
    const names = [defaultName, namespaceName, ...namedImports.flatMap(part => {
      const binding = part.trim().match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      return binding ? [binding[2] ?? binding[1]] : []
    })]
    for (const name of names.filter(Boolean)) {
      const escaped = name.replace(/\$/g, '\\$&')
      if (new RegExp(`<${escaped}(?:\\.[\\w$]+)*[\\s/<>]`).test(code)) return true
      // D3 is typically called from a React feature that renders an SVG or canvas.
      if (npm === 'd3' && /<(?:svg|canvas)\b/.test(code)
        && new RegExp(`(?<![\\w$.])${escaped}(?:\\.[\\w$]+)*\\s*\\(`).test(code.replace(statement, ''))) return true
    }
  }
  return false
}

function fakeDataBlockViolations(rel, src, imported) {
  const out = []
  DATA_BLOCK_RE.lastIndex = 0
  let m
  while ((m = DATA_BLOCK_RE.exec(src))) {
    const block = m[1]
    const normalized = block.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
    const hasMatch = [...imported].some((name) => {
      const n = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
      return n === normalized || n.includes(normalized) || normalized.includes(n)
    })
    if (!hasMatch) {
      out.push(
        `${rel}: data-block="${block}" without importing a matching Olympus design-system component — do not fake provenance; import and render the catalog shell`,
      )
    }
  }
  return out
}

function classTokens(src) {
  const out = new Set()
  CLASS_NAME_RE.lastIndex = 0
  let m
  while ((m = CLASS_NAME_RE.exec(src))) {
    const value = m[1] || m[2] || m[3] || ''
    for (const token of value.split(/\s+/).filter(Boolean)) out.add(token)
  }
  CLASS_LIKE_STRING_RE.lastIndex = 0
  while ((m = CLASS_LIKE_STRING_RE.exec(src))) {
    for (const token of m[1].split(/\s+/).filter(Boolean)) out.add(token)
  }
  return [...out]
}

function tokenDisciplineViolations(rel, src) {
  const blockers = []
  const warnings = []

  for (const token of classTokens(src)) {
    if (NAMED_RADIUS_TOKEN_RE.test(token)) {
      blockers.push(
        `${rel}: non-token radius class "${token}" — use an Olympus radius variable such as rounded-[var(--radius-xl)] or an existing component shell`,
      )
      continue
    }

    const arbitrary = token.match(ARBITRARY_CHROME_TOKEN_RE)
    if (arbitrary && !DS_VAR_RE.test(arbitrary[1])) {
      blockers.push(
        `${rel}: ad hoc chrome utility "${token}" — arbitrary radius/spacing/shadow/size values must use Olympus CSS variables, not one-off px/rem values`,
      )
    }

    if (/^(?:p[trblxy]?|m[trblxy]?|gap(?:-[xy])?|space-[xy])-\d+$/.test(token)) {
      warnings.push(
        `${rel}: numeric spacing utility "${token}" — verify it matches Olympus density; prefer component spacing or token-backed utilities for UI chrome`,
      )
    }
  }

  return { blockers, warnings }
}

function imageReferenceViolations(rel, src) {
  const blockers = []
  IMAGE_REF_RE.lastIndex = 0
  let m
  while ((m = IMAGE_REF_RE.exec(src))) {
    const ref = m[1] || m[2] || m[3] || m[4] || ''
    if (!ref || ref.startsWith('data:') || ref.startsWith('http://') || ref.startsWith('https://')) {
      blockers.push(
        `${rel}: external or embedded image "${ref}" — use an approved local asset from public/illustrations/ or public/backgrounds/ unless the user explicitly requested a new asset`,
      )
      continue
    }
    if (ref.startsWith('/') && !APPROVED_IMAGE_REF_RE.test(ref)) {
      blockers.push(
        `${rel}: unapproved image reference "${ref}" — illustration/product art must come from /illustrations/* and background art from /backgrounds/*`,
      )
    }
    if (!ref.startsWith('/') && !ref.startsWith('./') && !ref.startsWith('../')) continue
    if ((ref.startsWith('./') || ref.startsWith('../')) && IMAGE_FILE_RE.test(ref)) {
      blockers.push(
        `${rel}: relative image reference "${ref}" — use approved public assets via /illustrations/* or /backgrounds/* instead of local/generated image files`,
      )
    }
  }
  return blockers
}

function listImageAssets(projectDir) {
  const roots = [
    path.join(projectDir, 'public'),
    path.join(projectDir, 'src', 'app'),
    path.join(projectDir, 'src', 'components', 'features'),
    path.join(projectDir, 'src', 'assets'),
  ]
  const out = []
  for (const root of roots) {
    if (!fs.existsSync(root)) continue
    const stack = [root]
    while (stack.length) {
      const cur = stack.pop()
      for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, ent.name)
        if (ent.isDirectory()) stack.push(full)
        else if (IMAGE_FILE_RE.test(ent.name)) out.push(full)
      }
    }
  }
  return out
}

function olympusRuntimeAssetSet(projectDir) {
  const manifestPath = path.join(projectDir, '.proto', 'olympus-runtime-manifest.json')
  if (!fs.existsSync(manifestPath)) return new Set()
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const files = [...(manifest.prerequisites || []), ...(manifest.files || [])]
    return new Set(
      files
        .map((file) => typeof file?.to === 'string' ? file.to.replace(/\\/g, '/') : null)
        .filter((to) => to && to.startsWith('public/') && IMAGE_FILE_RE.test(to)),
    )
  } catch {
    return new Set()
  }
}

function imageAssetViolations(projectDir) {
  const blockers = []
  const olympusRuntimeAssets = olympusRuntimeAssetSet(projectDir)
  for (const file of listImageAssets(projectDir)) {
    const rel = path.relative(projectDir, file).replace(/\\/g, '/')
    const approved =
      olympusRuntimeAssets.has(rel) ||
      rel.startsWith('public/illustrations/') ||
      rel.startsWith('public/backgrounds/') ||
      /^public\/olympus-(?:logo|logo-dark|mark)\.svg$/.test(rel)
    if (!approved) {
      blockers.push(
        `${rel}: unapproved image asset — use public/illustrations/ for illustration/product art or public/backgrounds/ for background art. Do not add generated image files unless explicitly requested`,
      )
    }
  }
  return blockers
}

function informationRedundancyWarnings(rel, src) {
  const warnings = []
  REDUNDANT_VISIBLE_COPY_RE.lastIndex = 0
  let m
  while ((m = REDUNDANT_VISIBLE_COPY_RE.exec(src))) {
    const snippet = m[0].replace(/\s+/g, ' ').trim()
    warnings.push(
      `${rel}: possible redundant visible copy "${snippet}" — one fact should have one visible representation; remove helper text that only repeats component state/layout`,
    )
  }
  PROCEDURAL_HELPER_COPY_RE.lastIndex = 0
  while ((m = PROCEDURAL_HELPER_COPY_RE.exec(src))) {
    const snippet = m[0].replace(/\s+/g, ' ').trim()
    warnings.push(
      `${rel}: possible procedural helper copy "${snippet}" — the UI should explain the flow through hierarchy, labels, grouping, and action placement`,
    )
  }
  return warnings
}

function navigationChromeWarnings(rel, src) {
  const warnings = []
  const tabTriggerCount = (src.match(DS_TAB_TRIGGER_RE) || []).length
  const ariaTabCount = (src.match(ARIA_TAB_RE) || []).length
  if ((DS_TABS_CHROME_RE.test(src) && tabTriggerCount === 1) || ariaTabCount === 1) {
    warnings.push(
      `${rel}: single-option tab/navigation chrome — do not render tabs, segmented controls, filters, menus, or step navigation unless there are multiple real options`,
    )
  }
  return warnings
}

function appShellViolations(rel, src, appShellWired) {
  const normalized = rel.replace(/\\/g, '/')
  const routedCanvas = appShellWired && (isAppPath(normalized) || isFeaturesPath(normalized))
  const sourceFile = ts.createSourceFile(rel, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const shellNames = new Set()
  const appShellModules = /(?:^|\/)layouts?\/(?:appshell|appshell-athenaos|appshell-zmp)$/i

  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    if (!appShellModules.test(statement.moduleSpecifier.text)) continue
    const clause = statement.importClause
    if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) continue
    for (const binding of clause.namedBindings.elements) {
      const exported = binding.propertyName?.text ?? binding.name.text
      if (exported === 'AppShell' || exported === 'AppShellAthenaOS') shellNames.add(binding.name.text)
    }
  }

  if (!shellNames.size) return []
  const blockers = []
  function visit(node, shellAncestor = false) {
    if (ts.isJsxElement(node)) {
      const tag = node.openingElement.tagName
      const thisIsShell = ts.isIdentifier(tag) && shellNames.has(tag.text)
      if (thisIsShell) {
        if (shellAncestor) {
          blockers.push(`${rel}: nested AppShell — AppShell cannot render inside another AppShell`)
        } else if (routedCanvas) {
          blockers.push(`${rel}: AppShell inside a shell-wired route/feature — render canvas content there; Olympus OS-Shell layouts may be composed inside the existing AppShell`)
        }
      }
      for (const child of node.children) visit(child, shellAncestor || thisIsShell)
      return
    }
    if (ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName
      if (ts.isIdentifier(tag) && shellNames.has(tag.text)) {
        if (shellAncestor) blockers.push(`${rel}: nested AppShell — AppShell cannot render inside another AppShell`)
        else if (routedCanvas) blockers.push(`${rel}: AppShell inside a shell-wired route/feature — render canvas content there; Olympus OS-Shell layouts may be composed inside the existing AppShell`)
      }
      return
    }
    ts.forEachChild(node, child => visit(child, shellAncestor))
  }
  visit(sourceFile)
  return [...new Set(blockers)]
}

function auditFile(rel, src, selectedPackages, appShellWired = false) {
  const blockers = []
  const warnings = []
  const hasDsImport = DS_IMPORT_RE.test(src)
  const hasStructureImport = DS_STRUCTURE_IMPORT_RE.test(src)
  const hasIconImport = DS_ICON_ONLY_IMPORT_RE.test(src)
  const imported = collectImportedExportNames(src)

  if (isUiPath(rel)) {
    blockers.push(
      `${rel}: src/components/ui/ is forbidden for DS duplicates — import from @/components/zeta, @/components/shadcn, or @/components/shadcncraft instead`,
    )
    return { blockers, warnings }
  }

  const inScopedTree = isFeaturesPath(rel) || isAppPath(rel)

  blockers.push(...appShellViolations(rel, src, appShellWired))

  if (inScopedTree && INLINE_STYLE_RE.test(src)) {
    blockers.push(
      `${rel}: inline style={…} is forbidden in app/features — use catalog shells (layout lives in src/design-system). Wire data/state only`,
    )
  }

  if (inScopedTree && CSS_PROPERTIES_RE.test(src)) {
    blockers.push(
      `${rel}: CSSProperties / hardcoded chrome values (padding/radius/shadow/Lato) are forbidden — do not rebuild Statistic/Table/Card in features/`,
    )
  }

  if (inScopedTree && HARDCODED_HEX_RE.test(src)) {
    blockers.push(
      `${rel}: hardcoded hex color — use Olympus CSS variables or Tailwind token utilities from the design system`,
    )
  }

  if (inScopedTree && HARDCODED_LATO_RE.test(src)) {
    blockers.push(
      `${rel}: hardcoded fontFamily "Lato" — typography comes from DS tokens / generated shells`,
    )
  }

  if (inScopedTree) {
    const tokenDiscipline = tokenDisciplineViolations(rel, src)
    blockers.push(...tokenDiscipline.blockers)
    warnings.push(...tokenDiscipline.warnings)
    blockers.push(...imageReferenceViolations(rel, src))
    warnings.push(...informationRedundancyWarnings(rel, src))
    warnings.push(...navigationChromeWarnings(rel, src))
  }

  for (const rule of CONTROL_RULES) {
    if (!rule.markup.test(src)) continue
    if (rule.dsHint.test(src) && hasStructureImport) {
      warnings.push(
        `${rel}: native ${rule.id} markup alongside DS import — prefer composing the DS component only`,
      )
    } else {
      blockers.push(`${rel}: ${rule.message}`)
    }
  }

  if (isFeaturesPath(rel) && HAS_JSX_UI_RE.test(src) && !hasStructureImport && !usesSelectedLibrary(src, selectedPackages)) {
    if (!hasDsImport) {
      blockers.push(
        `${rel}: features/ UI with no Olympus design-system import or selected library in use — resolve the catalog component or approved fallback`,
      )
    } else if (hasIconImport) {
      blockers.push(
        `${rel}: icon-only design-system import is not enough — render an Olympus component or an approved feature fallback`,
      )
    }
  }

  if (inScopedTree) {
    blockers.push(...fakeDataBlockViolations(rel, src, imported))
  }

  return { blockers, warnings }
}

function runAudit(projectDir, opts = {}) {
  // --all-src: projects brought into Olympus from elsewhere keep screens in src/pages, src/routes,
  // src/views… so audit everything under src except the read-only design-system folders.
  const roots = opts.allSrc
    ? [path.join(projectDir, 'src')]
    : [
        path.join(projectDir, 'src', 'components', 'features'),
        path.join(projectDir, 'src', 'components', 'ui'),
        path.join(projectDir, 'src', 'app'),
      ]
  const skip = opts.allSrc ? DS_DIRS : new Set(['design-system'])
  const selectedPackages = selectedLibraryPackages(projectDir)
  let appShellWired = false
  try {
    const preflight = JSON.parse(fs.readFileSync(path.join(projectDir, '.proto', 'preflight.json'), 'utf8'))
    appShellWired = preflight.shell?.wired === true
  } catch {
    appShellWired = fs.existsSync(path.join(projectDir, 'src', 'app', '(app)', 'layout.tsx'))
      && fs.existsSync(path.join(projectDir, 'src', 'components', 'ShellLayout.tsx'))
  }

  const blockers = []
  const warnings = []

  for (const root of roots) {
    for (const file of listTsx(root, skip)) {
      const rel = path.relative(projectDir, file).replace(/\\/g, '/')
      const src = fs.readFileSync(file, 'utf8')
      const result = auditFile(rel, src, selectedPackages, appShellWired)
      blockers.push(...result.blockers)
      warnings.push(...result.warnings)
    }
  }

  blockers.push(...imageAssetViolations(projectDir))

  const uniq = (arr) => [...new Set(arr)]
  return { blockers: uniq(blockers), warnings: uniq(warnings) }
}

function main() {
  const args = process.argv.slice(2)
  const project = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd())
  const { blockers: blockerList, warnings: warningList } = runAudit(project, { allSrc: args.includes('--all-src') })

  console.log(`▶ audit-hand-built-ui — ${project}`)
  if (blockerList.length) {
    console.log(`\nBlockers (${blockerList.length}):`)
    blockerList.forEach((b) => console.log(`  ✖  ${b}`))
  }
  if (warningList.length) {
    console.log(`\nWarnings (${warningList.length}):`)
    warningList.forEach((w) => console.log(`  ⚠  ${w}`))
  }
  if (!blockerList.length && !warningList.length) {
    console.log('  ✔  no hand-built UI patterns found')
  }

  if (blockerList.length) {
    console.log(
      '\nUse the catalog match or an approved fallback. See .codex/skills/_reference/compose-from-catalog.md.',
    )
    console.log(
      'Use Olympus components and tokens for page chrome.',
    )
    process.exit(1)
  }
  console.log('✔ audit-hand-built-ui passed')
  process.exit(0)
}

if (require.main === module) {
  main()
}

module.exports = {
  auditFile,
  appShellViolations,
  runAudit,
  CONTROL_RULES,
  INLINE_STYLE_RE,
  DS_STRUCTURE_IMPORT_RE,
  tokenDisciplineViolations,
  imageReferenceViolations,
  imageAssetViolations,
  informationRedundancyWarnings,
  navigationChromeWarnings,
}
