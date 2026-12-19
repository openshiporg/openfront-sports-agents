import Link from 'next/link'
import '../storefront.css'

function Navigation({ home }: { home?: boolean }) {
  return (
    <>
      <Link href="/" aria-current={home ? 'page' : undefined}>
        Home
      </Link>
      <a href="/#athletes">Athletes</a>
      <a href="/#services">Services</a>
      <a href="/#about">About</a>
    </>
  )
}

export const page = 'wrap'
export function Shell({
  name,
  home,
  mark,
  children,
}: {
  home?: boolean
  name?: string | null
  mark?: React.ReactNode
  children: React.ReactNode
}) {
  const brand = (
    <Link className="wordmark" href="/">
      {mark}
      <span>{name || 'Sports Agency'}</span>
    </Link>
  )
  return (
    <div className="shop">
      <header className="mast wrap">
        <div className="capsule">
          {brand}
          <nav aria-label="Main">
            <Navigation home={home} />
          </nav>
        </div>
        <div className="mast-actions">
          <Link className="billing" href="/invoice">
            Pay an invoice
          </Link>
          <a className="pill dark" href="/#contact">
            Contact Us
          </a>
        </div>
      </header>
      <main>{children}</main>
      <footer className="metal wrap">
        {brand}
        <nav aria-label="Footer">
          <Navigation />
          <a href="/#contact">Contact</a>
        </nav>
        <Link className="pill" href="/invoice">
          Pay an invoice
        </Link>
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
    ? {
        src: `/athletes/${a.id}/photo?w=800`,
        srcSet: WIDTHS.map((w) => `/athletes/${a.id}/photo?w=${w} ${w}w`).join(', '),
      }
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
