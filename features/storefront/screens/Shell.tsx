import Link from 'next/link'
import { Montserrat } from 'next/font/google'
import { MobileNav } from '../components/MobileNav'
import '../storefront.css'

// Display face for headings: wide, heavy caps (design chosen 2026-12-05).
const display = Montserrat({ subsets: ['latin'], weight: ['600', '700', '800'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' })

const links = [{ href: '/', label: 'Home' }, { href: '/#athletes', label: 'Athletes' }, { href: '/invoice', label: 'Pay an invoice' }]
const nav = 'relative inline-flex min-h-11 items-center text-zinc-300 transition-colors hover:text-white after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-[#c9a45c] after:transition-transform hover:after:scale-x-100'

/** Page width and side padding shared by every storefront section. */
export const page = 'mx-auto w-full max-w-7xl px-5 md:px-8'

export function Shell({ name, mark, children }: { name?: string | null; mark?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`shop ${display.variable} flex min-h-screen flex-col bg-[#0b0c0f] text-zinc-100`}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0c0f]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-x-6 px-5 py-2.5 md:px-8">
          <Link href="/" className="flex min-h-11 min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md border border-[#c9a45c]/40 bg-white/[0.03]">{mark}</span>
            <span className="min-w-0 leading-none">
              <span className="display block truncate text-[13px] font-bold uppercase tracking-[0.2em] text-white sm:text-sm">{name || 'Home'}</span>
              <span className="mt-1.5 block text-[10px] font-medium uppercase tracking-[0.32em] text-[#c9a45c]">Athlete representation</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-x-8 text-sm font-medium md:flex">
            {links.slice(0, 2).map((l) => <Link key={l.href} href={l.href} className={nav}>{l.label}</Link>)}
          </nav>
          <Link href="/invoice" className="btn-outline hidden md:inline-flex">Pay an invoice</Link>
          <MobileNav name={name || 'Menu'} links={links} fontClass={display.variable} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-sm text-zinc-400 md:flex-row md:items-center md:justify-between md:px-8">
          <span className="display font-bold uppercase tracking-[0.2em] text-zinc-200">{name || 'Home'}</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
            {links.map((l) => <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center transition-colors hover:text-white">{l.label}</Link>)}
          </nav>
        </div>
      </footer>
    </div>
  )
}

export type Athlete = { id: string; fullName: string; sport?: string; league?: string; position?: string; image?: string; photo?: { url: string; width: number; height: number } | null; team?: { name: string } | null; socialHandles?: Record<string, string> | null; followerCounts?: Record<string, number> | null }

export const athleteLine = (a: Athlete) => [a.position, a.team?.name, a.league].filter(Boolean).join(' · ')

// Photos staff uploaded are served sized for the page by /athletes/[id]/photo.
const WIDTHS = [240, 480, 800, 1200]
export const athletePhoto = (a: Athlete) => a.photo?.url
  ? { src: `/athletes/${a.id}/photo?w=800`, srcSet: WIDTHS.map((w) => `/athletes/${a.id}/photo?w=${w} ${w}w`).join(', ') }
  : { src: a.image || undefined, srcSet: undefined }

/* eslint-disable @next/next/no-img-element */
// The athlete's photo as staff uploaded it. With no photo there is a plain panel, never a decorative fill.
export function AthletePhoto({ athlete: a, sizes, priority, className = '' }: { athlete: Athlete; sizes: string; priority?: boolean; className?: string }) {
  const { src, srcSet } = athletePhoto(a)
  return (
    <div className={`aspect-[4/5] overflow-hidden rounded-2xl bg-white/[0.04] ${className}`}>
      {src
        ? <img src={src} srcSet={srcSet} alt={a.fullName} sizes={sizes} loading={priority ? 'eager' : 'lazy'} decoding="async" className="size-full object-cover" />
        : <div className="flex size-full items-center justify-center text-sm text-zinc-500">No photo yet</div>}
    </div>
  )
}
