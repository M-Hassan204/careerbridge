import { apiBlob, apiRequest, type ApiRequestOptions } from './client'
import type { Application, Education, EducationRequest, Experience, ExperienceRequest, Page, Profile, Project, ProjectRequest, ProfileUpdate, Resume, ResumeRequest, SavedJob, StudentUniversityReferral, UniversityRecommendation, UserSkill, UserSkillRequest } from './contracts'

const root = '/api/v1/seeker'
const json = (method: string, body?: unknown): ApiRequestOptions => ({ method, ...(body === undefined ? {} : { body }) })

export const seekerApi = {
  profile: () => apiRequest<Profile>(`${root}/profile`),
  updateProfile: (data: ProfileUpdate) => apiRequest<Profile>(`${root}/profile`, json('PUT', data)),
  education: () => apiRequest<Education[]>(`${root}/education`),
  addEducation: (data: EducationRequest) => apiRequest<Education>(`${root}/education`, json('POST', data)),
  updateEducation: (id: string, data: EducationRequest) => apiRequest<Education>(`${root}/education/${id}`, json('PUT', data)),
  deleteEducation: (id: string) => apiRequest<void>(`${root}/education/${id}`, json('DELETE')),
  projects: () => apiRequest<Project[]>(`${root}/projects`),
  addProject: (data: ProjectRequest) => apiRequest<Project>(`${root}/projects`, json('POST', data)),
  updateProject: (id: string, data: ProjectRequest) => apiRequest<Project>(`${root}/projects/${id}`, json('PUT', data)),
  deleteProject: (id: string) => apiRequest<void>(`${root}/projects/${id}`, json('DELETE')),
  experience: () => apiRequest<Experience[]>(`${root}/experience`),
  addExperience: (data: ExperienceRequest) => apiRequest<Experience>(`${root}/experience`, json('POST', data)),
  updateExperience: (id: string, data: ExperienceRequest) => apiRequest<Experience>(`${root}/experience/${id}`, json('PUT', data)),
  deleteExperience: (id: string) => apiRequest<void>(`${root}/experience/${id}`, json('DELETE')),
  skills: () => apiRequest<UserSkill[]>(`${root}/skills`),
  replaceSkills: (data: UserSkillRequest[]) => apiRequest<UserSkill[]>(`${root}/skills`, json('PUT', data)),
  applications: () => apiRequest<Application[]>(`${root}/applications`),
  apply: (jobId: string, resumeId: string | null, coverLetter: string | null) => apiRequest<Application>(`${root}/applications`, json('POST', { jobId, resumeId, coverLetter })),
  withdraw: (id: string) => apiRequest<void>(`${root}/applications/${id}/withdraw`, json('POST')),
  savedJobs: (page = 1, pageSize = 12) => apiRequest<Page<SavedJob>>(`${root}/saved-jobs?page=${page}&pageSize=${pageSize}`),
  saveJob: (jobId: string) => apiRequest<void>(`${root}/saved-jobs/${jobId}`, json('PUT')),
  removeSavedJob: (jobId: string) => apiRequest<void>(`${root}/saved-jobs/${jobId}`, json('DELETE')),
  resumes: () => apiRequest<Resume[]>(`${root}/resumes`),
  createResume: (data: ResumeRequest) => apiRequest<Resume>(`${root}/resumes`, json('POST', data)),
  updateResume: (id: string, data: ResumeRequest) => apiRequest<Resume>(`${root}/resumes/${id}`, json('PUT', data)),
  setDefaultResume: (id: string) => apiRequest<void>(`${root}/resumes/${id}/default`, json('POST')),
  deleteResume: (id: string) => apiRequest<void>(`${root}/resumes/${id}`, json('DELETE')),
  resumePdf: (id: string, lang: 'ar' | 'en' = 'ar') => apiBlob(`${root}/resumes/${id}/pdf?lang=${lang}`),
  universityRecommendations: () => apiRequest<UniversityRecommendation[]>(`${root}/recommendations/university`),
  universityReferrals: () => apiRequest<StudentUniversityReferral[]>(`${root}/referrals`),
  respondToUniversityReferral: (id: string, accept: boolean, resumeId: string | null) => apiRequest<void>(`${root}/referrals/${id}/response`, json('POST', { accept, resumeId })),
}
