import { notFound } from 'next/navigation'
import { getInvoice } from '../lib/data'
import { Shell, page } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'
import { InvoicePayment } from './InvoicePayment'

export const usd = (c: number, cur = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(c / 100)
export const day = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : ''
const row = 'entry'

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ proof?: string }>
}) {
  const data = await getInvoice((await params).id, (await searchParams).proof ?? '')
  return { title: data ? `Invoice ${data.invoice.number}` : 'Page not found' }
}

export default async function InvoicePage({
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
  const payable = i.balanceCents > 0 && ['sent', 'partially_paid'].includes(i.status)
  return (
    <Shell name={data.name} mark={<StoreLogoMark />}>
      <div className={page}>
        <a href="/invoice" className="back">
          ← Find another invoice
        </a>
        <div className="statement">
          <div>
            <p className="kicker">Commission invoice</p>
            <h1 className="title">{i.number}</h1>
            <p className="mt-3 text-slate-600">
              Commission for {i.athleteName}
              {payable && i.dueAt ? ` · due ${day(i.dueAt)}` : ''}
            </p>
            <ul className="ledger">
              {i.lines.map((l: any, n: number) => (
                <li key={n} className={row}>
                  <span>
                    {l.description}
                    {l.grossCents && l.commissionBps ? (
                      <span className="block text-sm text-slate-600">
                        {l.commissionBps / 100}% of {usd(l.grossCents, i.currencyCode)}
                      </span>
                    ) : null}
                  </span>
                  <span>{usd(l.commissionCents, i.currencyCode)}</span>
                </li>
              ))}
              <li className={row}>
                <span>Total</span>
                <span>{usd(i.totalCents, i.currencyCode)}</span>
              </li>
              {i.paidCents > 0 ? (
                <li className={row}>
                  <span>Already paid</span>
                  <span>{usd(i.paidCents, i.currencyCode)}</span>
                </li>
              ) : null}
              <li className={`${row} text-lg font-semibold `}>
                <span>Balance due</span>
                <span>{usd(i.balanceCents, i.currencyCode)}</span>
              </li>
            </ul>
          </div>
          <section className="payment">
            {!payable ? (
              <div>
                <p className="font-semibold">Paid in full.</p>
                <a className="link inline-flex min-h-11 items-center" href={`/invoice/${i.id}/confirmation?proof=${encodeURIComponent(proof)}`}>
                  View payment details
                </a>
              </div>
            ) : i.cardPayable ? (
              <InvoicePayment invoiceId={i.id} proof={proof} balanceLabel={usd(i.balanceCents, i.currencyCode)} />
            ) : (
              <div className="mt-8 space-y-2">
                <h2 className="text-xl font-bold ">Pay by bank transfer</h2>
                <p className="text-slate-600">
                  Card payments are accepted up to {usd(i.cardLimitCents, i.currencyCode)}. Please pay this balance by bank
                  transfer: ask your agent at {data.name || 'the agency'} for the transfer details, and quote invoice{' '}
                  {i.number} as the reference.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </Shell>
  )
}
