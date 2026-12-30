export type ApiErrorCode = 'network' | 'timeout' | 'bad_response' | 'http' | 'not_found' | 'no_categories' | 'unavailable' | 'unauthorized' | 'session_init' | 'invalid' | 'mvc_error' | 'seats_unavailable'

export class ApiError extends Error {
  readonly status: number | null
  readonly code: ApiErrorCode
  constructor(message: string, status: number | null, code: ApiErrorCode) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/** A message a customer can read, whatever went wrong. */
export const messageOf = (error: unknown): string =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
