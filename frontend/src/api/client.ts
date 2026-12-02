export interface ProblemDetails {
  title?: string
  status?: number
  code?: string
  traceId?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly errors?: Record<string, string[]>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
let csrfRequest: Promise<string> | undefined

export type ApiRequestOptions = Omit<RequestInit, 'body'> & { body?: unknown }

export function invalidateCsrfToken(): void {
  csrfRequest = undefined
}

function fallbackError(key: 'csrf' | 'generic'): string {
  const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en'
  if (key === 'csrf') return isEn ? 'Could not secure the request. Try refreshing the page.' : 'تعذر تأمين الطلب. حاول تحديث الصفحة.'
  return isEn ? 'Could not complete the request. Please try again.' : 'تعذر إكمال الطلب. حاول مرة أخرى.'
}

async function getCsrfToken(): Promise<string> {
  csrfRequest ??= fetch(`${apiBase}/api/v1/auth/csrf`, { credentials: 'include' })
    .then(async (response) => {
      if (!response.ok) throw new ApiError(fallbackError('csrf'), response.status)
      const payload = (await response.json()) as { token?: string }
      if (!payload.token) throw new ApiError(fallbackError('csrf'), response.status)
      return payload.token
    })
    .catch((error: unknown) => {
      invalidateCsrfToken()
      throw error
    })
  return csrfRequest
}

function isProblem(value: unknown): value is ProblemDetails {
  return typeof value === 'object' && value !== null
}

async function readError(response: Response): Promise<ApiError> {
  let payload: ProblemDetails = {}
  try {
    const value: unknown = await response.json()
    if (isProblem(value)) payload = value
  } catch {
    // Non-JSON responses use the same safe fallback.
  }
  return new ApiError(payload.title ?? fallbackError('generic'), response.status, payload.code, payload.errors)
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const headers = new Headers(options.headers)
  const { body: inputBody, ...requestOptions } = options
  let body: BodyInit | null | undefined
  if (inputBody !== undefined && inputBody !== null && typeof inputBody !== 'string' && !(inputBody instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(inputBody)
  } else body = inputBody as BodyInit | null | undefined
  if (isMutation) headers.set('X-CSRF-TOKEN', await getCsrfToken())

  const response = await fetch(`${apiBase}${path}`, { ...requestOptions, method, headers: new Headers(headers), body, credentials: 'include' })
  if (!response.ok) {
    const error = await readError(response)
    if (isMutation && error.code === 'csrf_validation_failed') {
      invalidateCsrfToken()
      headers.set('X-CSRF-TOKEN', await getCsrfToken())
      const retry = await fetch(`${apiBase}${path}`, { ...requestOptions, method, headers: new Headers(headers), body, credentials: 'include' })
      if (!retry.ok) throw await readError(retry)
      if (retry.status === 204) return undefined as T
      return (await retry.json()) as T
    }
    throw error
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export async function apiBlob(path: string): Promise<Blob> {
  const response = await fetch(`${apiBase}${path}`, { credentials: 'include' })
  if (!response.ok) throw await readError(response)
  return response.blob()
}
