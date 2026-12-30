import { env } from '@/config/env'
import { ApiError } from './errors'
import { parseXml, type XNode } from './xml'

const TIMEOUT_MS = 20_000

/**
 * Calls one read-only ASMX operation (a form-encoded POST, as the website does) and returns the root of its XML answer.
 * The service has no authentication in this phase and answers only with data.
 */
export async function wsCall(operation: string, params: Record<string, string>, signal?: AbortSignal, service?: string): Promise<XNode> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const response = await fetch(`${service ?? env.wsBaseUrl}/${operation}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params).toString(),
      signal: controller.signal,
    })
    if (!response.ok) throw new ApiError('The cinema service had a problem. Please try again shortly.', response.status, 'http')
    return parseXml(await response.text())
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (signal?.aborted) throw error
    if (controller.signal.aborted) throw new ApiError('SKY Cinemas is taking too long to answer. Please try again.', null, 'timeout')
    throw new ApiError('We could not reach SKY Cinemas. Check your connection.', null, 'network')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
