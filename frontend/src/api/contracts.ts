export type UserRole = 'JobSeeker' | 'Recruiter' | 'Admin' | 'UniversityRepresentative'
export type OpportunityType = 'job' | 'internship'
export type WorkMode = 'onSite' | 'hybrid' | 'remote'
export type JobStatus = 'draft' | 'pendingReview' | 'published' | 'rejected' | 'closed'
export type ApplicationStatus = 'submitted' | 'underReview' | 'accepted' | 'rejected' | 'withdrawn'
export type ProficiencyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert'
export type UniversityAffiliationStatus = 'notRequested' | 'pending' | 'approved' | 'rejected'
export type UniversityReferralStatus = 'pendingRecruiter' | 'recruiterDeclined' | 'pendingStudent' | 'studentDeclined' | 'studentAccepted'
export type NotificationType = 'affiliationRequestReceived' | 'affiliationReviewed' | 'affiliationRemoved' | 'universityReferralDecision' | 'universityReferralResponse' | 'applicationReceived' | 'applicationStatusChanged' | 'applicationWithdrawn' | 'companyReviewResult' | 'jobReviewResult'

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  roles: UserRole[]
  isSuspended: boolean
  phoneNumber?: string | null
}

export interface AccountDetails { id: string; email: string; firstName: string; lastName: string; phoneNumber: string | null }
export interface UpdateAccountRequest { firstName: string; lastName: string; phoneNumber: string | null; currentPassword: string }
export interface ChangePasswordRequest { currentPassword: string; newPassword: string; confirmNewPassword: string }

export interface Page<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}
export interface UserNotification { id: string; type: NotificationType; title: string; message: string; path: string; createdAt: string; readAt: string | null }
export interface NotificationInbox { items: UserNotification[]; page: number; pageSize: number; totalCount: number; unreadCount: number }

export interface JobSummary {
  id: string
  title: string
  companyName: string
  location: string
  categoryName: string
  type: OpportunityType
  workMode: WorkMode
  minimumSalary: number | null
  maximumSalary: number | null
  currency: string
  closingAt: string | null
  publishedAt: string | null
  skills: string[]
  status: JobStatus
  reviewReason: string | null
  isSaved: boolean
}

export interface JobDetails extends Omit<JobSummary, 'companyName' | 'status' | 'reviewReason'> {
  description: string
  companyName: string
  companyLocation: string
  companyWebsite: string | null
  industry: string
}

export interface Category { id: string; name: string; slug: string; isActive?: boolean }
export interface Skill { id: string; name: string; categoryId: string; isActive?: boolean; categorySlug?: string }
export interface University { id: string; name: string; location: string; slug: string; isActive: boolean; websiteUrl: string | null }
export interface JobSearch {
  search?: string
  categoryId?: string
  location?: string
  type?: OpportunityType
  workMode?: WorkMode
  skillId?: string
  page?: number
  pageSize?: number
}
export interface JobForm {
  categoryId: string
  title: string
  description: string
  location: string
  type: OpportunityType
  workMode: WorkMode
  minimumSalary: number | null
  maximumSalary: number | null
  salaryCurrency: string
  closingAt: string | null
  skillIds: string[]
}
export interface RecruiterJob extends JobForm { id: string; status: JobStatus }
export interface JobReview { id: string; title: string; description: string; companyName: string; companyLocation: string; companyReviewStatus: string; companyReviewReason: string | null; location: string; categoryName: string; type: OpportunityType; workMode: WorkMode; minimumSalary: number | null; maximumSalary: number | null; currency: string; closingAt: string | null; skills: string[] }
export interface SkillRecommendation {
  job: JobSummary
  score: number | null
  matchedSkills: string[]
  missingSkills: string[]
}
export interface SavedJob { jobId: string; savedAt: string; isAvailable: boolean; job: JobSummary | null }

