const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const ts = require('typescript')

const fileName = 'features/storefront/components/Spotlight.tsx'
const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), {
  fileName, reportDiagnostics: true,
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
})
assert.equal(diagnostics.length, 0)

// Keep the same Spotlight mounted across new sets of featured profiles.
function spotlight() {
  let selection
  const imports = {
    react: { useState(initial) {
      if (selection === undefined) selection = initial
      return [selection, value => { selection = value }]
    } },
    'react/jsx-runtime': require('react/jsx-runtime'), 'next/link': { default: 'a' },
    'lucide-react': { ArrowRight: 'arrow' }, '../screens/Shell': { AthletePhoto: 'photo', athleteLine: () => '' },
  }
  const out = {}
  Function('exports', 'require', outputText)(out, name => {
    assert.ok(Object.hasOwn(imports, name), name)
    return imports[name]
  })
  return (...athletes) => {
    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) return node.forEach(walk)
      if (!node?.props) return
      nodes.push(node)
      walk(node.props.children)
    }
    walk(out.Spotlight({ athletes }))
    const props = type => nodes.filter(n => n.type === type).map(n => n.props)
    const buttons = props('button')
    return {
      pick(index) { buttons[index].onClick() },
      check(expected) {
        assert.deepEqual(props('a').map(link => link.href), ['/athletes/' + expected.id])
        assert.equal(props('h2')[0].children, expected.fullName)
        assert.equal(props('photo')[0].athlete, expected)
        assert.deepEqual(buttons.filter(b => b['aria-pressed']).map(b => b['aria-label']),
          athletes.length > 1 ? ['Show ' + expected.fullName] : [])
      },
    }
  }
}
const a = { id: 'a', fullName: 'A' }
const b = { id: 'b', fullName: 'B' }
const c = { id: 'c', fullName: 'C' }

test('Read Profile follows the chosen athlete across reorder and refreshed public details', () => {
  const render = spotlight()
  render(a, b, c).pick(1)
  const updated = { ...b, fullName: 'B updated' }
  render(updated, c, a).check(updated)
})

test('removing a selected athlete clears the choice rather than reviving an old index', () => {
  const render = spotlight()
  render(a, b, c).pick(2)
  render(a).check(a)
  render(a, b, c).check(a)
})

test('unselected spotlight follows the current lead and every control opens its own profile', () => {
  const render = spotlight()
  render(a, b).check(a)
  render(c, b, a).check(c)
  for (const [index, athlete] of [c, b, a].entries()) {
    render(c, b, a).pick(index)
    render(c, b, a).check(athlete)
  }
})
