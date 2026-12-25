import { ServiceError } from '../errors'

const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

/** Expects the backend envelope { success, data, message }. The session is an httpOnly cookie, never a token in storage. */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ServiceError('Could not reach the server. Check your connection and try again.')
  }
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new ServiceError(json?.message ?? `The request failed (${res.status}).`)
  return json?.data as T
}

export const http = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
