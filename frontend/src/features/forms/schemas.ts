import { z } from 'zod'

const requiredText = (max: number) => z.string().trim().min(1).max(max)
const optionalText = (max: number) => z.string().trim().max(max).nullable()
const phoneField = z.union([z.string().trim().regex(/^\+?[\d\s()-]{7,40}$/), z.literal('')]).optional().transform((value) => value || null)
const datePattern = /^\d{4}-\d{2}-\d{2}$/

export const credentialsSchema = z.object({
  email: z.email().trim().max(254),
  password: z.string().min(10).max(128)
    .regex(/[a-z]/, 'passwordLowercase')
    .regex(/[A-Z]/, 'passwordUppercase')
    .regex(/\d/, 'passwordDigit'),
})

export const registrationSchema = credentialsSchema.extend({
  firstName: requiredText(80),
  lastName: requiredText(80),
})
export const seekerRegistrationSchema = registrationSchema.extend({
  gender: z.enum(['male', 'female'], { error: 'اختر ذكر أو أنثى.' }),
})

export const recruiterRegistrationSchema = registrationSchema.extend({
  companyName: requiredText(160),
  companyLocation: requiredText(120),
  industry: requiredText(100),
  companyDescription: requiredText(2000),
  contactPhone: phoneField,
  websiteUrl: z.union([z.url().max(300), z.literal('')]).transform((value) => value || null),
})

export const profileSchema = z.object({
  headline: optionalText(120),
  summary: optionalText(2000),
  location: optionalText(120),
  universityId: z.uuid().nullable(),
  universityStudentId: optionalText(80),
  universityRecommendationsConsent: z.boolean(),
  universityReferralConsent: z.boolean(),
}).superRefine((value, context) => {
  if (value.universityId && !value.universityRecommendationsConsent) {
    context.addIssue({ code: 'custom', path: ['universityRecommendationsConsent'], message: 'universityConsentRequired' })
  }
  if (value.universityId && !value.universityStudentId) {
    context.addIssue({ code: 'custom', path: ['universityStudentId'], message: 'universityStudentIdRequired' })
  }
  if (value.universityReferralConsent && !value.universityId) {
    context.addIssue({ code: 'custom', path: ['universityReferralConsent'], message: 'universityRequiredForReferral' })
  }
})

export const educationSchema = z.object({
  institution: requiredText(160),
  degree: requiredText(120),
  fieldOfStudy: requiredText(120),
  startDate: z.string().regex(datePattern),
  endDate: z.string().regex(datePattern).nullable(),
}).superRefine((value, context) => {
  if (value.endDate && value.endDate < value.startDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'endDateBeforeStart' })
  }
})

export const projectSchema = z.object({
  title: requiredText(160),
  description: requiredText(2000),
  url: z.union([z.url().max(300), z.literal('')]).transform((value) => value || null),
})

export const experienceSchema = z.object({
  employerName: requiredText(160),
  jobTitle: requiredText(120),
  description: requiredText(2000),
  startDate: z.string().regex(datePattern),
  endDate: z.string().regex(datePattern).nullable(),
  isCurrent: z.boolean(),
}).superRefine((value, context) => {
  if (value.isCurrent && value.endDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'currentExperienceHasEndDate' })
  } else if (!value.isCurrent && !value.endDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'endDateRequired' })
  } else if (value.endDate && value.endDate < value.startDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'endDateBeforeStart' })
  }
})

export const resumeSchema = z.object({
  title: requiredText(120),
  isDefault: z.boolean(),
  content: z.object({
    name: requiredText(160),
    email: z.email().max(254),
    phone: z.string().max(40).nullable(),
    summary: z.string().max(2000).nullable(),
    education: z.array(z.object({
      institution: requiredText(160),
      degree: requiredText(120),
      fieldOfStudy: requiredText(120),
      period: requiredText(80),
    })).max(20),
    experience: z.array(z.object({
      employer: requiredText(160),
      jobTitle: requiredText(120),
      description: z.string().max(2000),
      period: requiredText(80),
    })).max(20),
    skills: z.array(requiredText(80)).max(50),
  }),
})

export const companySchema = z.object({
  name: requiredText(160),
  location: requiredText(120),
  industry: requiredText(100),
  description: requiredText(2000),
  contactPhone: phoneField,
  websiteUrl: z.union([z.url().max(300), z.literal('')]).transform((value) => value || null),
})

export const jobSchema = z.object({
  categoryId: z.uuid(),
  title: requiredText(160),
  description: requiredText(5000),
  location: requiredText(120),
  type: z.enum(['job', 'internship']),
  workMode: z.enum(['onSite', 'hybrid', 'remote']),
  minimumSalary: z.number().min(0).nullable(),
  maximumSalary: z.number().min(0).nullable(),
  salaryCurrency: z.string().trim().length(3).default('EGP'),
  closingAt: z.string().datetime({ offset: true }).nullable(),
  skillIds: z.array(z.uuid()).max(50),
}).superRefine((value, context) => {
  if (value.minimumSalary !== null && value.maximumSalary !== null && value.minimumSalary > value.maximumSalary) {
    context.addIssue({ code: 'custom', path: ['maximumSalary'], message: 'maximumSalaryBelowMinimum' })
  }
})

export const reviewSchema = z.object({
  approve: z.boolean(),
  reason: z.string().trim().max(500).nullable(),
}).superRefine((value, context) => {
  if (!value.approve && !value.reason) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'reviewReasonRequired' })
  }
})

export const universitySchema = z.object({
  name: requiredText(160),
  location: requiredText(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160),
  isActive: z.boolean(),
})
