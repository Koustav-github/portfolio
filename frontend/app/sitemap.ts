import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL
  const lastModified = new Date()

  const routes: { path: string; priority: number }[] = [
    { path: '', priority: 1 },
    { path: '/ai-ml', priority: 0.9 },
    { path: '/ai-ml/protocol-x', priority: 0.9 },
    { path: '/webdev', priority: 0.8 },
    { path: '/others', priority: 0.8 },
  ]

  return routes.map(({ path, priority }) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'monthly',
    priority,
  }))
}
