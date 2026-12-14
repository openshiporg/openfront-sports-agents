'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { AthletePhoto, type Athlete } from '../screens/Shell'

export function Spotlight({ athletes }: { athletes: Athlete[] }) {
  const [first, setFirst] = useState(0)
  const step = (dir: number) => setFirst((i) => (i + dir + athletes.length) % athletes.length)
  const spread = [...athletes.slice(first), ...athletes.slice(0, first)].slice(0, 3)
  return (
    <section className="spread" aria-label="Featured athletes">
      <div className="headline">
        <h1>
          Athlete <em>representation</em>
        </h1>
        {athletes.length > 1 && (
          <div className={athletes.length <= 3 ? 'controls small-only' : 'controls'}>
            <button onClick={() => step(-1)} aria-label="Previous athlete">
              <ArrowLeft />
            </button>
            <button onClick={() => step(1)} aria-label="Next athlete">
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
      <div className="plates" aria-live="polite">
        {spread.map((a) => (
          <Link key={a.id} href={'/athletes/' + a.id}>
            <AthletePhoto athlete={a} sizes="(min-width:760px) 33vw,100vw" priority />
            <div className="caption">
              <div>
                <p className="kicker">{[a.sport, a.league].filter(Boolean).join(' / ')}</p>
                <h2>{a.fullName}</h2>
              </div>
              <ArrowUpRight aria-hidden />
            </div>
          </Link>
        ))}
      </div>
      <div className="legend">
        <a href="#athletes">
          Explore the roster <ArrowRight size={18} />
        </a>
        <p>For partnerships, select an athlete to contact their agent.</p>
      </div>
    </section>
  )
}
