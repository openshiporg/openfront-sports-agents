import type { MetadataRoute } from 'next'
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl'
import { getRoster } from '@/features/storefront/lib/data'

// The home page, the invoice lookup and one page per public athlete.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getBaseUrl()
  const { athletes } = (await getRoster()) as { athletes: { id: string }[] }
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/invoice`, changeFrequency: 'yearly', priority: 0.3 },
    ...athletes.map((a) => ({ url: `${base}/athletes/${a.id}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ]
}
