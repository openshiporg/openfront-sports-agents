'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

export function Spotlight({ athletes }: { athletes: Athlete[] }) {
  const [index, setIndex] = useState(0)
  const current = athletes[index] || athletes[0]
  return (
    <section className="metal panorama feature" aria-label="Featured athletes">
      <AthletePhoto key={current.id} athlete={current} sizes="(min-width: 760px) min(28vw, 332px), min(100vw, 400px)" />
      {athletes.length > 1 && (
        <div className="dots">
          {athletes.map((a, i) => (
            <button
              key={a.id}
              aria-label={'Show ' + a.fullName}
              aria-pressed={a.id === current.id}
              onClick={() => setIndex(i)}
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
