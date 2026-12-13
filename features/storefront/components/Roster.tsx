'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function Roster({ athletes }: { athletes: Athlete[] }) {
  const [sport, setSport] = useState<string | null>(null)
  const sports = [...new Set(athletes.map(a => a.sport).filter(Boolean) as string[])].sort()
  const shown = sport ? athletes.filter(a => a.sport === sport) : athletes
  return (
    <>
      <div className="roster-head">
        <div>
          <h2 className="display">The roster</h2>
          <p className="mt-3 text-sm text-zinc-700">Select an athlete to contact their agent about a partnership.</p>
        </div>
        {sports.length > 1 && <div role="group" aria-label="Filter by sport" className="filters">
          {[null, ...sports].map(s => (
            <button key={s ?? ''} type="button" aria-pressed={sport === s} onClick={() => setSport(s)}>
              {s || 'All'} <sup>{s ? athletes.filter(a => a.sport === s).length : athletes.length}</sup>
            </button>
          ))}
        </div>}
      </div>
      <ul className="lineup">
        {shown.map(a => {
          const followers = Object.values(a.followerCounts || {}).reduce((n, v) => n + (Number(v) || 0), 0)
          return (
            <li key={a.id}>
              <Link href={'/athletes/' + a.id}>
                <AthletePhoto athlete={a} sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw" />
                <h3>{a.fullName} <ArrowUpRight aria-hidden /></h3>
                <p>{[a.sport, athleteLine(a)].filter(Boolean).join(' · ')}</p>
                {followers > 0 && <p>{compact.format(followers)} followers</p>}
              </Link>
            </li>
          )
        })}
      </ul>
      <p aria-live="polite" className="sr-only">{shown.length} {shown.length === 1 ? 'athlete' : 'athletes'} shown</p>
    </>
  )
}
