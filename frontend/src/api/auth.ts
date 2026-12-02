import { apiRequest, invalidateCsrfToken } from './client'
import type { AccountDetails, ChangePasswordRequest, UpdateAccountRequest, User } from './contracts'

export interface SeekerRegistration { email: string; password: string; firstName: string; lastName: string }
export interface RecruiterRegistration extends SeekerRegistration { companyName: string; companyLocation: string; industry: string; companyDescription: string; websiteUrl: string | null; contactPhone: string | null }

export const authApi = {
  me: () => apiRequest<User>('/api/v1/auth/me'),
  account: () => apiRequest<AccountDetails>('/api/v1/auth/account'),
  updateAccount: (data: UpdateAccountRequest) => apiRequest<AccountDetails>('/api/v1/auth/account', { method: 'PUT', body: data }),
  changePassword: (data: ChangePasswordRequest) => apiRequest<void>('/api/v1/auth/change-password', { method: 'POST', body: data }),
  login: async (email: string, password: string) => {
    const response = await apiRequest<{ user: User }>('/api/v1/auth/login', { method: 'POST', body: { email, password } })
    invalidateCsrfToken()
    return response
  },
  registerSeeker: (data: SeekerRegistration) => apiRequest<User>('/api/v1/auth/register/job-seeker', { method: 'POST', body: data }),
  registerRecruiter: (data: RecruiterRegistration) => apiRequest<User>('/api/v1/auth/register/recruiter', { method: 'POST', body: data }),
  logout: async () => {
    await apiRequest<void>('/api/v1/auth/logout', { method: 'POST' })
    invalidateCsrfToken()
  },
}
