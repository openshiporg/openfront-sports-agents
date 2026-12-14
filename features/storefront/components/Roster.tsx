'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export function Roster({ athletes, hasSpotlight }: { athletes: Athlete[]; hasSpotlight: boolean }) {
  const Heading = hasSpotlight ? 'h2' : 'h1'
  const search = useRef<HTMLInputElement>(null)
  const [sport, setSport] = useState('')
  const [query, setQuery] = useState('')
  const sports = [...new Set(athletes.flatMap((a) => (a.sport ? [a.sport] : [])))].sort()
  const shown = athletes.filter(
    (a) => (!sport || sport === a.sport) && a.fullName.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <div className="headline">
        <Heading>
          Full <em>roster</em>
        </Heading>
        <label className="search">
          <Search size={18} />
          <input
            ref={search}
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="filters" role="group" aria-label="Filter by sport">
        {['', ...sports].map((s) => (
          <button key={s} aria-pressed={s === sport} onClick={() => setSport(s)}>
            {s || 'All sports'}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'athlete' : 'athletes'} shown
      </p>
      <ul className="directory-list">
        {shown.map((a) => {
          const followers = Object.values(a.followerCounts || {}).reduce((n, v) => n + (Number(v) || 0), 0)
          return (
            <li key={a.id}>
              <Link prefetch={false} href={'/athletes/' + a.id}>
                <AthletePhoto athlete={a} sizes="90px" />
                <h3>{a.fullName}</h3>
                <strong>{a.sport}</strong>
                <p>{athleteLine(a)}</p>
                <span>{followers > 0 && compact.format(followers) + ' followers'}</span>
                <ArrowUpRight aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
      {!shown.length && (
        <p className="empty">
          No athletes found.{' '}
          <button
            className="link"
            onClick={() => {
              setSport('')
              setQuery('')
              search.current?.focus()
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </>
  )
}
