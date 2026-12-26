import { PlatformPage, Section, Row, Cell, Empty, ErrorState } from '../../components/Section'
import { ScrollTabs } from '../../components/ScrollTabs'
import { StatusLabel } from '../../components/StatusLabel'
import { CommandButton } from '../../components/CommandButton'
import { AddTask } from '../components/AddTask'
import { platformQuery, day } from '../../lib/query'

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const show = (await searchParams)?.show === 'all' ? 'all' : 'mine'
  let data: any
  try {
    data = await platformQuery(`{ authenticatedItem { ... on User { id } } athletes(where: { status: { in: [prospect, recruiting, client] } }, orderBy: { fullName: asc }, take: 500) { id name: fullName } users(orderBy: { name: asc }, take: 200) { id name } tasks(where: { status: { in: [open, in_progress] } }, orderBy: { dueAt: asc }, take: 200) { id title status priority dueAt autoKey athlete { fullName } assignee { id name } } }`)
  } catch (e: any) { return <PlatformPage title="Tasks"><ErrorState message={e.message} /></PlatformPage> }
  const meId = data.authenticatedItem?.id ?? ''
  const mine = data.tasks.filter((t: any) => t.assignee?.id === meId)
  const tasks = show === 'mine' ? mine : data.tasks
  return (
    <PlatformPage title="Tasks" actions={<CommandButton operation="generateAutoTasks" args={{}} label="Generate reminders" />}>
      <ScrollTabs items={[{ href: '/dashboard/platform/tasks', label: `Mine (${mine.length})`, active: show === 'mine' }, { href: '/dashboard/platform/tasks?show=all', label: `Everyone's (${data.tasks.length})`, active: show === 'all' }]} />
      <Section title={show === 'mine' ? 'My open tasks' : 'Open tasks'} hint={String(tasks.length)}>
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
    </PlatformPage>
  )
}
