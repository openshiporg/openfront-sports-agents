const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const test = require('node:test')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

// Render the actual page, command and native button without running a command.
function load(fileName, ports) {
  const { outputText, diagnostics } = ts.transpileModule(readFileSync(fileName, 'utf8'), {
    fileName, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  })
  assert.deepEqual(diagnostics, [])
  const out = {}
  Function('exports', 'require', outputText)(out, id => {
    if (id === 'react/jsx-runtime') return require(id)
    assert.ok(Object.hasOwn(ports, id), id)
    return ports[id]
  })
  return out
}
const button = load('components/ui/button.tsx', {
  react: React, 'class-variance-authority': require('class-variance-authority'), '@radix-ui/react-slot': {}, '@/lib/utils': { cn: () => '' },
})
const commands = load('features/platform/components/CommandButton.tsx', {
  react: { default: React }, 'next/navigation': { useRouter: () => ({}) }, '@/components/ui/button': button, '../actions/agency': {},
})
const tasks = [
  { id: 'a', title: 'Follow up', athlete: { fullName: 'Alex' }, assignee: { id: 'me', name: 'Pat' } },
  { id: 'b', title: 'Follow up', athlete: { fullName: 'Blair' } },
  { id: 'c', title: 'Review schedule' },
]
const mine = tasks.filter(t => t.assignee?.id === 'me')
const page = load('features/platform/tasks/screens/TasksPage.tsx', {
  'next/link': {},
  '../../components/CommandButton': commands,
  '../../components/Section': { PlatformPage: 'main', Section: 'section', Row: 'div', Cell: 'span' },
  '../../components/ScrollTabs': {}, '../../components/StatusLabel': {}, '../components/AddTask': {},
  '../../lib/query': { platformQuery: async () => ({ tasks, count: tasks.length, authenticatedItem: { id: 'me', tasks: mine, count: mine.length } }), day: () => '' },
}).default

async function buttons(show) {
  const found = []
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node?.props) return
    if (node.type === commands.CommandButton) found.push(node)
    visit(node.props.actions)
    visit(node.props.children)
  }
  visit(await page({ searchParams: Promise.resolve({ show }) }))
  return found
}

test('Complete buttons identify their task and athlete without changing the command or visible text', async () => {
  const [reminders, ...actions] = await buttons('all')
  assert.match(renderToStaticMarkup(reminders), />Generate reminders<\/button>/)
  assert.doesNotMatch(renderToStaticMarkup(reminders), /aria-label=/)
  assert.deepEqual(actions.map(a => a.props.args), tasks.map(t => ({ taskId: t.id })))
  const names = actions.map(action => {
    assert.equal(action.props.operation, 'completeTask')
    const html = renderToStaticMarkup(action)
    assert.match(html, />Complete<\/button>/)
    return html.match(/<button[^>]*aria-label="([^"]+)"/)?.[1]
  })
  assert.deepEqual(names, ['Complete · Follow up · Alex · Pat', 'Complete · Follow up · Blair', 'Complete · Review schedule'])
})

test('Mine keeps its own completion target and name', async () => {
  const [, ...actions] = await buttons('mine')
  assert.equal(actions.length, 1)
  assert.deepEqual(actions[0].props.args, { taskId: 'a' })
  assert.match(renderToStaticMarkup(actions[0]), /aria-label="Complete · Follow up · Alex · Pat"/)
})
