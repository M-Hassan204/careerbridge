import { apiRequest } from './client'
import type { Category, JobDetails, JobSearch, JobSummary, Page, Skill, SkillRecommendation, University } from './contracts'

function queryString(query: object): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query))
    if ((typeof value === 'string' && value !== '') || typeof value === 'number') params.set(key, String(value))
  const search = params.toString()
  return search ? `?${search}` : ''
}

export const jobsApi = {
  search: (query: JobSearch = {}) => apiRequest<Page<JobSummary>>(`/api/v1/jobs${queryString(query)}`),
  get: (id: string) => apiRequest<JobDetails>(`/api/v1/jobs/${id}`),
  categories: () => apiRequest<Category[]>('/api/v1/jobs/categories'),
  skills: (categoryId?: string) =>
   apiRequest<Skill[]>(`/api/v1/jobs/skills${categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : ''}`),
  universities: () => apiRequest<University[]>('/api/v1/jobs/universities'),
  skillRecommendations: () => apiRequest<SkillRecommendation[]>('/api/v1/jobs/recommendations/skills'),
}
