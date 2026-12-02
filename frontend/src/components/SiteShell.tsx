import { Link, NavLink, useNavigate } from 'react-router'
import { BriefcaseBusiness, ChevronDown, Languages, LogOut, Menu, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { NotificationBell } from '@/components/NotificationBell'
import { homeFor } from '@/app/routes'
import type { UserRole } from '@/api/contracts'
import { useLanguage } from '@/i18n/useLanguage'
import type { MessageKey } from '@/i18n/messages'

const navigation: Record<UserRole, { labelKey: MessageKey; to: string }[]> = {
  JobSeeker: [
    { labelKey: 'navSeekerProfile', to: '/seeker/profile' },
    { labelKey: 'navSeekerRecommendations', to: '/seeker/recommendations' },
    { labelKey: 'navSeekerSaved', to: '/seeker/saved-jobs' },
    { labelKey: 'navSeekerReferrals', to: '/seeker/referrals' },
    { labelKey: 'navSeekerApplications', to: '/seeker/applications' },
    { labelKey: 'navSeekerResumes', to: '/seeker/resumes' },
  ],
  Recruiter: [
    { labelKey: 'navRecruiterCompany', to: '/recruiter' },
    { labelKey: 'navRecruiterJobs', to: '/recruiter/jobs' },
    { labelKey: 'navRecruiterReferrals', to: '/recruiter/referrals' },
  ],
  Admin: [
    { labelKey: 'navAdminOverview', to: '/admin' },
    { labelKey: 'navAdminCompanies', to: '/admin/companies' },
    { labelKey: 'navAdminJobs', to: '/admin/jobs' },
    { labelKey: 'navAdminUsers', to: '/admin/users' },
    { labelKey: 'navAdminCatalog', to: '/admin/catalog' },
    { labelKey: 'navAdminUniversities', to: '/admin/universities' },
  ],
  UniversityRepresentative: [{ labelKey: 'navUniversitySpace', to: '/university' }],
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth()
  const { t, toggleLocale } = useLanguage()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const role = user?.roles[0]
  const links = role ? navigation[role] : []

  async function logout() {
    await signOut()
    navigate('/')
  }

  return <div className="app-shell">
    <header className="site-header">
      <div className="header-inner">
        <Link to={homeFor(role)} className="brand" aria-label={t('brandAriaLabel')}><span className="brand-mark"><BriefcaseBusiness size={18} /></span><span>career <b>bridge</b></span></Link>
        <button className="mobile-menu button button-quiet" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? t('closeMenu') : t('openMenu')}><Menu /></button>
        <nav className={`main-nav ${open ? 'is-open' : ''}`} aria-label={t('mainNavLabel')}>
          {user ? <><NavLink to="/jobs">{t('exploreJobs')}</NavLink>{links.map((item) => <NavLink key={item.to} to={item.to}>{t(item.labelKey)}</NavLink>)}</> : <><NavLink to="/jobs">{t('publicJobs')}</NavLink><a href="#how-it-works">{t('howItWorks')}</a></>}
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="language-toggle"
            onClick={toggleLocale}
            aria-label={t('switchLanguageLabel')}
            title={t('language')}
          >
            <Languages size={17} aria-hidden="true" />
            <span>{t('switchLanguageShort')}</span>
          </button>
          {user ? <><NotificationBell /><Link className="user-name" to="/account" aria-label={user.firstName}><span className="user-avatar" aria-hidden="true"><UserRound size={16} /></span><span className="user-full-name">{user.firstName}</span></Link><button className="button button-quiet logout-button" onClick={() => void logout()}><LogOut size={16} /><span>{t('signOut')}</span></button></> : <><Link className="login-link" to="/login">{t('signIn')}</Link><Link className="button button-primary header-cta" to="/register/job-seeker">{t('signUp')} <ChevronDown size={15} /></Link></>}
        </div>
      </div>
    </header>
    <div className="site-content">{children}</div>
    <footer className="site-footer"><div><Link to="/" className="brand footer-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><span>career <b>bridge</b></span></Link><p>{t('footerTagline')}</p></div><div className="footer-links"><Link to="/jobs">{t('browseJobs')}</Link><Link to="/register/recruiter">{t('forCompanies')}</Link><Link to="/login">{t('signIn')}</Link></div><small>Career Bridge © {new Date().getFullYear()}</small></footer>
  </div>
}
