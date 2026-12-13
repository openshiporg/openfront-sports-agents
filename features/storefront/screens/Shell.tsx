import Link from 'next/link'
import { Anton } from 'next/font/google'
import { MobileNav } from '../components/MobileNav'
import '../storefront.css'

const display = Anton({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' })
const links = [{ href: '/', label: 'Home' }, { href: '/#athletes', label: 'Athletes' }, { href: '/invoice', label: 'Pay an invoice' }]
export const page = 'mx-auto w-full max-w-[1600px] px-5 md:px-[5vw]'

export function Shell({ name, mark, children }: { name?: string | null; mark?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`shop ${display.variable} flex min-h-screen flex-col bg-[#101114] text-zinc-100`}>
      <header className="mast">
        <div className={`${page} flex items-center justify-between gap-4`}>
          <Link href="/" className="wordmark">{mark}<span>{name || 'Home'}</span></Link>
          <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
            {links.map(l => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          </nav>
          <Link href="/invoice" className="ml-auto inline-flex min-h-11 shrink-0 items-center border border-white/45 px-2 text-[13px] font-semibold md:hidden">Pay an invoice</Link>
          <MobileNav name={name || 'Menu'} links={links} fontClass={display.variable} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/15">
        <div className={`${page} flex flex-wrap items-center justify-between gap-4 py-9`}>
          <span className="text-xl font-bold tracking-tight">{name || 'Home'}</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-sm">
            {links.map(l => <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center hover:underline">{l.label}</Link>)}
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
    <div className={`aspect-[4/5] overflow-hidden bg-zinc-800 ${className}`}>
      {src
        ? <img src={src} srcSet={srcSet} alt={a.fullName} sizes={sizes} loading={priority ? 'eager' : 'lazy'} decoding="async" className="size-full object-cover object-top" />
        : <div className="flex size-full items-center justify-center text-sm text-zinc-500">No photo yet</div>}
    </div>
  )
}
