import { apiRequest, type ApiRequestOptions } from './client'
import type { AdminOverview, Category, Company, JobReview, JobSummary, Page, ReviewRequest, Skill, University, UniversityRequest, UserSummary } from './contracts'

const root = '/api/v1/admin'
const json = (method: string, body?: unknown): ApiRequestOptions => ({ method, ...(body === undefined ? {} : { body }) })

export const adminApi = {
  overview: () => apiRequest<AdminOverview>(`${root}/overview`),
  pendingCompanies: (page = 1) => apiRequest<Page<Company>>(`${root}/companies/pending?page=${page}`),
  reviewCompany: (id: string, review: ReviewRequest) => apiRequest<Company>(`${root}/companies/${id}/review`, json('POST', review)),
  pendingJobs: (page = 1) => apiRequest<Page<JobSummary>>(`${root}/jobs/pending?page=${page}`),
  jobReview: (id: string) => apiRequest<JobReview>(`${root}/jobs/${id}`),
  reviewJob: (id: string, review: ReviewRequest) => apiRequest<JobSummary>(`${root}/jobs/${id}/review`, json('POST', review)),
  users: (search = '', page = 1) => apiRequest<Page<UserSummary>>(`${root}/users?search=${encodeURIComponent(search)}&page=${page}`),
  suspendUser: (id: string, suspended: boolean) => apiRequest<void>(`${root}/users/${id}/suspension`, json('PATCH', { suspended })),
  categories: () => apiRequest<Category[]>(`${root}/categories`),
  createCategory: (name: string, slug: string) => apiRequest<Category>(`${root}/categories`, json('POST', { name, slug })),
  updateCategory: (id: string, name: string, slug: string, isActive: boolean) => apiRequest<Category>(`${root}/categories/${id}`, json('PUT', { name, slug, isActive })),
  skills: () => apiRequest<Skill[]>(`${root}/skills`),
  createSkill: (name: string, categoryId: string) => apiRequest<Skill>(`${root}/skills`, json('POST', { name, categoryId })),
  updateSkill: (id: string, name: string, categoryId: string, isActive: boolean) => apiRequest<Skill>(`${root}/skills/${id}`, json('PUT', { name, categoryId, isActive })),
  universities: () => apiRequest<University[]>(`${root}/universities`),
  createUniversity: (data: UniversityRequest) => apiRequest<University>(`${root}/universities`, json('POST', data)),
  updateUniversity: (id: string, data: UniversityRequest) => apiRequest<University>(`${root}/universities/${id}`, json('PUT', data)),
  createUniversityRepresentative: (data: { email: string; password: string; firstName: string; lastName: string; universityId: string }) =>
    apiRequest(`${root}/university-representatives`, json('POST', data)),
}
