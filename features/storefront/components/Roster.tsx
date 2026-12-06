'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const reach = (a: Athlete) => Object.values(a.followerCounts || {}).reduce((n, v) => n + (Number(v) || 0), 0)
const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? 'border-[#c9a45c] bg-[#c9a45c] text-[#0b0c0f]' : 'border-white/15 text-zinc-300 hover:border-[#c9a45c]/70 hover:text-white'}`

// The roster grid with a sport filter. The filter only shows when the agency covers more than one sport.
export function Roster({ athletes }: { athletes: Athlete[] }) {
  const [sport, setSport] = useState<string | null>(null)
  const sports = [...new Set(athletes.map((a) => a.sport).filter(Boolean) as string[])].sort()
  const shown = sport ? athletes.filter((a) => a.sport === sport) : athletes
  return (
    <>
      {sports.length > 1 && (
        <div role="group" aria-label="Filter by sport" className="mt-8 flex flex-wrap gap-2">
          <button type="button" aria-pressed={!sport} onClick={() => setSport(null)} className={chip(!sport)}>All <span className="opacity-70">{athletes.length}</span></button>
          {sports.map((s) => (
            <button key={s} type="button" aria-pressed={sport === s} onClick={() => setSport(s)} className={chip(sport === s)}>{s} <span className="opacity-70">{athletes.filter((a) => a.sport === s).length}</span></button>
          ))}
        </div>
      )}
      <ul key={sport || 'all'} className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((a, n) => {
          const followers = reach(a)
          return (
            <li key={a.id} className="rise" style={{ animationDelay: `${Math.min(n, 9) * 40}ms` }}>
              <Link href={`/athletes/${a.id}`} className="group block">
                <div className="relative">
                  <AthletePhoto athlete={a} sizes="(min-width:1024px) 240px, (min-width:640px) 33vw, 50vw" priority={n < 5} className="ring-1 ring-white/10 transition duration-300 group-hover:ring-[#c9a45c]/70 [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-[1.04]" />
                  {a.sport ? <span className="absolute left-3 top-3 rounded-full bg-[#0b0c0f]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e2c27f] backdrop-blur">{a.sport}</span> : null}
                </div>
                <p className="mt-4 font-semibold text-white transition-colors group-hover:text-[#e2c27f]">{a.fullName}</p>
                <p className="mt-0.5 text-sm text-zinc-400">{athleteLine(a)}</p>
                {followers > 0 ? <p className="mt-1 text-xs font-semibold text-[#e2c27f]">{compact.format(followers)} followers</p> : null}
              </Link>
            </li>
          )
        })}
      </ul>
      <p aria-live="polite" className="sr-only">{shown.length} {shown.length === 1 ? 'athlete' : 'athletes'} shown</p>
    </>
  )
}
