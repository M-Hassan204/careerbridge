import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { SiteShell } from '@/components/SiteShell'
import { Loading, PageError, PageNotFound } from '@/components/ui'
import type { UserRole } from '@/api/contracts'
import { useLanguage } from '@/i18n/useLanguage'
import { homeFor } from './routes'

const HomePage = lazy(() => import('@/features/jobs/PublicJobs').then((module) => ({ default: module.HomePage })))
const JobsPage = lazy(() => import('@/features/jobs/PublicJobs').then((module) => ({ default: module.JobsPage })))
const JobDetailsPage = lazy(() => import('@/features/jobs/PublicJobs').then((module) => ({ default: module.JobDetailsPage })))
const LoginPage = lazy(() => import('@/features/auth/AuthPages').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('@/features/auth/AuthPages').then((module) => ({ default: module.RegisterPage })))
const AccountPage = lazy(() => import('@/features/account/AccountPage').then((module) => ({ default: module.AccountPage })))
const SeekerDashboard = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerDashboard })))
const SeekerProfile = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerProfile })))
const SeekerApplications = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerApplications })))
const SeekerRecommendations = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerRecommendations })))
const SeekerReferrals = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerReferrals })))
const SeekerResumes = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerResumes })))
const SeekerSavedJobs = lazy(() => import('@/features/seeker/SeekerPages').then((module) => ({ default: module.SeekerSavedJobs })))
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const RecruiterDashboard = lazy(() => import('@/features/recruiter/RecruiterPages').then((module) => ({ default: module.RecruiterDashboard })))
const RecruiterJobs = lazy(() => import('@/features/recruiter/RecruiterPages').then((module) => ({ default: module.RecruiterJobs })))
const RecruiterApplicants = lazy(() => import('@/features/recruiter/RecruiterPages').then((module) => ({ default: module.RecruiterApplicants })))
const RecruiterApplicantProfile = lazy(() => import('@/features/recruiter/RecruiterPages').then((module) => ({ default: module.RecruiterApplicantProfile })))
const RecruiterUniversityReferrals = lazy(() => import('@/features/recruiter/RecruiterPages').then((module) => ({ default: module.RecruiterUniversityReferrals })))
const AdminDashboard = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminDashboard })))
const AdminCompanies = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminCompanies })))
const AdminJobs = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminJobs })))
const AdminUsers = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminUsers })))
const AdminCatalog = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminCatalog })))
const AdminUniversities = lazy(() => import('@/features/admin/AdminPages').then((module) => ({ default: module.AdminUniversities })))
const UniversityDashboard = lazy(() => import('@/features/university/UniversityPage').then((module) => ({ default: module.UniversityDashboard })))

function Protected({ roles }: { roles: UserRole[] }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (!roles.some((role) => user.roles.includes(role))) return <Navigate to={homeFor(user.roles[0])} replace />
  return <Outlet />
}

function SessionGate() {
  const { isLoading } = useAuth()
  if (isLoading) return <Loading />
  return <Outlet />
}

export function App() {
  const { user, isLoading } = useAuth()
  const { t } = useLanguage()
  if (isLoading) return <SiteShell><Loading /></SiteShell>
  return (
    <SiteShell>
      <Suspense fallback={<Loading />}><Routes>
        <Route element={<SessionGate />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
          <Route path="/login" element={user ? <Navigate to={homeFor(user.roles[0])} replace /> : <LoginPage />} />
          <Route path="/register/:kind" element={user ? <Navigate to={homeFor(user.roles[0])} replace /> : <RegisterPage />} />
          <Route element={<Protected roles={['JobSeeker', 'Recruiter', 'Admin', 'UniversityRepresentative']} />}>
            <Route path="/account" element={<AccountPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
          <Route element={<Protected roles={['JobSeeker']} />}>
            <Route path="/seeker" element={<SeekerDashboard />} />
            <Route path="/seeker/profile" element={<SeekerProfile />} />
            <Route path="/seeker/applications" element={<SeekerApplications />} />
            <Route path="/seeker/saved-jobs" element={<SeekerSavedJobs />} />
            <Route path="/seeker/recommendations" element={<SeekerRecommendations />} />
            <Route path="/seeker/referrals" element={<SeekerReferrals />} />
            <Route path="/seeker/resumes" element={<SeekerResumes />} />
          </Route>
          <Route element={<Protected roles={['Recruiter']} />}>
            <Route path="/recruiter" element={<RecruiterDashboard />} />
            <Route path="/recruiter/jobs" element={<RecruiterJobs />} />
            <Route path="/recruiter/jobs/:jobId/applicants" element={<RecruiterApplicants />} />
            <Route path="/recruiter/applications/:applicationId/profile" element={<RecruiterApplicantProfile />} />
            <Route path="/recruiter/referrals" element={<RecruiterUniversityReferrals />} />
          </Route>
          <Route element={<Protected roles={['Admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/jobs" element={<AdminJobs />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/catalog" element={<AdminCatalog />} />
            <Route path="/admin/universities" element={<AdminUniversities />} />
          </Route>
          <Route element={<Protected roles={['UniversityRepresentative']} />}>
            <Route path="/university" element={<UniversityDashboard />} />
          </Route>
          <Route path="/403" element={<PageError title={t('forbiddenTitle')} detail={t('forbiddenDetail')} />} />
          <Route path="*" element={<PageNotFound />} />
        </Route>
      </Routes></Suspense>
    </SiteShell>
  )
}
