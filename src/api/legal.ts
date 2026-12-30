import { env } from '@/config/env'
import { ApiError } from './errors'

/** The website prints the terms and the privacy statement on one page (Views/Terms_Conditions). The app reads the same page, so the text is always the live wording. */
export interface LegalContent {
  terms: string[]
  privacy: string[]
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—' }
const text = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&([a-z]+);/gi, (m, name: string) => entities[name.toLowerCase()] ?? m)
    .replace(/[ \t]+/g, ' ')
    .trim()

export function parseLegal(html: string): LegalContent {
  const list = /<ul class="terms">([\s\S]*?)<\/ul>/i.exec(html)
  const terms = list ? [...list[1]!.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => text(m[1]!)).filter(Boolean) : []
  const after = list ? html.slice(list.index + list[0].length) : html
  const end = after.indexOf('</section>')
  const privacyBlock = end > 0 ? after.slice(0, end) : after
  const privacy = [...privacyBlock.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1]!)).filter(Boolean)
  return { terms, privacy }
}

export async function loadLegal(signal?: AbortSignal): Promise<LegalContent> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  signal?.addEventListener('abort', () => controller.abort())
  try {
    const response = await fetch(`${env.siteOrigin}/terms-conditions`, { signal: controller.signal })
    if (!response.ok) throw new ApiError('The terms could not be loaded.', response.status, 'http')
    const content = parseLegal(await response.text())
    if (content.terms.length === 0 && content.privacy.length === 0) throw new ApiError('The terms could not be loaded.', null, 'bad_response')
    return content
  } finally {
    clearTimeout(timer)
  }
}
