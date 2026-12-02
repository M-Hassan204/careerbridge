import { describe, expect, it } from 'vitest'
import { educationSchema, experienceSchema, jobSchema, reviewSchema } from './schemas'

const job = {
  categoryId: '25ec8b2e-4480-4bdf-9442-768a59bdd39a',
  title: 'Developer',
  description: 'Build accessible tools.',
  location: 'Cairo',
  type: 'job',
  workMode: 'hybrid',
  minimumSalary: 10000,
  maximumSalary: 20000,
  salaryCurrency: 'EGP',
  closingAt: null,
  skillIds: [],
} as const

describe('form schemas', () => {
  it('rejects a salary range whose maximum is lower than its minimum', () => {
    const result = jobSchema.safeParse({ ...job, minimumSalary: 20000, maximumSalary: 10000 })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0]?.message).toBe('maximumSalaryBelowMinimum')
  })

  it('requires a reason when an administrator rejects a submission', () => {
    expect(reviewSchema.safeParse({ approve: false, reason: '  ' }).success).toBe(false)
    expect(reviewSchema.safeParse({ approve: false, reason: 'Missing details' }).success).toBe(true)
  })

  it('validates education date order', () => {
    const result = educationSchema.safeParse({
      institution: 'Example University', degree: 'BSc', fieldOfStudy: 'Computing',
      startDate: '2025-09-01', endDate: '2024-06-30',
    })
    expect(result.success).toBe(false)
  })

  it('requires current roles to omit an end date', () => {
    const result = experienceSchema.safeParse({
      employerName: 'Example', jobTitle: 'Developer', description: 'Built a website.',
      startDate: '2025-01-01', endDate: '2025-06-01', isCurrent: true,
    })
    expect(result.success).toBe(false)
  })
})
