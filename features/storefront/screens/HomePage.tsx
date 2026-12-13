import type { Metadata } from 'next'
import { Spotlight } from '../components/Spotlight'
import { getRoster } from '../lib/data'
import { Shell, page, type Athlete } from './Shell'
import { Roster } from '../components/Roster'
import { StoreLogoMark } from '../components/StoreLogoMark'

export async function generateMetadata(): Promise<Metadata> {
  const { athletes, name } = (await getRoster()) as { athletes: Athlete[]; name: string | null }
  const sports = [...new Set(athletes.map((a) => a.sport).filter(Boolean) as string[])]
  const title = name || 'Athletes'
  const description = athletes.length && sports.length ? `${name || 'Sports agency'} represents ${athletes.length} ${athletes.length === 1 ? 'athlete' : 'athletes'} in ${list(sports.map((s) => s.toLowerCase()))}.` : 'Athlete representation.'
  return { title, description, openGraph: { title, description, type: 'website' } }
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export default async function HomePage() {
  const { athletes, name } = (await getRoster()) as { athletes: Athlete[]; name: string | null }
  // Give each represented sport a turn before repeating one.
  const photos = athletes.filter(a => a.photo?.url || a.image)
  const leads = photos.filter((a, i) => photos.findIndex(b => b.sport === a.sport) === i)
  const featured = [...leads, ...photos.filter(a => !leads.includes(a))]
  return (
    <Shell name={name} mark={<StoreLogoMark />}>
      {featured.length > 0 && <Spotlight athletes={featured} />}
      <section id="athletes" aria-label="Athletes" className="directory">
        <div className={page}>
          {athletes.length ? <Roster athletes={athletes} /> : <h1 className="display text-5xl">{name || 'Athlete representation'}</h1>}
        </div>
      </section>
    </Shell>
  )
}
