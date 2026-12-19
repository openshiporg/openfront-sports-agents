import type { Metadata } from 'next'
import { Spotlight } from '../components/Spotlight'
import { getRoster } from '../lib/data'
import Link from 'next/link'
import { ArrowRight, Handshake, Users, Receipt, MessagesSquare } from 'lucide-react'
import { Shell, AthletePhoto, type Athlete } from './Shell'
import { Roster } from '../components/Roster'
import { StoreLogoMark } from '../components/StoreLogoMark'

export async function generateMetadata(): Promise<Metadata> {
  const { athletes, name } = (await getRoster()) as { athletes: Athlete[]; name: string | null }
  const sports = [...new Set(athletes.map((a) => a.sport).filter(Boolean) as string[])]
  const title = name || 'Athletes'
  const description =
    athletes.length && sports.length
      ? `${name || 'Sports agency'} represents ${athletes.length} ${athletes.length === 1 ? 'athlete' : 'athletes'} in ${list(sports.map((s) => s.toLowerCase()))}.`
      : 'Athlete representation.'
  return { title, description, openGraph: { title, description, type: 'website' } }
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export default async function HomePage() {
  const { athletes, name } = (await getRoster()) as { athletes: Athlete[]; name: string | null }
  // Give each represented sport a turn before repeating one.
  const photos = athletes.filter((a) => a.photo?.url || a.image)
  const leads = photos.filter((a, i) => photos.findIndex((b) => b.sport === a.sport) === i)
  const featured = [...leads, ...photos.filter((a) => !leads.includes(a))]
  const unique = (values: (string | undefined)[]) => [...new Set(values.filter(Boolean) as string[])]
  const sports = unique(athletes.map((a) => a.sport))
  const leagues = unique(athletes.map((a) => a.league))
  const teams = unique(athletes.map((a) => a.team?.name))
  const metrics = [
    { label: 'Athletes', count: athletes.length },
    { label: 'Teams', count: teams.length },
    { label: 'Sports', count: sports.length },
    { label: 'Leagues', count: leagues.length },
  ].filter((m) => m.count)
  const hero = photos.filter((a) => a.sport?.toLowerCase() === 'basketball').at(-1) || featured[0]
  // Keep the hero first in Spotlight and centered in the three-card strip.
  const slides: Athlete[] = []
  if (hero) slides.push(hero)
  for (const athlete of featured) {
    if (slides.length === 3) break
    if (!slides.some((slide) => slide.id === athlete.id)) slides.push(athlete)
  }
  const portraits = slides.length > 1 ? [slides[1], slides[0], ...slides.slice(2)] : slides
  const contact = portraits.find((a) => a !== hero) || hero
  const services = [
    { icon: Users, label: 'Athlete Representation', href: '#athletes' },
    { icon: Handshake, label: 'Brand Partnerships', href: '#contact' },
    { icon: MessagesSquare, label: 'Agent Inquiries', href: '#athletes' },
    { icon: Receipt, label: 'Commission Invoices', href: '/invoice' },
  ]
  return (
    <Shell home name={name} mark={<StoreLogoMark />}>
      <div className="wrap landing">
        <section className="metal panorama hero">
          {hero && <AthletePhoto athlete={hero} sizes="(min-width: 760px) 60vw, 100vw" priority />}
          <div className="copy">
            <p className="kicker">Sports Agency</p>
            <h1>
              Representing
              <br />
              Athletes.
              <br />
              Building Legacies.
            </h1>
            <p>
              Athlete representation and brand partnerships
              {sports.length ? ' across ' + list(sports.map((s) => s.toLowerCase())) : ''}.
            </p>
            <div className="actions">
              <a href="#services" className="pill dark">
                Our Services <ArrowRight size={17} />
              </a>
              <a href="#athletes" className="pill">
                Meet Our Athletes
              </a>
            </div>
          </div>
        </section>
        <section id="services" className="metal strip">
          <div>
            <p className="kicker">What we do</p>
            <h2>
              Services for <br />
              Athletes &amp; Brands
            </h2>
          </div>
          <ul className="cells">
            {services.map(({ icon: Icon, label, href }) => (
              <li key={label}>
                <a href={href}>
                  <Icon aria-hidden />
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        {portraits.length > 0 && (
          <section className="metal selection" id="roster">
            <div>
              <p className="kicker">Our athletes</p>
              <h2>
                Meet the <br />
                Roster
              </h2>
              <p>Explore player profiles, teams and social channels.</p>
              <a href="#athletes" className="pill">
                View All Athletes <ArrowRight size={17} />
              </a>
            </div>
            <div className="tiles">
              {portraits.map((a) => (
                <Link key={a.id} href={'/athletes/' + a.id}>
                  <AthletePhoto athlete={a} sizes="(min-width: 760px) 22vw, 70vw" />
                  <div className="caption">
                    <p className="kicker">{a.sport}</p>
                    <h3>{a.fullName}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
        <section
          id="athletes"
          tabIndex={-1}
          aria-label="Athletes"
          className={portraits.length ? 'metal directory expandable' : 'metal directory'}
        >
          {athletes.length ? (
            <Roster athletes={athletes} hasSpotlight />
          ) : (
            <p>
              No profiles are available right now.{' '}
              <a className="link" href="/">
                Reload roster
              </a>
            </p>
          )}
          {portraits.length > 0 && (
            <a className="pill" href="#roster">
              Close roster
            </a>
          )}
        </section>
        <section className="metal strip" id="about">
          <div>
            <p className="kicker">About the agency</p>
            <h2>{name || 'Our roster'}</h2>
          </div>
          <dl className="cells">
            {metrics.map((m) => (
              <div key={m.label}>
                <dt className="kicker">{m.label}</dt>
                <dd>{m.count}</dd>
              </div>
            ))}
          </dl>
        </section>
        {hero && <Spotlight athletes={slides} />}
        {leagues.length > 0 && (
          <section className="metal strip leagues">
            <div>
              <p className="kicker">On the roster</p>
              <h2>
                Where Our <br />
                Athletes Play
              </h2>
            </div>
            <ul className="cells">
              {leagues.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        )}
        {contact && (
          <section className="metal editorial">
            <AthletePhoto athlete={contact} sizes="(min-width: 760px) 26vw, 100vw" />
            <div>
              <MessagesSquare aria-hidden />
              <p>Have a partnership in mind for {contact.fullName}? Send a proposal directly to their agent.</p>
              <Link href={'/athletes/' + contact.id + '#inquiry'}>
                Contact {contact.fullName}’s agent <ArrowRight size={17} />
              </Link>
              <p className="kicker">{[contact.sport, contact.league].filter(Boolean).join(' · ')}</p>
            </div>
          </section>
        )}
        <section className="metal closing" id="contact">
          <h2>Let’s Build What’s Next</h2>
          <p>Select an athlete to contact their agent about a partnership.</p>
          <a href="#athletes" className="pill">
            Choose an Athlete <ArrowRight size={18} />
          </a>
        </section>
      </div>
    </Shell>
  )
}
