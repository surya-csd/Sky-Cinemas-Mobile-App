import { env } from '@/config/env'
import { ApiError } from './errors'

/** Contact details printed on the website's contact page. The app reads that page, so the numbers always match the admin-managed site. */
export interface ContactInfo {
  address: string
  phone: string
  phoneLink: string
  email: string
  fax: string | null
  hours: string | null
}

const clean = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .replace(/^[:\s]+/, '')
    .trim()

export function parseContact(html: string): ContactInfo | null {
  const address = /<address[^>]*>([\s\S]*?)<\/address>/i.exec(html)
  const field = (label: string) => new RegExp(`${label}<\\/p>\\s*<p class="conticons-desc">([\\s\\S]*?)<\\/p>`, 'i').exec(html)?.[1]
  const phone = field('Telephone')
  const email = field('Email')
  if (!address || !phone || !email) return null
  const phoneText = clean(phone)
  const fax = field('Fax')
  const hours = field('Working Hours')
  return {
    address: clean(address[1]!),
    phone: phoneText,
    phoneLink: `tel:${phoneText.replace(/[^\d+]/g, '')}`,
    email: clean(email),
    fax: fax ? clean(fax) : null,
    hours: hours ? clean(hours) : null,
  }
}

export async function loadContact(signal?: AbortSignal): Promise<ContactInfo> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  signal?.addEventListener('abort', () => controller.abort())
  try {
    const response = await fetch(`${env.siteOrigin}/contact-us`, { signal: controller.signal })
    if (!response.ok) throw new ApiError('The contact details could not be loaded.', response.status, 'http')
    const info = parseContact(await response.text())
    if (!info) throw new ApiError('The contact details could not be loaded.', null, 'bad_response')
    return info
  } finally {
    clearTimeout(timer)
  }
}
