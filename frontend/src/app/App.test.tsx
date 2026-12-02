import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { AuthContext, type AuthContextValue } from '@/features/auth/authContext'
import { JobsPage } from '@/features/jobs/PublicJobs'
import { App } from './App'
import type { Page } from '@/api/contracts'
import type { JobSummary } from '@/api/contracts'

const searchJobs = vi.fn<() => Promise<Page<JobSummary>>>()

vi.mock('@/api/jobs', () => ({
  jobsApi: {
    search: () => searchJobs(),
    categories: async () => [],
    skills: async () => [],
  },
}))

function renderWithQuery(children: React.ReactNode, initialEntry = '/jobs') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const auth = {
    user: null,
    isLoading: false,
    signIn: vi.fn(),
    registerSeeker: vi.fn(),
    registerRecruiter: vi.fn(),
    signOut: vi.fn(),
    refreshSession: vi.fn(),
  } as unknown as AuthContextValue
  return render(<QueryClientProvider client={client}><AuthContext.Provider value={auth}><MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter></AuthContext.Provider></QueryClientProvider>)
}

describe('public jobs and route access', () => {
  beforeEach(() => { searchJobs.mockReset() })
  afterEach(() => { cleanup() })

  it('shows a clear empty state when there are no published opportunities', async () => {
    searchJobs.mockResolvedValue({ items: [], page: 1, pageSize: 12, totalCount: 0 })
    renderWithQuery(<JobsPage />)
    expect(await screen.findByText('لا توجد نتائج بهذه الفلاتر')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'مسح الفلاتر' })).toHaveLength(2)
  })

  it('shows a recoverable message when job search fails', async () => {
    searchJobs.mockRejectedValue(new Error('network unavailable'))
    renderWithQuery(<JobsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('لم نتمكن من إكمال الطلب')
    expect(screen.getByRole('button', { name: /إعادة المحاولة/ })).toBeInTheDocument()
  })

  it('redirects unauthenticated visitors away from the seeker workspace', async () => {
    const auth = {
      user: null,
      isLoading: false,
      signIn: vi.fn(),
      registerSeeker: vi.fn(),
      registerRecruiter: vi.fn(),
      signOut: vi.fn(),
      refreshSession: vi.fn(),
    } as unknown as AuthContextValue
    renderWithQuery(<AuthContext.Provider value={auth}><App /></AuthContext.Provider>, '/seeker')
    expect(await screen.findByRole('heading', { name: 'مرحبًا بعودتك' })).toBeInTheDocument()
  })
})
