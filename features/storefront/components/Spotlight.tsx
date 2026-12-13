'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { athleteLine, athletePhoto, type Athlete } from '../screens/Shell'

const number = (n: number) => String(n).padStart(2, '0')

export function Spotlight({ athletes }: { athletes: Athlete[] }) {
  const [current, setCurrent] = useState(0)
  const index = current % athletes.length
  const athlete = athletes[index]
  const words = athlete.fullName.trim().split(/\s+/)
  const longest = Math.max(...words.map(word => word.length))
  const path = '/athletes/' + athlete.id
  const step = (delta: number) => setCurrent(i => (i + delta + athletes.length) % athletes.length)
  return (
    <section className="cover" aria-label="Featured athletes">
      <div className="cover-layout">
        <Link className="portrait" href={path} aria-label={athlete.fullName + ' profile'}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={athlete.id} {...athletePhoto(athlete)} alt="" sizes="(min-width: 760px) 54vw, 100vw" fetchPriority="high" />
        </Link>
        <div className="billing" aria-live="polite" aria-atomic="true">
          <p className="eyebrow">{athlete.sport || 'Athlete'} / Athlete representation</p>
          <h1 className="display" style={{ fontSize: Math.min(26, 149 / longest) + 'cqw' }}>
            <Link href={path}>{words.map((word, i) => <span key={i}>{word} </span>)}</Link>
          </h1>
          <p className="team">{athleteLine(athlete)}</p>
          <div className="actions">
            <Link href={path} className="primary">View profile <ArrowUpRight size={19} /></Link>
            <a href="#athletes">Full roster <ArrowDown size={17} /></a>
          </div>
        </div>
        {athletes.length > 1 && <div className="paging">
          <button type="button" aria-label="Previous athlete" onClick={() => step(-1)}><ArrowLeft /></button>
          <span>{number(index + 1)} / {number(athletes.length)}</span>
          <button type="button" aria-label="Next athlete" onClick={() => step(1)}><ArrowRight /></button>
        </div>}
      </div>
    </section>
  )
}
