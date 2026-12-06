import { getAthlete } from '@/features/storefront/lib/data'

// Athlete photos sized for the page. Staff upload large originals (about 300 KB each) and a roster card
// needs a fraction of that. Public athletes only, the same rule as the athlete page.
const WIDTHS = [240, 480, 800, 1200]
const MAX_ORIGINAL = 20 * 1024 * 1024
const KEEP = 120
const sized = new Map<string, Uint8Array>()

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const q = new URL(req.url).searchParams
  const asked = Number(q.get('w')) || 800
  const width = WIDTHS.find((x) => x >= asked) ?? WIDTHS[WIDTHS.length - 1]
  const jpeg = q.get('f') === 'jpg'
  const data = await getAthlete(id).catch(() => null)
  const url: string | undefined = data?.athlete?.photo?.url
  if (!url) return new Response('Not found', { status: 404 })
  // The stored file name changes when staff replace the photo, so it is the cache key.
  const file = url.split('?')[0].split('/').pop() || id
  const key = `${file}:${width}:${jpeg ? 'jpg' : 'webp'}`
  const headers = { 'content-type': jpeg ? 'image/jpeg' : 'image/webp', 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400', etag: `"${key}"` }
  if (req.headers.get('if-none-match') === headers.etag) return new Response(null, { status: 304, headers })
  let body = sized.get(key)
  if (!body) {
    try {
      const original = await fetch(new URL(url, req.url), { signal: AbortSignal.timeout(15000) })
      if (!original.ok) throw new Error(`photo fetch ${original.status}`)
      const bytes = Buffer.from(await original.arrayBuffer())
      if (bytes.length > MAX_ORIGINAL) throw new Error('photo too large')
      const sharp = (await import('sharp')).default
      const image = sharp(bytes).rotate().resize({ width, withoutEnlargement: true })
      body = new Uint8Array(jpeg ? await image.jpeg({ quality: 82, mozjpeg: true }).toBuffer() : await image.webp({ quality: 78 }).toBuffer())
      if (sized.size >= KEEP) sized.delete(sized.keys().next().value as string)
      sized.set(key, body)
    } catch {
      // If resizing is unavailable the original still shows.
      return Response.redirect(new URL(url, req.url), 302)
    }
  }
  return new Response(body as unknown as BodyInit, { headers })
}
