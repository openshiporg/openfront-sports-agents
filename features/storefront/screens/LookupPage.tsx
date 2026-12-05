'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { lookupInvoiceAction } from '../lib/data'
import { Shell, page } from './Shell'

const label = 'mb-1.5 block text-sm font-medium text-zinc-200'

export default function LookupPage({ mark, name }: { mark?: React.ReactNode; name?: string | null }) {
  const [state, action, pending] = useActionState(lookupInvoiceAction, { error: null as string | null, values: null as Record<string, string> | null })
  return (
    <Shell mark={mark} name={name}>
      <div className={`${page} py-12 md:py-20`}>
      <div className="rise mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-10">
      <p className="eyebrow">Clients</p>
      <h1 className="display text-3xl font-extrabold uppercase leading-none tracking-tight text-white md:text-5xl mt-4">Pay an invoice</h1>
      <p className="mb-8 mt-3 max-w-md text-zinc-400">Enter the invoice number and the email address the invoice was sent to.</p>
      <form action={action} className="space-y-4">
        <div><label htmlFor="lk-number" className={label}>Invoice number</label><Input id="lk-number" name="number" defaultValue={state?.values?.number} placeholder="INV-" autoCapitalize="characters" required /></div>
        <div><label htmlFor="lk-email" className={label}>Email</label><Input id="lk-email" name="email" defaultValue={state?.values?.email} type="email" autoComplete="email" required /></div>
        {state?.error ? <p role="alert" className="text-sm text-red-400">{state.error}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? 'Looking…' : 'Find invoice'}</Button>
      </form>
      </div>
      </div>
    </Shell>
  )
}
