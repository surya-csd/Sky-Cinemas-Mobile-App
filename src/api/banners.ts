import { env } from '@/config/env'
import { ApiError } from './errors'

/**
 * Hero banners managed in the Admin Panel. They are not available as JSON, but the website's home page lists every active banner
 * with its image and the film it opens, so that page is read (same source the new website uses). A banner is tied to a film only when
 * the server itself linked it to one; no guessing by position.
 */
export interface HeroBanner {
  id: string
  imageUrl: string
  /** Film the server linked the banner to, if any. */
  movieId: string | null
}

const clean = (value: string | null | undefined) => (value ?? '').trim()

/** The site writes some image addresses with a doubled slash ("https://host//images/..."). */
const absoluteImage = (src: string) => {
  const value = clean(src)
  if (!value) return ''
  const full = /^https?:\/\//i.test(value) ? value : `${env.siteOrigin}/${value.replace(/^\/+/, '')}`
  return full.replace(/^http:\/\//i, 'https://').replace(/([^:]\/)\/+/g, '$1')
}

const movieIdOf = (link: string) => /\/movie-information\/(?:date-time-quantity\/)?[^/?]+\/(\d+)/.exec(link)?.[1] ?? null

export function parseHeroBanners(html: string): HeroBanner[] {
  const start = html.indexOf('sky-sliders')
  if (start < 0) return []
  // Each slide has its own inner <ul>, so the block ends at the next banner area (or the end of the page), not at the first </ul>.
  const stop = html.indexOf('add-banner', start)
  const block = html.slice(start, stop > 0 ? stop : undefined)
  const banners: HeroBanner[] = []
  for (const item of block.split(/<li>\s*(?=<img)/i).slice(1)) {
    const src = absoluteImage(/<img[^>]+src="([^"]+)"/i.exec(item)?.[1] ?? '')
    if (!src) continue
    const link =
      /location\.href\s*=\s*'([^']+)'/i.exec(item)?.[1] ?? /<a[^>]+href="([^"]+)"[^>]*class="[^"]*btn-(?:booknow|more)/i.exec(item)?.[1] ?? ''
    banners.push({ id: `main-${banners.length + 1}`, imageUrl: src, movieId: movieIdOf(clean(link)) })
  }
  return banners
}

export async function loadHeroBanners(signal?: AbortSignal): Promise<HeroBanner[]> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  signal?.addEventListener('abort', () => controller.abort())
  try {
    const response = await fetch(`${env.siteOrigin}/`, { signal: controller.signal })
    if (!response.ok) throw new ApiError('Banners could not be loaded.', response.status, 'http')
    return parseHeroBanners(await response.text())
  } finally {
    clearTimeout(timer)
  }
}
