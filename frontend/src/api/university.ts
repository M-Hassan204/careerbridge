import { apiRequest } from './client'
import type { Page, University, UniversityAffiliationStatus, UniversityReferral, UniversityRecommendation, UniversityStudent } from './contracts'

export const universityApi = {
  me: () => apiRequest<University>('/api/v1/university/me'),
  students: (status?: UniversityAffiliationStatus, page = 1) => apiRequest<Page<UniversityStudent>>(`/api/v1/university/students?page=${page}&pageSize=20${status ? `&status=${status}` : ''}`),
  reviewStudent: (profileId: string, approve: boolean, reason: string | null) => apiRequest<void>(`/api/v1/university/students/${profileId}/affiliation`, { method: 'PATCH', body: { approve, reason } }),
  removeStudent: (profileId: string) => apiRequest<void>(`/api/v1/university/students/${profileId}/affiliation`, { method: 'DELETE' }),
  recommendations: (page = 1) => apiRequest<Page<UniversityRecommendation>>(`/api/v1/university/recommendations?page=${page}`),
  recommend: (jobId: string) => apiRequest<UniversityRecommendation>('/api/v1/university/recommendations', { method: 'POST', body: { jobId } }),
  removeRecommendation: (id: string) => apiRequest<void>(`/api/v1/university/recommendations/${id}`, { method: 'DELETE' }),
  referrals: (page = 1) => apiRequest<Page<UniversityReferral>>(`/api/v1/university/referrals?page=${page}&pageSize=20`),
  referStudent: (studentProfileId: string, jobId: string) => apiRequest<UniversityReferral>('/api/v1/university/referrals', { method: 'POST', body: { studentProfileId, jobId } }),
}
