// Every open task is reachable, in a stable order, with true counts, however many there are.
// The real page runs its real query against this repo's schema.graphql. Tasks are in memory. No database or network.
// Run: node --test tests/task-paging.test.cjs
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { buildSchema, graphql } = require('graphql')

const root = path.join(__dirname, '..')
const schema = buildSchema(readFileSync(path.join(root, 'schema.graphql'), 'utf8'))
const PATH = '/dashboard/platform/tasks'

function screen(tasks, reads = []) {
  // As the server does: filter by status, sort by each key in turn with missing dates last, then page.
  const select = list => ({ where, orderBy = [], take, skip = 0 }) => {
    assert.deepEqual(Object.keys(where), ['status'], 'agents may not filter tasks through a relation')
    const rows = list.filter(t => where.status.in.includes(t.status))
    // A database promises no order between ties, and may return them differently for each page.
    if (skip) rows.reverse()
    const value = (t, key) => t[key] ?? '\uffff'
    rows.sort((a, b) => {
      for (const order of orderBy) for (const key of Object.keys(order)) {
        if (value(a, key) !== value(b, key)) return value(a, key) < value(b, key) ? -1 : 1
      }
      return 0
    })
    return rows.slice(skip, take === undefined ? undefined : skip + take)
  }
  const el = (type, extra) => props => React.createElement(type, extra?.(props), props.children)
  const ports = {
    'react/jsx-runtime': require('react/jsx-runtime'),
    'next/link': { __esModule: true, default: el('a', p => ({ href: p.href })) },
    '../../components/Section': {
      PlatformPage: el('main'), Row: el('div'), Cell: el('span'), Empty: el('em'),
      Section: p => React.createElement('section', null, React.createElement('h2', null, `${p.title}: ${p.hint}`), p.children),
      ErrorState: p => React.createElement('strong', null, p.message),
    },
    '../../components/ScrollTabs': { ScrollTabs: p => p.items.map(i => React.createElement('a', { key: i.href, href: i.href }, i.label)) },
    '../../components/StatusLabel': { StatusLabel: () => null },
    '../../components/CommandButton': { CommandButton: p => p.args.taskId ? React.createElement('button', { value: p.args.taskId }) : null },
    '../components/AddTask': { AddTask: () => null },
    '../../lib/query': {
      day: value => value ?? '',
      platformQuery: async (source, variableValues) => {
        reads.push(variableValues)
        const own = tasks.filter(t => t.assignee?.id === 'me')
        const result = await graphql({
          schema, source, variableValues,
          rootValue: {
            authenticatedItem: { __typename: 'User', id: 'me', task_assignee: select(own), task_assigneeCount: a => select(own)(a).length },
            tasks: select(tasks), tasksCount: a => select(tasks)(a).length, athletes: [], users: [],
          },
        })
        if (result.errors) throw new Error(result.errors[0].message)
        return result.data
      },
    },
  }
  const file = path.join(root, 'features/platform/tasks/screens/TasksPage.tsx')
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const out = {}
  Function('exports', 'require', outputText)(out, id => {
    assert.ok(Object.hasOwn(ports, id), id)
    return ports[id]
  })
  return async href => {
    const searchParams = Object.fromEntries(new URL(href, 'https://agency.invalid').searchParams)
    const html = renderToStaticMarkup(await out.default({ searchParams: Promise.resolve(searchParams) })).replaceAll('&amp;', '&').replaceAll('&#x27;', "'")
    const links = [...html.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)]
    return {
      html,
      ids: [...html.matchAll(/<button value="([^"]*)"/g)].map(m => m[1]),
      heading: html.match(/<h2>([^<]*)/)?.[1],
      tabs: links.filter(l => l[2].includes('(')).map(l => l[2]),
      next: links.find(l => l[2] === 'Next')?.[1],
      previous: links.find(l => l[2] === 'Previous')?.[1],
    }
  }
}

const pad = n => String(n).padStart(4, '0')
/** `count` tasks, stored newest id first, many sharing a due date and some with none. */
const make = (count, assignee = 'other', from = 0) => Array.from({ length: count }, (_, i) => ({
  id: `t${pad(from + i)}`, title: 'Call', status: i % 2 ? 'open' : 'in_progress', priority: 'normal',
  dueAt: i % 50 === 49 ? null : `2026-01-0${1 + Math.floor(i / 100)}T12:00:00.000Z`, assignee: { id: assignee, name: assignee },
})).reverse()

async function walk(open, href) {
  const pages = []
  for (; href; href = pages.at(-1).next) { pages.push(await open(href)); assert.ok(pages.length < 20) }
  return pages
}

test('paging through Everyone reaches each open task exactly once and counts all of them', async () => {
  const closed = { ...make(1)[0], id: 'closed', status: 'completed' }
  const pages = await walk(screen([...make(450), closed]), `${PATH}?show=all`)
  assert.deepEqual(pages.map(p => p.ids.length), [200, 200, 50])
  const ids = pages.flatMap(p => p.ids)
  assert.equal(new Set(ids).size, 450)
  assert.ok(!ids.includes('closed'))
  assert.deepEqual(pages.map(p => p.heading), ['Open tasks: 1–200 of 450', 'Open tasks: 201–400 of 450', 'Open tasks: 401–450 of 450'])
  assert.deepEqual(pages[0].tabs, ['Mine (0)', "Everyone's (450)"])
  assert.equal(pages[2].previous, `${PATH}?show=all&page=2`)
  assert.equal(pages[1].previous, `${PATH}?show=all`)
})

test('my task is listed even when 200 earlier ones belong to other people', async () => {
  const mine = { ...make(1, 'me', 900)[0], dueAt: '2026-03-01T12:00:00.000Z' }
  const page = await screen([...make(250), mine])(PATH)
  assert.deepEqual(page.ids, [mine.id])
  assert.equal(page.heading, 'My open tasks: 1')
  assert.deepEqual(page.tabs, ['Mine (1)', "Everyone's (251)"])
  assert.equal(page.next, undefined)
})

test('Mine pages over my own tasks only', async () => {
  const pages = await walk(screen([...make(230, 'me'), ...make(100, 'other', 500)]), PATH)
  assert.deepEqual(pages.map(p => p.ids.length), [200, 30])
  assert.ok(pages.flatMap(p => p.ids).every(id => id < 't0500'))
  assert.equal(pages[0].next, `${PATH}?page=2`)
})

test('completing the only task on the last page falls back to the page before it', async () => {
  const tasks = make(201)
  const open = screen(tasks)
  const last = await open(`${PATH}?show=all&page=2`)
  assert.equal(last.ids.length, 1)
  tasks.find(t => t.id === last.ids[0]).status = 'completed'
  const after = await open(`${PATH}?show=all&page=2`)
  assert.equal(after.ids.length, 200)
  assert.equal(after.heading, 'Open tasks: 200')
  assert.equal(after.previous, undefined)
})

test('up to 200 tasks stay on one page with one read; odd page numbers are safe', async () => {
  const reads = []
  const open = screen(make(200), reads)
  for (const page of ['', '&page=0', '&page=-3', '&page=x', '&page=1.5']) {
    const view = await open(`${PATH}?show=all${page}`)
    assert.equal(view.ids.length, 200)
    assert.equal(view.heading, 'Open tasks: 200')
    assert.deepEqual([view.next, view.previous], [undefined, undefined])
  }
  assert.equal(reads.length, 5)
  assert.equal((await open(`${PATH}?show=all&page=99999999`)).ids.length, 200)
  assert.match((await screen([])(PATH)).html, /Nothing assigned to you/)
})
