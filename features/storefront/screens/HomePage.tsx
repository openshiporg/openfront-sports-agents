import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight, BadgeCheck, Handshake, Receipt } from 'lucide-react'
import { getRoster } from '../lib/data'
import { Shell, AthletePhoto, athleteLine, page, type Athlete } from './Shell'
import { StoreLogoMark } from '../components/StoreLogoMark'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getRoster()).name || 'Athletes' }
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const photoOf = (a: Athlete) => a.photo?.url || a.image || ''

/* eslint-disable @next/next/no-img-element */
export default async function HomePage() {
  const { athletes, name } = (await getRoster()) as { athletes: Athlete[]; name: string | null }
  const distinct = (pick: (a: Athlete) => string | undefined) => [...new Set(athletes.map(pick).filter(Boolean) as string[])]
  const sports = distinct((a) => a.sport)
  const leagues = distinct((a) => a.league)
  const teams = distinct((a) => a.team?.name)
  // Hero: up to three athletes with photos, most followed first, one per sport where possible.
  const followers = (a: Athlete) => Object.values(a.followerCounts || {}).reduce((n, v) => n + (Number(v) || 0), 0)
  const withPhoto = athletes.filter(photoOf).sort((x, y) => followers(y) - followers(x))
  const hero: Athlete[] = []
  for (const a of withPhoto) if (hero.length < 3 && !hero.some((h) => h.sport === a.sport)) hero.push(a)
  for (const a of withPhoto) if (hero.length < 3 && !hero.includes(a)) hero.push(a)
  const stats = [
    { value: athletes.length, label: athletes.length === 1 ? 'Athlete represented' : 'Athletes represented' },
    { value: sports.length, label: sports.length === 1 ? 'Sport' : 'Sports' },
    { value: leagues.length, label: leagues.length === 1 ? 'League' : 'Leagues' },
    { value: teams.length, label: teams.length === 1 ? 'Team' : 'Teams' },
  ].filter((s) => s.value > 0)
  const services = [
    { icon: BadgeCheck, title: 'Athlete representation', text: sports.length ? `Contracts and careers in ${list(sports.map((s) => s.toLowerCase()))}.` : 'Contracts and careers.' },
    { icon: Handshake, title: 'Brand partnerships', text: 'Open any athlete to send their agent an inquiry.' },
    { icon: Receipt, title: 'Client invoices', text: 'Clients pay commission invoices online.' },
  ]

  return (
    <Shell name={name} mark={<StoreLogoMark />}>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <img src="/storefront/arena.webp" alt="" width={1600} height={900} loading="eager" className="absolute inset-0 -z-20 size-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_20%,rgba(201,164,92,0.14),transparent_55%),linear-gradient(to_bottom,rgba(11,12,15,0.55),#0b0c0f)]" />
        <div className={`${page} grid items-end gap-10 pb-12 pt-12 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-6 lg:pb-0`}>
          <div className="rise pb-2 lg:pb-20">
            <p className="eyebrow">{name || 'Sports agency'}</p>
            <h1 className="display mt-6 text-[2.6rem] font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
              {athletes.length ? <>{athletes.length} {athletes.length === 1 ? 'athlete' : 'athletes'}.<br />{sports.length ? `${sports.length} ${sports.length === 1 ? 'sport' : 'sports'}.` : ''}<br /><span className="italic text-[#c9a45c]">One agency.</span></> : (name || 'Athletes')}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-zinc-300 md:text-lg">
              {sports.length ? `Representing athletes in ${list(sports.map((s) => s.toLowerCase()))}${leagues.length ? ` across the ${list(leagues)}` : ''}.` : 'Athlete representation.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {athletes.length > 0 && <a href="#athletes" className="btn-gold inline-flex">Meet the athletes <ArrowRight className="size-4" aria-hidden /></a>}
              <Link href="/invoice" className="btn-outline inline-flex">Pay an invoice</Link>
            </div>
          </div>
          {hero.length > 0 && (
            <div className="rise-late relative -mx-5 flex h-[22rem] items-end justify-center sm:h-[28rem] md:mx-0 lg:h-[34rem]" aria-hidden>
              {hero.map((a, n) => {
                const place = hero.length === 1 ? 'z-20 w-[62%]' : n === 0 ? 'z-20 w-[48%]' : n === 1 ? 'z-10 -mr-[9%] w-[38%] self-end mb-8 opacity-90' : 'z-10 -ml-[9%] w-[38%] self-end mb-8 opacity-90'
                return (
                  <div key={a.id} className={`${place} ${n === 1 ? 'order-first' : n === 2 ? 'order-last' : ''} relative h-full overflow-hidden rounded-t-[2rem]`}>
                    <img src={photoOf(a)} alt="" loading="eager" className="size-full object-cover object-top" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0f] via-[#0b0c0f]/10 to-transparent" />
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* What the agency does */}
      <section aria-label="Services" className="border-b border-white/10 bg-white/[0.02]">
        <ul className={`${page} grid divide-y divide-white/10 md:grid-cols-3 md:divide-x md:divide-y-0`}>
          {services.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 py-6 md:px-8 md:py-8 md:first:pl-0">
              <Icon className="mt-0.5 size-6 shrink-0 text-[#c9a45c]" strokeWidth={1.5} aria-hidden />
              <div><p className="font-semibold text-white">{title}</p><p className="mt-1 text-sm text-zinc-400">{text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      {/* Numbers, from the roster */}
      {stats.length > 0 && (
        <section aria-label="The roster in numbers" className="relative isolate overflow-hidden border-b border-white/10">
          <img src="/storefront/arena.webp" alt="" width={1600} height={900} loading="lazy" className="absolute inset-0 -z-20 size-full object-cover opacity-20" />
          <div className="absolute inset-0 -z-10 bg-[#0b0c0f]/70" />
          <dl className={`${page} grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4 md:py-12`}>
            {stats.map((s, n) => (
              <div key={s.label} className={`text-center ${n > 0 ? 'md:border-l md:border-white/15' : ''}`}>
                <dd className="display text-4xl font-bold text-[#c9a45c] md:text-5xl">{s.value}</dd>
                <dt className="mt-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-300">{s.label}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Roster */}
      <section id="athletes" aria-labelledby="roster-title" className={`${page} scroll-mt-20 py-14 md:py-20`}>
        <p className="eyebrow">Our athletes</p>
        <h2 id="roster-title" className="display mt-4 text-3xl font-extrabold uppercase leading-none tracking-tight text-white md:text-5xl">The roster</h2>
        {athletes.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
            {athletes.map((a, n) => (
              <li key={a.id}>
                <Link href={`/athletes/${a.id}`} className="group block">
                  <div className="relative">
                    <AthletePhoto athlete={a} sizes="(min-width:1024px) 240px, (min-width:640px) 33vw, 50vw" priority={n < 5} className="ring-1 ring-white/10 transition duration-300 group-hover:ring-[#c9a45c]/70 [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-[1.04]" />
                    {a.sport ? <span className="absolute left-3 top-3 rounded-full bg-[#0b0c0f]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e2c27f] backdrop-blur">{a.sport}</span> : null}
                  </div>
                  <p className="mt-4 font-semibold text-white transition-colors group-hover:text-[#e2c27f]">{a.fullName}</p>
                  <p className="mt-0.5 text-sm text-zinc-400">{athleteLine(a)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-8 text-zinc-400">No athletes are listed yet.</p>}
      </section>
    </Shell>
  )
}
