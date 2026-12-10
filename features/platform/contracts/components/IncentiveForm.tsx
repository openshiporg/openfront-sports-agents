'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCommand, toCents, fromCents } from '../../components/useCommand'

/** Add or edit an incentive while the contract is still a draft. */
export function IncentiveForm({ contractId, incentive, label }: { contractId: string; incentive?: any; label: string }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ description: incentive?.description ?? '', amount: fromCents(incentive?.amountCents), likely: Boolean(incentive?.likelyToBeEarned) })
  const [local, setLocal] = useState('')
  const { run, pending, error } = useCommand('saveIncentive', () => setOpen(false))
  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{label}</Button>
  return <form className="flex w-full flex-col gap-3" onSubmit={e => {
    e.preventDefault(); const amountCents = toCents(f.amount)
    if (!f.description.trim()) { setLocal('Say what earns the incentive'); return }
    if (amountCents === null || amountCents < 1) { setLocal('Enter the amount like 50000.00'); return }
    setLocal(''); run({ contractId, incentiveId: incentive?.id, description: f.description.trim(), amountCents, likelyToBeEarned: f.likely })
  }}>
    <label className="text-sm">What earns it<Input value={f.description} maxLength={300} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Named to the All-Star team" /></label>
    <label className="text-sm">Amount<Input inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.likely} onChange={e => setF({ ...f, likely: e.target.checked })} />Likely to be earned</label>
    <div className="flex gap-2"><Button type="submit" size="sm" disabled={pending}>{pending ? 'Working' : 'Save incentive'}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button></div>
    {(local || error) && <p role="alert" className="text-sm text-destructive">{local || error}</p>}
  </form>
}