export interface Profile {
  id: string
  email: string
  firstName: string
  lastName: string
  headline: string | null
  summary: string | null
  location: string | null
  universityId: string | null
  universityName: string | null
  universityStudentId: string | null
  universityRecommendationsConsent: boolean
  universityAffiliationStatus: UniversityAffiliationStatus
  universityRequestedAt: string | null
  universityReviewedAt: string | null
  universityReviewNote: string | null
  universityReferralConsent: boolean
  phoneNumber?: string | null
}
export interface ProfileUpdate { headline: string | null; summary: string | null; location: string | null; universityId: string | null; universityStudentId: string | null; universityRecommendationsConsent: boolean; universityReferralConsent: boolean }
export interface Education { id: string; institution: string; degree: string; fieldOfStudy: string; startDate: string; endDate: string | null }
export type EducationRequest = Omit<Education, 'id'>
export interface Experience { id: string; employerName: string; jobTitle: string; description: string; startDate: string; endDate: string | null; isCurrent: boolean }
export type ExperienceRequest = Omit<Experience, 'id'>
export interface Project { id: string; title: string; description: string; url: string | null }
export type ProjectRequest = Omit<Project, 'id'>
export interface ApplicantProfile { applicationId: string; profileId: string; firstName: string; lastName: string; email: string; headline: string | null; summary: string | null; location: string | null; status: ApplicationStatus; appliedAt: string; resumeId: string | null; education: Education[]; experience: Experience[]; skills: UserSkill[]; projects: Project[] }
export interface UserSkill { skillId: string; name: string; proficiency: ProficiencyLevel; yearsOfExperience: number }
export interface UserSkillRequest { skillId: string; proficiency: ProficiencyLevel; yearsOfExperience: number }
export interface ResumeEducation { institution: string; degree: string; fieldOfStudy: string; period: string; gpa?: string | null }
export interface ResumeExperience { employer: string; jobTitle: string; description: string; period: string; employmentType?: string | null; achievements?: string | null }
export interface ResumeProject { name: string; description?: string | null; technologies?: string | null; role?: string | null; link?: string | null }
export interface ResumeCertification { name: string; issuer?: string | null; issueDate?: string | null; credentialUrl?: string | null }
export interface ResumeLanguage { name: string; proficiency?: string | null }
export interface ResumeContent {
  name: string
  email: string
  phone: string | null
  summary: string | null
  education: ResumeEducation[]
  experience: ResumeExperience[]
  skills: string[]
  location?: string | null
  linkedInUrl?: string | null
  portfolioUrl?: string | null
  targetRole?: string | null
  fieldOfInterest?: string | null
  experienceLevel?: string | null
  keyStrengths?: string | null
  technicalSkills?: string[] | null
  softSkills?: string[] | null
  toolsAndTechnologies?: string[] | null
  projects?: ResumeProject[] | null
  certifications?: ResumeCertification[] | null
  languages?: ResumeLanguage[] | null
}
export interface Resume { id: string; title: string; content: ResumeContent; isDefault: boolean; updatedAt: string }
export interface ResumeRequest { title: string; content: ResumeContent; isDefault: boolean }
export interface Application { id: string; jobId: string; jobTitle: string; companyName: string; status: ApplicationStatus; appliedAt: string; updatedAt: string; coverLetter: string | null; resumeId: string | null }
export interface Applicant { id: string; profileId: string; firstName: string; lastName: string; email: string; headline: string | null; location: string | null; status: ApplicationStatus; appliedAt: string; coverLetter: string | null; resumeId: string | null; resumeTitle: string | null }

export interface Company { id: string; name: string; location: string; industry: string; description: string; websiteUrl: string | null; contactPhone: string | null; reviewStatus: string; reviewReason: string | null }
export interface CompanyRequest { name: string; location: string; industry: string; description: string; websiteUrl: string | null; contactPhone: string | null }
export interface ReviewRequest { approve: boolean; reason: string | null }
export interface UniversityRecommendation { id: string; jobId: string; jobTitle: string; companyName: string; recommendedAt: string; universityName: string }
export interface UniversityStudent { profileId: string; firstName: string; lastName: string; email: string; headline: string | null; location: string | null; universityStudentId: string | null; affiliationStatus: UniversityAffiliationStatus; requestedAt: string | null; reviewedAt: string | null; reviewNote: string | null; canReceiveReferral: boolean; skills: string[] }
export interface UniversityReferral { id: string; jobId: string; jobTitle: string; companyName: string; studentProfileId: string; studentName: string; status: UniversityReferralStatus; createdAt: string; recruiterReviewedAt: string | null; recruiterReason: string | null; studentRespondedAt: string | null; applicationId: string | null }
export interface RecruiterUniversityReferral { id: string; jobId: string; jobTitle: string; studentProfileId: string; studentName: string; studentEmail: string; headline: string | null; location: string | null; skills: string[]; universityName: string; sentAt: string; status: UniversityReferralStatus }
export interface StudentUniversityReferral { id: string; jobId: string; jobTitle: string; companyName: string; universityName: string; sentAt: string; status: UniversityReferralStatus; recruiterReason: string | null; applicationId: string | null; jobAvailable: boolean }
export interface UniversityRequest { name: string; location: string; websiteUrl: string | null; isActive: boolean }
export interface AdminOverview { pendingCompanies: number; pendingJobs: number; publishedJobs: number; activeUniversities: number }
export type UserSummary = User
