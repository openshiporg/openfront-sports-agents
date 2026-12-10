'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCommand } from '../../components/useCommand'

const field = 'mt-1 block w-full rounded-md border bg-background px-3 py-2 text-sm'

/** Adds a to-do for one athlete, assigned to yourself or a colleague. */
export function AddTask({ athletes, staff, meId }: { athletes: { id: string; name: string }[]; staff: { id: string; name: string }[]; meId: string }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ title: '', athleteId: '', dueAt: '', priority: 'normal', assigneeId: meId })
  const { run, pending, error } = useCommand('addTask', () => { setOpen(false); setF({ title: '', athleteId: '', dueAt: '', priority: 'normal', assigneeId: meId }) })
  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Add task</Button>
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  return <form className="flex w-full flex-col gap-3 rounded-md border p-3" onSubmit={e => { e.preventDefault(); run({ athleteId: f.athleteId, title: f.title.trim(), dueAt: f.dueAt + 'T12:00:00.000Z', priority: f.priority, assigneeId: f.assigneeId }) }}>
    <label className="text-sm">What needs doing<Input required maxLength={200} value={f.title} onChange={set('title')} placeholder="Call back about the camp appearance" /></label>
    <label className="text-sm">Athlete<select required className={field} value={f.athleteId} onChange={set('athleteId')}><option value="">Choose</option>{athletes.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
    <label className="text-sm">Due<Input required type="date" value={f.dueAt} onChange={set('dueAt')} /></label>
    <label className="text-sm">Priority<select className={field} value={f.priority} onChange={set('priority')}><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
    <label className="text-sm">Assigned to<select className={field} value={f.assigneeId} onChange={set('assigneeId')}>{staff.map(s => <option key={s.id} value={s.id}>{s.name}{s.id === meId ? ' (me)' : ''}</option>)}</select></label>
    <div className="flex gap-2"><Button type="submit" size="sm" disabled={pending || f.title.trim().length < 3 || !f.athleteId || !f.dueAt}>{pending ? 'Working' : 'Save task'}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>
}
