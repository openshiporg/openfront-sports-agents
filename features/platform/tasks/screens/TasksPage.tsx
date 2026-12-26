import Link from 'next/link'
import { PlatformPage, Section, Row, Cell, Empty, ErrorState } from '../../components/Section'
import { ScrollTabs } from '../../components/ScrollTabs'
import { StatusLabel } from '../../components/StatusLabel'
import { CommandButton } from '../../components/CommandButton'
import { AddTask } from '../components/AddTask'
import { platformQuery, day } from '../../lib/query'

const PATH = '/dashboard/platform/tasks'
const PAGE_SIZE = 200
// Due date alone can tie or be missing; id keeps every task on exactly one page.
const OPEN = 'where: { status: { in: [open, in_progress] } }'
const ARGS = `(${OPEN}, orderBy: [{ dueAt: asc }, { id: asc }], take: ${PAGE_SIZE}, skip: $skip)`
const FIELDS = '{ id title status priority dueAt autoKey athlete { fullName } assignee { id name } }'
// Your own tasks are read through your user record: filtering tasks by assignee is refused unless you can see every client.
const QUERY = `query Tasks($mine: Boolean!, $skip: Int!) {
  authenticatedItem { ... on User { id count: task_assigneeCount(${OPEN}) tasks: task_assignee${ARGS} @include(if: $mine) ${FIELDS} } }
  athletes(where: { status: { in: [prospect, recruiting, client] } }, orderBy: { fullName: asc }, take: 500) { id name: fullName }
  users(orderBy: { name: asc }, take: 200) { id name }
  count: tasksCount(${OPEN})
  tasks${ARGS} @skip(if: $mine) ${FIELDS}
}`

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  const params = await searchParams
  const show = params?.show === 'all' ? 'all' : 'mine'
  const asked = Number(params?.page)
  let page = Number.isSafeInteger(asked) && asked > 0 ? Math.min(asked, 1_000_000) : 1
  let data: any
  let tasks: any[] = []
  let total = 0
  const read = async () => {
    data = await platformQuery(QUERY, { mine: show === 'mine', skip: (page - 1) * PAGE_SIZE })
    const list = show === 'mine' ? data.authenticatedItem : data
    tasks = list?.tasks ?? []
    total = list?.count ?? 0
  }
  try {
    await read()
    // Completing the last task on the last page leaves that page empty; show the new last page.
    const last = Math.max(1, Math.ceil(total / PAGE_SIZE))
    if (page > last) { page = last; await read() }
  } catch (e: any) { return <PlatformPage title="Tasks"><ErrorState message={e.message} /></PlatformPage> }
  const meId = data.authenticatedItem?.id ?? ''
  const first = (page - 1) * PAGE_SIZE
  const href = (to: number) => {
    const query = new URLSearchParams()
    if (show === 'all') query.set('show', 'all')
    if (to > 1) query.set('page', String(to))
    return query.size ? `${PATH}?${query}` : PATH
  }
  return (
    <PlatformPage title="Tasks" actions={<CommandButton operation="generateAutoTasks" args={{}} label="Generate reminders" />}>
      <ScrollTabs items={[{ href: PATH, label: `Mine (${data.authenticatedItem?.count ?? 0})`, active: show === 'mine' }, { href: `${PATH}?show=all`, label: `Everyone's (${data.count})`, active: show === 'all' }]} />
      <Section title={show === 'mine' ? 'My open tasks' : 'Open tasks'} hint={total > PAGE_SIZE ? `${first + 1}–${first + tasks.length} of ${total}` : String(total)}>
        <Row><AddTask athletes={data.athletes} staff={data.users} meId={meId} /></Row>
        {tasks.length ? tasks.map((t: any) => (
          <Row key={t.id}>
            <Cell className="font-medium"><StatusLabel value={t.priority} className="mr-2" />{t.title}</Cell>
            <Cell muted>{[t.athlete?.fullName, t.assignee?.name].filter(Boolean).join(' · ')}</Cell>
            <Cell muted>{day(t.dueAt)}</Cell>
            <CommandButton
              operation="completeTask"
              args={{ taskId: t.id }}
              label="Complete"
              ariaLabel={['Complete', t.title, t.athlete?.fullName, t.assignee?.name, day(t.dueAt)].filter(Boolean).join(' · ')}
            />
          </Row>
        )) : <Empty>{show === 'mine' ? 'Nothing assigned to you' : 'No open tasks'}</Empty>}
      </Section>
      {total > PAGE_SIZE ? (
        <nav aria-label="Task pages" className="flex items-center justify-between gap-2 text-sm">
          {page > 1 ? <Link href={href(page - 1)} className="rounded-md border px-3 py-1.5">Previous</Link> : <span />}
          {first + tasks.length < total ? <Link href={href(page + 1)} className="rounded-md border px-3 py-1.5">Next</Link> : <span />}
        </nav>
      ) : null}
    </PlatformPage>
  )
}
