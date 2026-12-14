import { notFound } from 'next/navigation'
import { getInvoice } from '../lib/data'
import { Shell, page } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'
import { usd, day } from './InvoicePage'

const row = 'entry'

export const metadata = { title: 'Payment' }

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ proof?: string }>
}) {
  const { id } = await params
  const { proof = '' } = await searchParams
  const data = await getInvoice(id, proof)
  if (!data) notFound()
  const i = data.invoice
  return (
    <Shell name={data.name} mark={<StoreLogoMark />}>
      <div className={page}>
        <a href="/invoice" className="back">
          ← Find another invoice
        </a>
        <div className="statement">
          <div>
            <p className="kicker">Payment</p>
            <h1 className="title">
              {i.balanceCents === 0
                ? 'Payment received'
                : i.payments.length && i.payments.every((p: any) => (p.refundedAmount || 0) >= p.amount)
                  ? 'Payment refunded'
                  : i.payments.length
                    ? 'Payment recorded'
                    : 'No payment recorded'}
            </h1>
            <p className="mt-3 text-slate-600">
              Invoice{' '}
              <span className="font-semibold " data-testid="confirmation-code">
                {i.number}
              </span>{' '}
              · commission for {i.athleteName}
            </p>
          </div>
          <div>
            <ul className="ledger">
              {i.payments.map((p: any) => (
                <li key={p.id} className={row}>
                  <span>
                    {[
                      p.cardBrand && p.cardBrand[0].toUpperCase() + p.cardBrand.slice(1),
                      p.cardLast4 && `ending ${p.cardLast4}`,
                    ]
                      .filter(Boolean)
                      .join(' ') || 'Card payment'}
                    {p.processedAt ? <span className="block text-sm text-slate-600">{day(p.processedAt)}</span> : null}
                    {p.refundedAmount ? (
                      <span className="block text-sm text-slate-600">Refunded {usd(p.refundedAmount, i.currencyCode)}</span>
                    ) : null}
                  </span>
                  <span>{usd(p.amount, i.currencyCode)}</span>
                </li>
              ))}
              <li className={row}>
                <span>Invoice total</span>
                <span>{usd(i.totalCents, i.currencyCode)}</span>
              </li>
              <li className={row}>
                <span>Paid so far</span>
                <span>{usd(i.paidCents, i.currencyCode)}</span>
              </li>
              <li className={`${row} text-lg font-semibold `}>
                <span>Balance due</span>
                <span>{usd(i.balanceCents, i.currencyCode)}</span>
              </li>
            </ul>
            {i.balanceCents > 0 ? (
              <p className="mt-6">
                <a className="link" href={`/invoice/${i.id}?proof=${encodeURIComponent(proof)}`}>
                  Back to the invoice
                </a>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </Shell>
  )
}
