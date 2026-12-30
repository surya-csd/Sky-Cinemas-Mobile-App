import { env } from '@/config/env'

const TRAILER_PATTERN = /youtube(?:-nocookie)?\.com\/(?:v|embed)\/([\w-]{11})/

/** The first YouTube id the website's movie page embeds, or null. */
export const trailerIdFromHtml = (html: string): string | null => TRAILER_PATTERN.exec(html)?.[1] ?? null

/**
 * The ASMX service sends no trailer for films that are already showing, but the website's movie page embeds it from its own
 * database. This reads that public page (a plain GET, nothing changes) and takes the id. Null when it cannot be read.
 */
export async function fetchTrailerId(movieId: string, signal?: AbortSignal): Promise<string | null> {
  if (!/^\d{1,12}$/.test(movieId)) return null
  try {
    const response = await fetch(`${env.siteOrigin}/movie-information/movie/${movieId}/nowshowing`, { signal })
    return response.ok ? trailerIdFromHtml(await response.text()) : null
  } catch {
    return null
  }
}
