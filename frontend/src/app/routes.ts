import type { UserRole } from '@/api/contracts'

export function homeFor(role?: UserRole): string {
  if (role === 'JobSeeker') return '/seeker'
  if (role === 'Recruiter') return '/recruiter'
  if (role === 'Admin') return '/admin'
  if (role === 'UniversityRepresentative') return '/university'
  return '/jobs'
}
