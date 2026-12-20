// Exercise public roster controls and the resulting React elements without a browser.
const assert = require('node:assert/strict')
const test = require('node:test')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const ts = require('typescript')
const fileName = join(__dirname, '../features/storefront/components/Roster.tsx')
const { outputText, diagnostics } = ts.transpileModule(readFileSync(fileName, 'utf8'), {
  fileName, reportDiagnostics: true,
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
})
assert.equal(diagnostics.length, 0)
const rows = [
  { id: 'a', fullName: 'Renée O’Neil', sport: 'Golf' },
  { id: 'b', fullName: 'Renée O’Neil-Smith', sport: 'Swimming' },
  { id: 'c', fullName: 'Rene Oneil', sport: 'Swimming' },
]

function directory() {
  const state = []
  let cursor, effects
  const hooks = {
    useRef: () => ({ current: null }),
    useEffect: effect => effects.push(effect),
    useState(initial) {
      const i = cursor++
      if (!(i in state)) state[i] = initial
      return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value }]
    },
  }
  const imports = {
    react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'), 'next/link': { default: 'a' },
    'lucide-react': { Search: 'search', ArrowUpRight: 'arrow' },
    '../screens/Shell': { AthletePhoto: 'img', athleteLine: () => '' },
  }
  const out = {}
  Function('exports', 'require', 'window', 'history', outputText)(out, name => {
    assert.ok(Object.hasOwn(imports, name), name)
    return imports[name]
  }, { addEventListener() {}, removeEventListener() {} }, { state: null })
  return (athletes = rows) => {
    cursor = 0
    effects = []
    const nodes = []
    function visit(node) {
      if (Array.isArray(node)) return node.forEach(visit)
      if (node?.props) { nodes.push(node); visit(node.props.children) }
    }
    visit(out.Roster({ athletes, hasSpotlight: true }))
    const input = nodes.find(n => n.type === 'input').props
    const buttons = nodes.filter(n => n.type === 'button')
    effects.forEach(effect => effect())
    return {
      type: value => input.onChange({ target: { value } }), value: input.value,
      click: text => buttons.find(b => b.props.children === text).props.onClick(),
      selected: buttons.filter(b => b.props['aria-pressed']).map(b => b.props.children),
      ids: nodes.filter(n => n.props['data-player']).map(n => n.props['data-player']),
      names: nodes.filter(n => n.type === 'h3').map(n => n.props.children),
    }
  }
}

for (const query of ['Rene\u0301e', ' Renée\u00a0  O’Neil ', "O'Neil", 'O’Neil‑Smith']) {
  test(`name matching: ${JSON.stringify(query)}`, () => {
    const render = directory()
    render().type(query)
    const view = render()
    assert.equal(view.value, query)
    assert.deepEqual(view.ids, query.endsWith('Smith') ? ['b'] : ['a', 'b'])
    assert.equal(view.names.at(-1), rows[1].fullName)
    view.click('Swimming')
    assert.deepEqual(render().ids, ['b'])
  })
}

test('removing a sport falls back to All sports without losing search or reviving the filter', () => {
  const render = directory()
  render().click('Golf')
  render().type('Renée')
  assert.deepEqual(render([...rows]).ids, ['a'])
  const refreshed = render(rows.slice(1))
  assert.deepEqual(refreshed.selected, ['All sports'])
  assert.equal(refreshed.value, 'Renée')
  assert.deepEqual(refreshed.ids, ['b'])
  assert.deepEqual(render().ids, ['a', 'b'])
})

test('distinct names stay distinct; clear filters resets both controls', () => {
  const render = directory()
  render().type('Oneil')
  assert.deepEqual(render().ids, ['c'])
  render().click('Golf')
  assert.deepEqual(render().ids, [])
  render().click('Clear filters')
  assert.deepEqual(render().ids, ['a', 'b', 'c'])
  assert.equal(render().value, '')
})
