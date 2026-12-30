import { parse } from 'node-html-parser'
import { env } from '@/config/env'
import { ApiError } from './errors'
import { parseServerMessage } from './account'
import { hasErrors, registerPasswordMax, registerPasswordMin } from './validation'

/** The signed-in member's changes, posted to the same /my-account form the website posts (strType 1 password, 2 profile, 4 movie card). */
export type ChangeResult = { ok: true; message: string } | { ok: false; message: string; signedOut?: boolean }

const clean = (v: string | null | undefined) => (v ?? '').replace(/\s+/g, ' ').trim()
const digitsOnly = (v: string) => /^\d+$/.test(v.trim())

async function postAccount(fields: Record<string, string>): Promise<{ html: string } | ChangeResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    const response = await fetch(`${env.siteOrigin}/my-account`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: Object.entries(fields)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&'),
      signal: controller.signal,
    })
    if ((response.url || '').toLowerCase().includes('/login')) return { ok: false, message: 'Your session has ended. Please sign in again.', signedOut: true }
    return { html: await response.text() }
  } catch (e) {
    if (e instanceof ApiError) throw e
    return { ok: false, message: controller.signal.aborted ? 'SKY Cinemas is taking too long to answer. Please try again.' : 'We could not reach SKY Cinemas. Check your connection.' }
  } finally {
    clearTimeout(timer)
  }
}

export interface ProfileInput {
  firstName: string
  lastName: string
  mobile: string
  address1: string
  address2: string
}

export async function updateProfile(input: ProfileInput): Promise<ChangeResult> {
  if (input.firstName.trim() === '') return { ok: false, message: 'Please enter your first name.' }
  if (input.mobile.trim() === '') return { ok: false, message: 'Please enter your mobile number.' }
  if (!digitsOnly(input.mobile) || input.mobile.trim().length > 10) return { ok: false, message: 'Please enter a valid mobile number (digits only).' }
  const sent = await postAccount({
    strType: '2',
    strFirstName: input.firstName.trim(),
    strLastName: input.lastName.trim() || 'NA',
    strMobile: input.mobile.trim(),
    strAddress1: input.address1.trim() || 'NA',
    strAddress2: input.address2.trim() || 'NA',
  })
  if ('ok' in sent) return sent
  const m = parseServerMessage(sent.html)
  if (m.success) return { ok: true, message: m.success }
  return { ok: false, message: m.error ?? 'We could not update your profile right now. Please try again.' }
}

export function validateChangePassword(input: { current: string; password: string; confirm: string }) {
  const errors: Partial<Record<'current' | 'password' | 'confirm', string>> = {}
  const password = input.password.trim()
  if (input.current.trim() === '') errors.current = 'Please enter your current password'
  if (password === '') errors.password = 'Please enter the new password'
  else if (password.length < registerPasswordMin) errors.password = `Password should be at least ${registerPasswordMin} characters.`
  else if (password.length > registerPasswordMax) errors.password = `Password can be at most ${registerPasswordMax} characters.`
  if (input.confirm.trim() === '') errors.confirm = 'Please confirm the new password'
  else if (password !== input.confirm.trim()) errors.confirm = 'Passwords do not match.'
  return errors
}

export async function changePassword(input: { current: string; password: string; confirm: string }): Promise<ChangeResult> {
  const errors = validateChangePassword(input)
  if (hasErrors(errors)) return { ok: false, message: Object.values(errors)[0] ?? 'Check your details.' }
  const sent = await postAccount({ strType: '1', strOldPassword: input.current.trim(), strNewPassword: input.password.trim() })
  if ('ok' in sent) return sent
  const m = parseServerMessage(sent.html)
  if (m.success) return { ok: true, message: m.success }
  return { ok: false, message: m.error ?? 'We could not change your password right now. Please try again.' }
}

export async function linkMovieCard(number: string): Promise<ChangeResult> {
  const value = number.replace(/\s+/g, '')
  if (value === '') return { ok: false, message: 'Please enter your SKY Movie Card number.' }
  if (!digitsOnly(value) || value.length > 16) return { ok: false, message: 'Please enter a valid card number (digits only, up to 16).' }
  const sent = await postAccount({ strType: '4', strPrepaidCardNumber: value })
  if ('ok' in sent) return sent
  const note = clean(parse(sent.html).querySelector('#sp_ErrorPrepaid')?.text)
  if (note === 'Sky Movie Card Number Saved Successfully') return { ok: true, message: 'Your SKY Movie Card is linked.' }
  return { ok: false, message: note || 'We could not link the card right now. Please try again.' }
}
