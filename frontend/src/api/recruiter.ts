import { apiBlob, apiRequest, type ApiRequestOptions } from './client'
import type { ApplicantProfile, Applicant, ApplicationStatus, Company, CompanyRequest, JobForm, JobSummary, Page, RecruiterJob, RecruiterUniversityReferral } from './contracts'

const root = '/api/v1/recruiter'
const json = (method: string, body?: unknown): ApiRequestOptions => ({ method, ...(body === undefined ? {} : { body }) })

export const recruiterApi = {
  company: () => apiRequest<Company>(`${root}/company`),
  updateCompany: (data: CompanyRequest) => apiRequest<Company>(`${root}/company`, json('PUT', data)),
  jobs: (page = 1) => apiRequest<Page<JobSummary>>(`${root}/jobs?page=${page}&pageSize=20`),
  job: (id: string) => apiRequest<RecruiterJob>(`${root}/jobs/${id}`),
  createJob: (data: JobForm) => apiRequest<JobSummary>(`${root}/jobs`, json('POST', data)),
  updateJob: (id: string, data: JobForm) => apiRequest<JobSummary>(`${root}/jobs/${id}`, json('PUT', data)),
  submitJob: (id: string) => apiRequest<void>(`${root}/jobs/${id}/submit`, json('POST')),
  closeJob: (id: string) => apiRequest<void>(`${root}/jobs/${id}/close`, json('POST')),
  applicants: (jobId: string, page = 1, status?: ApplicationStatus) => apiRequest<Page<Applicant>>(`${root}/jobs/${jobId}/applicants?page=${page}&pageSize=20${status ? `&status=${status}` : ''}`),
  updateApplication: (id: string, status: ApplicationStatus) => apiRequest<void>(`${root}/applications/${id}/status`, json('PATCH', { status })),
  applicantProfile: (applicationId: string) => apiRequest<ApplicantProfile>(`${root}/applications/${applicationId}/profile`),
  applicantResume: (id: string, lang: 'ar' | 'en' = 'ar') => apiBlob(`${root}/applications/${id}/resume?lang=${lang}`),
  universityReferrals: (page = 1) => apiRequest<Page<RecruiterUniversityReferral>>(`${root}/university-referrals?page=${page}&pageSize=20`),
  updateUniversityReferral: (id: string, accept: boolean, reason: string | null) => apiRequest<void>(`${root}/university-referrals/${id}`, json('PATCH', { accept, reason })),
}
