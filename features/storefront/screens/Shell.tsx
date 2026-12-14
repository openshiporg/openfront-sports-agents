import Link from 'next/link'
import { Tinos } from 'next/font/google'
import { ArrowUpRight } from 'lucide-react'
import '../storefront.css'

const serif = Tinos({ weight: '400', style: 'italic', subsets: ['latin'], variable: '--font-shop-serif', adjustFontFallback: false })

export const page = 'wrap'
export function Shell({
  name,
  mark,
  children,
}: {
  name?: string | null
  mark?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className={`shop ${serif.variable}`}>
      <header className="mast wrap">
        <Link className="wordmark" href="/">
          {mark}
          <span>{name || 'Home'}</span>
        </Link>
        <nav aria-label="Main">
          <Link href="/#athletes">Athletes</Link>
          <Link className="billing-link" href="/invoice">
            Pay an invoice <ArrowUpRight size={17} />
          </Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer>
        <div className="wrap">
          <Link href="/">{name || 'Home'}</Link>
          <nav aria-label="Footer">
            <Link href="/">Home</Link>
            <Link href="/#athletes">Athletes</Link>
            <Link href="/invoice">Pay an invoice</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

export type Athlete = {
  id: string
  fullName: string
  sport?: string
  league?: string
  position?: string
  image?: string
  photo?: { url: string; width: number; height: number } | null
  team?: { name: string } | null
  socialHandles?: Record<string, string> | null
  followerCounts?: Record<string, number> | null
}

export const athleteLine = (a: Athlete) => [a.position, a.team?.name, a.league].filter(Boolean).join(' · ')

// Photos staff uploaded are served sized for the page by /athletes/[id]/photo.
const WIDTHS = [240, 480, 800, 1200]
export const athletePhoto = (a: Athlete) =>
  a.photo?.url
    ? { src: `/athletes/${a.id}/photo?w=800`, srcSet: WIDTHS.map((w) => `/athletes/${a.id}/photo?w=${w} ${w}w`).join(', ') }
    : { src: a.image || undefined, srcSet: undefined }

/* eslint-disable @next/next/no-img-element */
// The athlete's photo as staff uploaded it. With no photo there is a plain panel, never a decorative fill.
export function AthletePhoto({
  athlete: a,
  sizes,
  priority,
  className = '',
}: {
  athlete: Athlete
  sizes: string
  priority?: boolean
  className?: string
}) {
  const { src, srcSet } = athletePhoto(a)
  return (
    <div className={`portrait ${className}`}>
      {src ? (
        <img
          src={src}
          srcSet={srcSet}
          alt={a.fullName}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="size-full object-cover object-top"
        />
      ) : (
        <div className="initials">
          {a.fullName
            .split(/\s+/)
            .map((w) => w[0])
            .slice(0, 2)
            .join('')}
        </div>
      )}
    </div>
  )
}
