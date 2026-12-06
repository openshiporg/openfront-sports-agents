import type { MetadataRoute } from 'next'
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl'

// Public pages are open to search engines. Staff pages, the API and client invoices are not.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await getBaseUrl()
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/api', '/oauth', '/invoice/'] }], sitemap: base ? `${base}/sitemap.xml` : undefined }
}
