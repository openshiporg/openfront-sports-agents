'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import { AthletePhoto, athleteLine, type Athlete } from '../screens/Shell'

// Only a random key goes into history. Search text and IDs live in this document only.
type Visit = { sport: string; query: string; player: string; url: string; entry?: string }
const visits = new Map<string, Visit>()
type Entry = { key: string; url: string | null; sameDocument: boolean }
function navigation() {
  return (window as Window & { navigation?: { currentEntry?: Entry; entries(): Entry[] } }).navigation
}

function currentVisit() {
  try {
    const key = history.state?.__sportsRosterVisit
    const visit = visits.get(key)
    if (visit && visit.url === location.href && (!visit.entry || visit.entry === navigation()?.currentEntry?.key)) {
      return { key, visit }
    }
  } catch {
    // History can be inaccessible even in a mounted document.
  }
}

function remember(sport: string, query: string, player: string) {
  try {
    const state = history.state
    if (state != null && Object.getPrototypeOf(state) !== Object.prototype) return
    if (state && '__sportsRosterVisit' in state && typeof state.__sportsRosterVisit !== 'string') return
    const key = crypto.randomUUID()
    const visit = { sport, query, player, url: location.href, entry: navigation()?.currentEntry?.key }
    history.replaceState({ ...state, __sportsRosterVisit: key }, '')
    visits.delete(state?.__sportsRosterVisit)
    visits.set(key, visit)
    if (visits.size > 16) visits.delete(visits.keys().next().value!)
  } catch {
    // Unavailable history must not block normal Link navigation.
  }
}

export function DirectoryBack({ player, children }: { player: string; children: React.ReactNode }) {
  return (
    <a href="/#athletes" className="back" onClick={(event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      try {
        const nav = navigation()
        if (!nav?.currentEntry || typeof nav.entries !== 'function') return
        const entries = nav.entries()
        const previous = entries[entries.findIndex((item) => item.key === nav.currentEntry?.key) - 1]
        if (!previous?.sameDocument || !previous.key) return
        for (const visit of visits.values()) {
          if (visit.player === player && visit.entry === previous.key && visit.url === previous.url) {
            history.back()
            event.preventDefault()
            return
          }
        }
      } catch {
        // Keep the native link if enumeration or traversal is refused.
      }
    }}>{children}</a>
  )
}

// Match pasted names without changing the text shown or restored on profile return.
function searchName(value: string) {
  return value.normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[‐‑]/g, '-')
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export function Roster({ athletes, hasSpotlight }: { athletes: Athlete[]; hasSpotlight: boolean }) {
  const Heading = hasSpotlight ? 'h2' : 'h1'
  const search = useRef<HTMLInputElement>(null)
  const [sport, setSport] = useState('')
  const [query, setQuery] = useState('')
  const [origin, setOrigin] = useState<string | null>(null)
  const applied = useRef<string | null>(null)
  useEffect(() => {
    const section = search.current?.closest<HTMLElement>('#athletes')
    function restore(event?: Event) {
      const saved = currentVisit()
      if (!saved) {
        if (event && section) delete section.dataset.rosterReturn
        if (applied.current !== null) {
          setQuery('')
          setSport('')
          applied.current = null
        }
        setOrigin(null)
        return
      }
      const { key, visit } = saved
      if (applied.current === key) return
      applied.current = key
      setQuery(visit.query)
      setSport(athletes.some((a) => a.sport === visit.sport) ? visit.sport : '')
      setOrigin(visit.player)
    }
    // Don't resurrect a removed sport if it reappears on a later refresh.
    setSport(current => current && !athletes.some(a => a.sport === current) ? '' : current)
    restore()
    function resetVisibility() {
      if (section && location.hash !== '#athletes') delete section.dataset.rosterReturn
    }
    window.addEventListener('popstate', restore)
    window.addEventListener('hashchange', resetVisibility)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('hashchange', resetVisibility)
    }
  }, [athletes])
  useEffect(() => {
    const section = search.current?.closest<HTMLElement>('#athletes')
    return () => { if (section) delete section.dataset.rosterReturn }
  }, [])
  useEffect(() => {
    if (!origin) return
    const frame = requestAnimationFrame(() => {
      const section = search.current?.closest<HTMLElement>('#athletes')
      const saved = currentVisit()
      if (section && saved && saved.key === applied.current && saved.visit.player === origin) {
        // A history traversal can restore the URL without updating :target.
        if (section.classList.contains('expandable') && !section.matches(':target')) {
          section.dataset.rosterReturn = ''
        }
        const links = Array.from(section.querySelectorAll<HTMLAnchorElement>('[data-player]'))
        const match = links.filter((link) => link.dataset.player === origin)
        const target = match.length === 1 ? match[0] : search.current
        target?.focus()
      }
      setOrigin(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [origin])
  function forget() {
    const saved = currentVisit()
    if (saved) visits.delete(saved.key)
    applied.current = null
    setOrigin(null)
  }
  const sports = [...new Set(athletes.flatMap((a) => (a.sport ? [a.sport] : [])))].sort()
  // Keep the controls, results and saved visit consistent even before effects run.
  const activeSport = sports.includes(sport) ? sport : ''
  const term = searchName(query)
  const shown = athletes.filter(
    (a) => (!activeSport || activeSport === a.sport) && (!term || searchName(a.fullName).includes(term)),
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
            onChange={(e) => { forget(); setQuery(e.target.value) }}
          />
        </label>
      </div>
      <div className="filters" role="group" aria-label="Filter by sport">
        {['', ...sports].map((s) => (
          <button key={s} aria-pressed={s === activeSport} onClick={() => { forget(); setSport(s) }}>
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
              <Link prefetch={false} href={'/athletes/' + a.id} data-player={a.id}
                onNavigate={() => remember(activeSport, query, a.id)}>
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
              forget()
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
