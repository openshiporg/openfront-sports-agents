import { ArrowLeft, ArrowDown } from 'lucide-react'
import { randomUUID } from 'node:crypto'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getAthlete } from '../lib/data'
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl'
import { Shell, AthletePhoto, athleteLine, page, type Athlete } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'
import { DirectoryBack } from '../components/Roster'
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
  return {
    title,
    description,
    openGraph: { title, description, type: 'profile', images },
    twitter: { card: images ? 'summary_large_image' : 'summary' },
  }
}

const networks: Record<string, [string, string]> = {
  instagram: ['Instagram', 'https://instagram.com/'],
  tiktok: ['TikTok', 'https://tiktok.com/@'],
  x: ['X', 'https://x.com/'],
  twitter: ['X', 'https://x.com/'],
  youtube: ['YouTube', 'https://youtube.com/@'],
}
const count = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export default async function AthletePage({ params }: Props) {
  const { id } = await params
  const data = await getAthlete(id)
  if (!data?.athlete) notFound()
  const a = data.athlete as Athlete
  const social = Object.entries(a.socialHandles || {}).filter(([k, v]) => networks[k] && typeof v === 'string' && v.trim())
  return (
    <Shell name={data.name} mark={<StoreLogoMark />}>
      <div className={page}>
        <DirectoryBack player={a.id}>
          <ArrowLeft size={18} /> All athletes
        </DirectoryBack>
        <article className="bio">
          <AthletePhoto athlete={a} sizes="(min-width:760px) 45vw,100vw" priority />
          <div>
            <p className="kicker">{a.sport}</p>
            <h1>{a.fullName}</h1>
            <dl>
              {[
                ['Team', a.team?.name],
                ['League', a.league],
                ['Position', a.position],
              ].map(([label, value]) =>
                value ? (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ) : null,
              )}
              {social.map(([k, v]) => {
                const handle = v.trim().replace(/^@/, '')
                const followers = Number(a.followerCounts?.[k])
                return (
                  <div key={k}>
                    <dt>{networks[k][0]}</dt>
                    <dd>
                      <a className="link" href={networks[k][1] + encodeURIComponent(handle)} rel="noreferrer">
                        @{handle}
                      </a>
                      {followers > 0 && <small>{count(followers)} followers</small>}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <a href="#inquiry" className="cta">
              Discuss a partnership <ArrowDown size={18} />
            </a>
          </div>
        </article>
      </div>
      <section id="inquiry" className="inquiry">
        <div className="wrap split">
          <div>
            <p className="kicker">{a.fullName}</p>
            <h2 className="title">
              Partnership <em>inquiry</em>
            </h2>
            <p>
              Tell {a.fullName}&apos;s agent{data.name ? ' at ' + data.name : ''} about your proposal. They’ll reply by
              email.
            </p>
          </div>
          <InquiryForm athleteId={a.id} athleteName={a.fullName} formKey={randomUUID()} />
        </div>
      </section>
    </Shell>
  )
}
