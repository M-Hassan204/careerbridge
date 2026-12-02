import { Link, NavLink, useNavigate } from 'react-router'
import { BriefcaseBusiness, ChevronDown, LogOut, Menu, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { NotificationBell } from '@/components/NotificationBell'
import { homeFor } from '@/app/routes'
import type { UserRole } from '@/api/contracts'

const navigation: Record<UserRole, { label: string; to: string }[]> = {
  JobSeeker: [{ label: 'ملفي المهني', to: '/seeker/profile' }, { label: 'توصياتي', to: '/seeker/recommendations' }, { label: 'محفوظاتي', to: '/seeker/saved-jobs' }, { label: 'دعوات الشركات', to: '/seeker/referrals' }, { label: 'طلباتي', to: '/seeker/applications' }, { label: 'سيرتي الذاتية', to: '/seeker/resumes' }],
  Recruiter: [{ label: 'الشركة', to: '/recruiter' }, { label: 'الفرص', to: '/recruiter/jobs' }, { label: 'ترشيحات الجامعات', to: '/recruiter/referrals' }],
  Admin: [{ label: 'نظرة عامة', to: '/admin' }, { label: 'الشركات', to: '/admin/companies' }, { label: 'الفرص', to: '/admin/jobs' }, { label: 'المستخدمون', to: '/admin/users' }, { label: 'التصنيفات', to: '/admin/catalog' }, { label: 'إدارة الجامعات', to: '/admin/universities' }],
  UniversityRepresentative: [{ label: 'مساحة الجامعة', to: '/university' }],
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth()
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
        <Link to={homeFor(role)} className="brand" aria-label="Career Bridge - الرئيسية"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><span>career <b>bridge</b></span></Link>
        <button className="mobile-menu button button-quiet" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}><Menu /></button>
        <nav className={`main-nav ${open ? 'is-open' : ''}`} aria-label="التنقل الرئيسي">
          {user ? <><NavLink to="/jobs">استكشف الفرص</NavLink>{links.map((item) => <NavLink key={item.to} to={item.to}>{item.label}</NavLink>)}</> : <><NavLink to="/jobs">الوظائف والتدريبات</NavLink><a href="#how-it-works">كيف تبدأ</a></>}
        </nav>
        <div className="header-actions">
          {user ? <><NotificationBell /><Link className="user-name" to="/account" aria-label={`الملف الشخصي: ${user.firstName}`}><span className="user-avatar" aria-hidden="true"><UserRound size={16} /></span><span className="user-full-name">{user.firstName}</span></Link><button className="button button-quiet logout-button" onClick={() => void logout()}><LogOut size={16} /><span>خروج</span></button></> : <><Link className="login-link" to="/login">تسجيل الدخول</Link><Link className="button button-primary header-cta" to="/register/job-seeker">إنشاء حساب <ChevronDown size={15} /></Link></>}
        </div>
      </div>
    </header>
    <div className="site-content">{children}</div>
    <footer className="site-footer"><div><Link to="/" className="brand footer-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><span>career <b>bridge</b></span></Link><p>خطوتك المهنية القادمة تبدأ بفرصة مناسبة.</p></div><div className="footer-links"><Link to="/jobs">تصفح الفرص</Link><Link to="/register/recruiter">للشركات</Link><Link to="/login">تسجيل الدخول</Link></div><small>Career Bridge © {new Date().getFullYear()}</small></footer>
  </div>
}
