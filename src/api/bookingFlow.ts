import { env } from '@/config/env'
import { parseServerMessage } from './account'
import { pathOf, post } from './booking'
import { hasErrors, validateGuest, validateLogin } from './validation'

/**
 * The sign-in step between holding the seats and paying (website: features/booking/AccountPage + api/mvc/account.ts). The legacy site
 * decides everything: after the seat hold it sends a signed-in visitor straight on (payment, or food & drinks), and anyone else to
 * /book-now/login. Guest login and registered login are posts of that page's own form. A failed attempt is a 200 page with the
 * message in a red box; success is a redirect on to the next booking page, which the request follows (a plain GET). Registering a new
 * account is not offered here: the site's /register redirects to its home page, which would cancel the held order.
 */
export type BookingStep = 'login' | 'payment' | 'other'

const loginPath = '/book-now/login'
const paymentPath = '/book-now/select-category/seat-selection/payment'

export const stepOf = (url: string): BookingStep => {
  const path = pathOf(url)
  return path === loginPath ? 'login' : path === paymentPath ? 'payment' : 'other'
}

export type StepResult = { ok: true; url: string } | { ok: false; message: string; expired?: boolean }

const expired: StepResult = { ok: false, expired: true, message: 'Your booking session has expired. Please choose your showtime and seats again.' }

/**
 * Asks the server where the booking goes next: a plain GET of the sign-in address, which the server redirects itself for a visitor who is
 * signed in (payment, or food & drinks first) and answers with the sign-in page for anyone else. It is how the website's own step finds out.
 */
async function nextStep(): Promise<StepResult> {
  try {
    const response = await fetch(`${env.siteOrigin}${loginPath}`, { credentials: 'include' })
    const path = pathOf(response.url)
    if (path.startsWith('/error') || path === '') return expired
    if (path === loginPath) return { ok: false, message: 'We could not complete this. Please check your details and try again.' }
    return { ok: true, url: response.url }
  } catch {
    return { ok: false, message: 'We could not reach SKY Cinemas. Check your connection and try again.' }
  }
}

async function submit(fields: Record<string, string>): Promise<StepResult> {
  let result: Awaited<ReturnType<typeof post>> | null = null
  try {
    // The guest login creates an account and sends an e-mail, so the server can take a while to answer.
    result = await post(loginPath, fields, 60_000)
  } catch {
    // The request itself failed (for example the redirect that follows a success went somewhere this phone cannot read). The server may
    // still have signed the visitor in, so it is asked rather than assumed.
    return nextStep()
  }
  const path = result.path
  if (path.startsWith('/error') || path === '') return expired
  if (path === loginPath) {
    const message = parseServerMessage(result.html).error
    return { ok: false, message: message ?? 'We could not complete this. Please check your details and try again.' }
  }
  return { ok: true, url: result.url }
}

export async function loginRegistered(input: { email: string; password: string }): Promise<StepResult> {
  const errors = validateLogin(input)
  if (hasErrors(errors)) return { ok: false, message: Object.values(errors)[0] ?? 'Check your details.' }
  return submit({ Name: '', EmailID: input.email.trim(), Mobile: '', Password: input.password.trim(), BtnFrom: 'Login', Register: '0' })
}

/** The legacy "guest login": it creates a real SKY Cinemas account for the e-mail and sends the generated password to it. */
export async function loginGuest(input: { name: string; email: string; mobile: string }): Promise<StepResult> {
  const errors = validateGuest(input)
  if (hasErrors(errors)) return { ok: false, message: Object.values(errors)[0] ?? 'Check your details.' }
  return submit({ Name: input.name.trim(), EmailID: input.email.trim(), Mobile: input.mobile.trim(), Password: '', BtnFrom: 'Guest', Register: '1' })
}

export async function requestPasswordEmail(email: string): Promise<{ ok: boolean; message: string }> {
  const errors = validateLogin({ email, password: 'x' })
  if (errors.email) return { ok: false, message: errors.email }
  try {
    const result = await post(loginPath, { Name: '', EmailID: email.trim(), Mobile: '', Password: '', BtnFrom: 'Forgot', Register: '0' })
    const message = parseServerMessage(result.html)
    if (message.success) return { ok: true, message: message.success }
    return { ok: false, message: message.error ?? 'We could not send the e-mail right now. Please try again.' }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'We could not reach SKY Cinemas. Check your connection.' }
  }
}

export const bookingOrigin = env.siteOrigin
