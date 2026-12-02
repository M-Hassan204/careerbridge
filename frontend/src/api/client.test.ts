import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, invalidateCsrfToken } from './client'

describe('API client', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    invalidateCsrfToken()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('includes cookies on read requests without requesting a CSRF token', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }))

    await expect(apiRequest<{ items: unknown[] }>('/api/v1/jobs')).resolves.toEqual({ items: [] })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include', method: 'GET' })
  })

  it('adds a CSRF token and serializes JSON for mutations', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ token: 'csrf-token' }), { status: 200 }))
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'job-id' }), { status: 201 }))

    await expect(apiRequest<{ id: string }>('/api/v1/seeker/applications', {
      method: 'POST',
      body: { jobId: 'job-id' },
    })).resolves.toEqual({ id: 'job-id' })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const request = fetchMock.mock.calls[1]?.[1]
    expect(request?.credentials).toBe('include')
    expect(new Headers(request?.headers).get('X-CSRF-TOKEN')).toBe('csrf-token')
    expect(request?.body).toBe(JSON.stringify({ jobId: 'job-id' }))
  })

  it('refreshes an expired antiforgery token once and replays the safe failed request', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ token: 'old' }), { status: 200 }))
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ code: 'csrf_validation_failed' }), { status: 400 }))
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ token: 'new' }), { status: 200 }))
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    await expect(apiRequest<void>('/api/v1/seeker/profile', { method: 'PUT', body: { headline: 'Developer' } })).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('X-CSRF-TOKEN')).toBe('old')
    expect(new Headers(fetchMock.mock.calls[3]?.[1]?.headers).get('X-CSRF-TOKEN')).toBe('new')
  })
})
