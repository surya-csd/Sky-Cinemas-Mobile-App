/** The checks the website's own sign-in and registration pages run (ported from the website's accountValidation). */
export const emailPattern = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/
export const registerPasswordMin = 4
export const registerPasswordMax = 8
export const passwordRule = `Password must be ${registerPasswordMin} to ${registerPasswordMax} characters.`

export type FieldErrors<T extends string> = Partial<Record<T, string>>
export const validEmail = (value: string) => emailPattern.test(value.trim())
export const validMobile = (value: string) => value.trim() !== '' && /^\d+$/.test(value.trim()) && value.trim().length <= 10
export const hasErrors = (errors: Record<string, string | undefined>) => Object.values(errors).some(Boolean)

export function validateLogin(input: { email: string; password: string }): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {}
  if (input.email.trim() === '') errors.email = 'Please enter the email id'
  else if (!validEmail(input.email)) errors.email = 'Please enter a valid email id'
  if (input.password.trim() === '') errors.password = 'Please enter the password'
  return errors
}

export type RegisterField = 'name' | 'email' | 'mobile' | 'password' | 'confirm' | 'terms'
export function validateRegister(input: { name: string; email: string; mobile: string; password: string; confirm: string; terms: boolean }): FieldErrors<RegisterField> {
  const errors: FieldErrors<RegisterField> = {}
  if (input.name.trim() === '') errors.name = 'Please enter the name'
  if (input.email.trim() === '') errors.email = 'Please enter the email id'
  else if (!validEmail(input.email)) errors.email = 'Please enter a valid email id'
  if (input.mobile.trim() === '') errors.mobile = 'Please enter the mobile number'
  else if (!validMobile(input.mobile)) errors.mobile = 'Please enter a valid mobile number (digits only)'
  const password = input.password.trim()
  if (password === '') errors.password = 'Please enter the create password'
  else if (password.length < registerPasswordMin) errors.password = `Password should be at least ${registerPasswordMin} characters.`
  else if (password.length > registerPasswordMax) errors.password = `Password can be at most ${registerPasswordMax} characters.`
  if (input.confirm.trim() === '') errors.confirm = 'Please enter the confirm password'
  else if (password !== input.confirm.trim()) errors.confirm = 'Passwords do not match.'
  if (!input.terms) errors.terms = 'Please select the terms and condition'
  return errors
}

export function validateGuest(input: { name: string; email: string; mobile: string }): FieldErrors<'name' | 'email' | 'mobile'> {
  const errors: FieldErrors<'name' | 'email' | 'mobile'> = {}
  if (input.name.trim() === '') errors.name = 'Please enter the name'
  if (input.email.trim() === '') errors.email = 'Please enter the email id'
  else if (!validEmail(input.email)) errors.email = 'Please enter a valid email id'
  if (input.mobile.trim() === '') errors.mobile = 'Please enter the mobile number'
  else if (!validMobile(input.mobile)) errors.mobile = 'Please enter a valid mobile number (digits only)'
  return errors
}
