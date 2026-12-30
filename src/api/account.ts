import { parse } from 'node-html-parser'
import { env } from '@/config/env'
import { ApiError } from './errors'
import { validateLogin, validateRegister, hasErrors, type RegisterField } from './validation'

/**
 * Sign-in, registration and the member's pages, through the website's own endpoints (LoginController, RegisterController,
 * MyAccountController). The server keeps the session in its cookies; the phone's HTTP client stores and resends them by itself, so
 * the app never sees or stores a password or token. Success is only ever what the server shows: its error box means failure, and a
 * signed-in /my-account page means success. Nothing is assumed.
 */
export interface AccountProfile {
  firstName: string
  lastName: string
  email: string
  mobile: string
}
export interface AccountBooking {
  id: string
  movie: string
  showTime: string
  bookedAt: string
  quantity: string
  seats: string
  amount: string
  payment: string
  cancelled: boolean
}
export interface AccountCard {
  number: string
  balance: string
  loyaltyPoints: string
  freeTickets: string
}
export interface MyAccount {
  name: string
  email: string
  mobile: string
  walletPoints: string
  profile: AccountProfile
  bookings: AccountBooking[]
  card: AccountCard | null
}

const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim()
const blankNa = (value: string) => (value === 'NA' ? '' : value)

export function parseAccountHtml(html: string): MyAccount | null {
  const doc = parse(html)
  const head = doc.querySelector('.myact-hr-shadow')
  if (!head) return null
  const field = (label: string) => {
    const paragraph = head.querySelectorAll('p').find((p) => clean(p.querySelector('span')?.text).toLowerCase().startsWith(label))
    if (!paragraph) return ''
    const own = clean(paragraph.querySelector('span')?.text)
    return clean(paragraph.text).slice(own.length).trim()
  }
  const input = (id: string) => blankNa(clean(doc.querySelector(`#${id}`)?.getAttribute('value')))

  const bookings: AccountBooking[] = []
  doc.querySelectorAll('ul.my-account-table-cont > li').forEach((row) => {
    const cells = row.querySelectorAll('.td1, .td2, .td3').map((cell) => clean(cell.text))
    if (cells.length < 8) return
    bookings.push({
      movie: cells[0] ?? '',
      id: cells[1] ?? '',
      showTime: cells[2] ?? '',
      bookedAt: cells[3] ?? '',
      quantity: cells[4] ?? '',
      seats: cells[5] ?? '',
      amount: cells[6] ?? '',
      payment: cells[7] ?? '',
      cancelled: clean(row.text).includes('Cancelled'),
    })
  })

  const cardTab = doc.querySelector('#tab_e')
  const figures = cardTab && !cardTab.querySelector('#txtPrepaidCardNumber') ? cardTab.querySelectorAll('strong').map((n) => clean(n.text)) : []
  const card: AccountCard | null = figures[0] ? { number: figures[0], balance: figures[1] ?? '', loyaltyPoints: figures[2] ?? '', freeTickets: figures[3] ?? '' } : null

  const profile: AccountProfile = { firstName: input('txtfirstname'), lastName: input('txtlastname'), email: input('txtemail'), mobile: input('txtmobile') }
  const fullName = [profile.firstName, profile.lastName].map((p) => p.trim()).filter(Boolean).join(' ')
  return { name: fullName || clean(head.querySelector('h2')?.text), email: field('email'), mobile: field('mobile'), walletPoints: field('wallet'), profile, bookings, card }
}

const withTimeout = async (url: string, init: RequestInit, signal?: AbortSignal): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  signal?.addEventListener('abort', () => controller.abort())
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch {
    throw new ApiError('We could not reach SKY Cinemas. Check your connection.', null, 'network')
  } finally {
    clearTimeout(timer)
  }
}

/** The signed-in member, or an `unauthorized` error when the server sends the visitor to its login page. */
export async function loadMyAccount(signal?: AbortSignal): Promise<MyAccount> {
  const response = await withTimeout(`${env.siteOrigin}/my-account`, { credentials: 'include' }, signal)
  const finalUrl = (response.url || '').toLowerCase()
  if (finalUrl.includes('/login')) throw new ApiError('Please sign in to see your account.', 401, 'unauthorized')
  const parsed = response.ok ? parseAccountHtml(await response.text()) : null
  if (!parsed) throw new ApiError('Please sign in to see your account.', response.status || 401, 'unauthorized')
  return parsed
}

export type AccountResult = { ok: true } | { ok: false; message: string }

/** The message the website prints in its red box, as the server wrote it. */
export function parseServerMessage(html: string): { error?: string; success?: string } {
  if (!html) return {}
  const doc = parse(html)
  const text = (selector: string) =>
    doc
      .querySelectorAll(selector)
      .map((n) => clean(n.text).replace(/\bError:/g, '').trim())
      .find(Boolean)
  return { error: text('.alert-danger'), success: text('.alert-success') }
}

const form = (fields: Record<string, string>) =>
  Object.entries(fields)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')

async function post(route: string, fields: Record<string, string>): Promise<string> {
  const response = await withTimeout(`${env.siteOrigin}${route}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form(fields),
  })
  return response.text()
}

/** Signed in only if the server really accepted it: no error box on its answer AND its account page opens. */
async function confirmSignedIn(html: string): Promise<AccountResult> {
  const message = parseServerMessage(html).error
  if (message) return { ok: false, message }
  try {
    await loadMyAccount()
    return { ok: true }
  } catch {
    return { ok: false, message: 'The server did not sign you in. Please check your details and try again.' }
  }
}

export async function signIn(input: { email: string; password: string }): Promise<AccountResult> {
  const errors = validateLogin(input)
  if (hasErrors(errors)) return { ok: false, message: Object.values(errors)[0] ?? 'Check your details.' }
  const html = await post('/login', { Name: '', EmailID: input.email.trim(), Mobile: '', Password: input.password.trim(), BtnFrom: 'Login', Register: '0' })
  return confirmSignedIn(html)
}

export interface Registration {
  name: string
  email: string
  mobile: string
  password: string
  confirm: string
  terms: boolean
}

export async function register(input: Registration): Promise<AccountResult> {
  const errors = validateRegister(input)
  if (hasErrors(errors)) return { ok: false, message: Object.values(errors)[0] ?? 'Check your details.' }
  const html = await post('/register', { Name: input.name.trim(), EmailID: input.email.trim(), Mobile: input.mobile.trim(), Password: '', CreatePwd: input.password.trim(), ConfirmPwd: input.confirm.trim(), BtnFrom: 'Guest', Register: '1' })
  return confirmSignedIn(html)
}

/** The website's "Forgot password": the server e-mails the account's password to the address. */
export async function forgotPassword(email: string): Promise<{ ok: boolean; message: string }> {
  const errors = validateLogin({ email, password: 'x' })
  if (errors.email) return { ok: false, message: errors.email }
  const html = await post('/login', { Name: '', EmailID: email.trim(), Mobile: '', Password: '', BtnFrom: 'Forgot', Register: '0' })
  const message = parseServerMessage(html)
  if (message.success) return { ok: true, message: message.success }
  return { ok: false, message: message.error ?? 'We could not send the e-mail right now. Please try again.' }
}

export async function signOut(): Promise<void> {
  try {
    await withTimeout(`${env.siteOrigin}/login/logoutnew/`, { credentials: 'include' })
  } catch {
    // the next session check decides
  }
}

export type { RegisterField }
