import { randomUUID } from 'node:crypto'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getAthlete } from '../lib/data'
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl'
import { Shell, AthletePhoto, athleteLine, page, type Athlete } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'
import { InquiryForm } from './InquiryForm'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getAthlete((await params).id)
  const a = data?.athlete as Athlete | undefined
  if (!a) return { title: 'Page not found' }
  const title = [a.fullName, data?.name].filter(Boolean).join(' · ')
  const description = [a.sport, athleteLine(a)].filter(Boolean).join(' · ') || undefined
  const base = await getBaseUrl()
  const images = a.photo?.url && base ? [`${base}/athletes/${a.id}/photo?w=1200&f=jpg`] : undefined
  return { title, description, openGraph: { title, description, type: 'profile', images }, twitter: { card: images ? 'summary_large_image' : 'summary' } }
}

const networks: Record<string, [string, string]> = { instagram: ['Instagram', 'https://instagram.com/'], tiktok: ['TikTok', 'https://tiktok.com/@'], x: ['X', 'https://x.com/'], twitter: ['X', 'https://x.com/'], youtube: ['YouTube', 'https://youtube.com/@'] }
const count = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export default async function AthletePage({ params }: Props) {
  const { id } = await params
  const data = await getAthlete(id)
  if (!data?.athlete) notFound()
  const a = data.athlete as Athlete
  const social = Object.entries(a.socialHandles || {}).filter(([k, v]) => networks[k] && typeof v === 'string' && v.trim())
  return (
    <Shell name={data.name} mark={<StoreLogoMark />}>
      <div className={`${page} grid gap-8 py-10 md:grid-cols-[2fr_3fr] md:gap-14 md:py-16`}>
        <div className="rise md:sticky md:top-24 md:self-start">
        <AthletePhoto athlete={a} sizes="(min-width:768px) 40vw, 100vw" priority className="ring-1 ring-white/10" />
        </div>
        <div className="rise-late">
          {a.sport ? <p className="eyebrow">{a.sport}</p> : null}
          <h1 className="display mt-4 text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-white md:text-6xl">{a.fullName}</h1>
          <p className="mt-3 text-lg text-zinc-300">{athleteLine(a)}</p>
          {social.length ? (
            <ul className="mt-6 flex flex-wrap gap-2 text-sm">
              {social.map(([k, v]) => {
                const handle = String(v).trim().replace(/^@/, '')
                const followers = Number(a.followerCounts?.[k])
                return (
                  <li key={k} className="rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5">
                    {networks[k][0]}: <a className="link" href={networks[k][1] + encodeURIComponent(handle)} rel="noreferrer">@{handle}</a>
                    {followers > 0 ? <span className="text-zinc-400"> · <span className="font-semibold text-[#e2c27f]">{count(followers)}</span> followers</span> : null}
                  </li>
                )
              })}
            </ul>
          ) : null}
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-7">
          <h2 className="display text-xl font-bold uppercase tracking-tight text-white md:text-2xl">Send a partnership inquiry</h2>
          <p className="mb-6 mt-2 max-w-md text-sm text-zinc-400">It goes to {a.fullName}&apos;s agent{data.name ? ` at ${data.name}` : ''}, who replies by email.</p>
          <InquiryForm athleteId={a.id} athleteName={a.fullName} formKey={randomUUID()} />
          </div>
        </div>
      </div>
    </Shell>
  )
}
