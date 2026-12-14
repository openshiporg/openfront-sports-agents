'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { lookupInvoiceAction } from '../lib/data'
import { Shell } from './Shell'

const label = 'mb-1.5 block text-sm font-medium '

export default function LookupPage({ mark, name }: { mark?: React.ReactNode; name?: string | null }) {
  const [state, action, pending] = useActionState(lookupInvoiceAction, {
    error: null as string | null,
    values: null as Record<string, string> | null,
  })
  return (
    <Shell mark={mark} name={name}>
      <div className="wrap access">
        <div className="arena" aria-hidden="true" />
        <div>
          <p className="kicker">Client billing</p>
          <h1 className="title">
            Pay an <em>invoice</em>
          </h1>
          <p>Enter your invoice number and the email address where you received it.</p>
          <form action={action} className="lookup-form" aria-busy={pending}>
            <div>
              <label htmlFor="lk-number" className={label}>
                Invoice number
              </label>
              <Input
                id="lk-number"
                name="number"
                defaultValue={state?.values?.number}
                placeholder="INV-"
                autoCapitalize="characters"
                spellCheck={false}
                autoCorrect="off"
                enterKeyHint="next"
                required
              />
            </div>
            <div>
              <label htmlFor="lk-email" className={label}>
                Email
              </label>
              <Input
                id="lk-email"
                name="email"
                defaultValue={state?.values?.email}
                type="email"
                autoComplete="email"
                enterKeyHint="go"
                required
              />
            </div>
            {state?.error ? (
              <p role="alert" className="text-sm text-red-700">
                {state.error}
              </p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? 'Looking…' : 'Find invoice'}
            </Button>
          </form>
        </div>
      </div>
    </Shell>
  )
}
