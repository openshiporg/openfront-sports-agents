'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCommand } from '../../components/useCommand'

type Share = { userId: string; percent: string }
const toBps = (v: string) => (/^\d{1,3}(\.\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v) * 100) : null)

/** Sets who shares one client's commission. Shares must add up to 100%; with nobody listed the agency keeps it all. */
export function SetSplits({ athleteId, staff, current }: { athleteId: string; staff: { id: string; name: string }[]; current: { userId: string; shareBps: number }[] }) {
  const start = (): Share[] => (current.length ? current.map(s => ({ userId: s.userId, percent: String(s.shareBps / 100) })) : [{ userId: '', percent: '100' }])
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<Share[]>(start)
  const [local, setLocal] = useState('')
  const { run, pending, error } = useCommand('setAgentSplits', () => setOpen(false))
  if (!open) return <Button variant="outline" size="sm" onClick={() => { setRows(start()); setOpen(true) }}>{current.length ? 'Change split' : 'Set split'}</Button>
  const set = (i: number, patch: Partial<Share>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const total = rows.reduce((n, r) => n + (toBps(r.percent) ?? 0), 0)
  return <form className="flex w-full flex-col gap-2 rounded-md border p-3 text-sm" onSubmit={e => {
    e.preventDefault()
    const splits = rows.map(r => ({ userId: r.userId, shareBps: toBps(r.percent) }))
    if (splits.some(s => !s.userId || !s.shareBps)) { setLocal('Choose a person and a share like 70 or 12.5 on every line'); return }
    if (splits.length && total !== 10000) { setLocal('Shares must add up to 100%'); return }
    setLocal(''); run({ athleteId, splits })
  }}>
    {rows.map((r, i) => (
      <div key={i} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">Person<select className="mt-1 block w-full rounded-md border bg-background px-2 py-1.5" value={r.userId} onChange={e => set(i, { userId: e.target.value })}><option value="">Choose</option>{staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="w-24">Share %<Input inputMode="decimal" value={r.percent} onChange={e => set(i, { percent: e.target.value })} /></label>
        <Button type="button" variant="ghost" size="sm" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</Button>
      </div>
    ))}
    <span className="text-xs text-muted-foreground">{rows.length ? `Total ${(total / 100).toFixed(2)}%. Applies to commission received from now on.` : 'Nobody listed: the agency keeps all of this client\'s commission from now on.'}</span>
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setRows([...rows, { userId: '', percent: '' }])}>Add person</Button><Button type="submit" size="sm" disabled={pending}>{pending ? 'Working' : 'Save split'}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button></div>
    {(local || error) && <p role="alert" className="text-destructive">{local || error}</p>}
  </form>
}
