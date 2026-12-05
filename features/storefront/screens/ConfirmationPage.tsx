import { notFound } from 'next/navigation'
import { getInvoice } from '../lib/data'
import { Shell, page } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'
import { usd, day } from './InvoicePage'

const row = 'flex justify-between gap-4 py-3.5 text-zinc-300'

export const metadata = { title: 'Payment' }

export default async function ConfirmationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ proof?: string }> }) {
  const { id } = await params
  const { proof = '' } = await searchParams
  const data = await getInvoice(id, proof)
  if (!data) notFound()
  const i = data.invoice
  return (
    <Shell name={data.name} mark={<StoreLogoMark />}>
      <div className={`${page} py-12 md:py-20`}>
      <div className="rise mx-auto max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-10">
        <p className="eyebrow">Payment</p>
        <h1 className="display text-3xl font-extrabold uppercase leading-none tracking-tight text-white md:text-5xl mt-4">{i.balanceCents === 0 ? 'Payment received' : i.payments.length && i.payments.every((p: any) => (p.refundedAmount || 0) >= p.amount) ? 'Payment refunded' : i.payments.length ? 'Payment recorded' : 'No payment recorded'}</h1>
        <p className="mt-3 text-zinc-400">Invoice <span className="font-semibold text-[#e2c27f]" data-testid="confirmation-code">{i.number}</span> · commission for {i.athleteName}</p>
        <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {i.payments.map((p: any) => (
            <li key={p.id} className={row}>
              <span>{[p.cardBrand && p.cardBrand[0].toUpperCase() + p.cardBrand.slice(1), p.cardLast4 && `ending ${p.cardLast4}`].filter(Boolean).join(' ') || 'Card payment'}{p.processedAt ? <span className="block text-sm text-zinc-500">{day(p.processedAt)}</span> : null}{p.refundedAmount ? <span className="block text-sm text-zinc-500">Refunded {usd(p.refundedAmount, i.currencyCode)}</span> : null}</span>
              <span>{usd(p.amount, i.currencyCode)}</span>
            </li>
          ))}
          <li className={row}><span>Invoice total</span><span>{usd(i.totalCents, i.currencyCode)}</span></li>
          <li className={row}><span>Paid so far</span><span>{usd(i.paidCents, i.currencyCode)}</span></li>
          <li className={`${row} text-lg font-semibold text-white`}><span>Balance due</span><span>{usd(i.balanceCents, i.currencyCode)}</span></li>
        </ul>
        {i.balanceCents > 0 ? <p className="mt-6"><a className="link" href={`/invoice/${i.id}?proof=${encodeURIComponent(proof)}`}>Back to the invoice</a></p> : null}
      </div>
      </div>
    </Shell>
  )
}
