'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

export function Spotlight({ athletes }: { athletes: Athlete[] }) {
  // A refreshed lineup can reorder profiles. Follow an explicit choice by ID,
  // but return to the current lead once that profile leaves the spotlight.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = athletes.find(athlete => athlete.id === selectedId)
  if (selectedId !== null && !selected) setSelectedId(null)
  const current = selected ?? athletes[0]
  if (!current) return null
  return (
    <section className="metal panorama feature" aria-label="Featured athletes">
      <AthletePhoto key={current.id} athlete={current} sizes="(min-width: 760px) min(28vw, 332px), min(100vw, 400px)" />
      {athletes.length > 1 && (
        <div className="dots">
          {athletes.map((a) => (
            <button
              key={a.id}
              aria-label={'Show ' + a.fullName}
              aria-pressed={a.id === current.id}
              onClick={() => setSelectedId(a.id)}
            />
          ))}
        </div>
      )}
      <div className="copy" aria-live="polite">
        <p className="kicker">Featured athlete</p>
        <h2>{current.fullName}</h2>
        <p>{[current.sport, athleteLine(current)].filter(Boolean).join(' · ')}</p>
        <Link className="pill" href={'/athletes/' + current.id}>
          Read Profile <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  )
}
