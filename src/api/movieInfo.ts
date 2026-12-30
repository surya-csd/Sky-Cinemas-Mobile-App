import { parse } from 'node-html-parser'
import { env } from '@/config/env'

export interface LegacyMovieInfo {
  synopsis: string | null
  directors: string[]
  cast: string[]
}

const clean = (value: string) => value.replace(/\s+/g, ' ').trim()
const names = (value: string) =>
  clean(value)
    .replace(/\.$/, '')
    .split(',')
    .map((n) => clean(n))
    .filter(Boolean)

/** Port of the website's api/movieInfo.ts: Director, Stars and Synopsis from the film page's `.movie-show-footer` paragraphs. */
export function parseMovieInfo(html: string): LegacyMovieInfo {
  const doc = parse(html)
  const found: Record<string, string> = {}
  for (const p of doc.querySelectorAll('.movie-show-footer')) {
    const span = p.querySelector('span')
    const label = clean(span?.text ?? '').replace(/\s*:$/, '').toLowerCase()
    if (!label) continue
    span?.remove()
    found[label] = clean(p.text)
  }
  return { synopsis: found['synopsis'] || null, directors: found['director'] ? names(found['director']) : [], cast: found['stars'] ? names(found['stars']) : [] }
}

/** A plain GET of the public film page. Empty details when it cannot be read, so the film still shows. */
export async function fetchMovieInfo(movieId: string, signal?: AbortSignal): Promise<LegacyMovieInfo> {
  const none: LegacyMovieInfo = { synopsis: null, directors: [], cast: [] }
  if (!/^\d{1,12}$/.test(movieId)) return none
  try {
    const response = await fetch(`${env.siteOrigin}/movie-information/movie/${movieId}/nowshowing`, { signal })
    return response.ok ? parseMovieInfo(await response.text()) : none
  } catch {
    if (signal?.aborted) throw new Error('Aborted')
    return none
  }
}
