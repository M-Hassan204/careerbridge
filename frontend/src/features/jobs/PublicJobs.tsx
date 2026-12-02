import { useMemo, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpLeft, ArrowUpRight, BriefcaseBusiness, Building2, CalendarDays, MapPin, Search } from 'lucide-react'
import { jobsApi } from '@/api/jobs'
import { seekerApi } from '@/api/seeker'
import type { JobSearch, JobSummary } from '@/api/contracts'
import { useAuth } from '@/features/auth/useAuth'
import { homeFor } from '@/app/routes'
import { Button, DirectionalArrow, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, TextArea, TextInput } from '@/components/ui'
import { formatDate, formatMoney } from '@/lib/format'
import { SaveJobButton } from '@/components/SaveJobButton'
import { useLanguage } from '@/i18n/useLanguage'

const queryKey = ['public-jobs'] as const

export function HomePage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const viewerKey = user?.roles.includes('JobSeeker') ? user.id : 'public'
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: [...queryKey, viewerKey, { pageSize: 4 }], queryFn: () => jobsApi.search({ page: 1, pageSize: 4 }) })
  return <>
    <main className="content-wrap home-wrap">
      <section className="home-hero">
        <div className="hero-copy"><h1>{t('heroTitle')}</h1><p>{t('heroSubtitle')}</p><Link className="button button-primary" to="/jobs">{t('exploreJobs')} <DirectionalArrow size={17} /></Link></div>
        <div className="hero-note"><BriefcaseBusiness size={22} /><span>{t('heroNote')}</span></div>
        <div className="hero-line" aria-hidden="true"><span /><i /><span /><i /><span /></div>
      </section>
      <section className="journey-section" id="how-it-works">
        <div className="section-heading"><div><h2>{t('journeyTitle')}</h2><p>{t('journeySubtitle')}</p></div></div>
        <JourneyPath />
      </section>
      <section className="home-opportunities"><div className="section-heading"><div><h2>{t('publishedOpportunitiesTitle')}</h2><p>{t('publishedOpportunitiesSubtitle')}</p></div><Link to="/jobs" className="text-link">{t('allOpportunities')} <DirectionalArrow size={16} /></Link></div>
        {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <JobList jobs={data.items} /> : <EmptyState title={t('noPublishedJobsTitle')} body={t('noPublishedJobsBody')} />}
      </section>
      <section className="for-teams"><div><h2>{t('forTeamsTitle')}</h2><p>{t('forTeamsSubtitle')}</p></div><div><Link className="button button-secondary" to="/register/recruiter">{t('companyAccountCta')}</Link><Link className="text-link" to="/login">{t('universityRepLogin')} <DirectionalArrow size={16} /></Link></div></section>
    </main>
  </>
}

export function JourneyPath({ active = 0 }: { active?: number }) {
  const { t } = useLanguage()
  const steps = [
    { label: t('journeyStepProfile'), to: '/seeker/profile' },
    { label: t('journeyStepSkills'), to: '/seeker/profile#skills' },
    { label: t('journeyStepApply'), to: '/jobs' },
    { label: t('journeyStepTrack'), to: '/seeker/applications' },
  ]
  return <ol className="journey-path" aria-label={t('journeyAriaLabel')}>{steps.map((step, index) => <li key={step.to} className={index <= active ? 'is-complete' : ''}><Link className="journey-step" to={step.to} aria-current={index === active ? 'step' : undefined}><span className="journey-node">{index < active ? '✓' : index + 1}</span><span>{step.label}</span></Link>{index < steps.length - 1 && <span className="journey-connector" aria-hidden="true" />}</li>)}</ol>
}
export function JobsPage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const viewerKey = user?.roles.includes('JobSeeker') ? user.id : 'public'
  const [searchParams, setSearchParams] = useSearchParams()
  const query: JobSearch = useMemo(() => ({
    search: searchParams.get('search') ?? undefined,
    categoryId: searchParams.get('categoryId') ?? undefined,
    location: searchParams.get('location') ?? undefined,
    skillId: searchParams.get('skillId') ?? undefined,
    type: (searchParams.get('type') || undefined) as JobSearch['type'],
    workMode: (searchParams.get('workMode') || undefined) as JobSearch['workMode'],
    page: Number(searchParams.get('page') ?? '1'),
    pageSize: 12,
  }), [searchParams])

  const [search, setSearch] = useState(query.search ?? '')
  const [selectedCategoryId, setSelectedCategoryId] = useState(query.categoryId ?? '')
  const [selectedSkillId, setSelectedSkillId] = useState(query.skillId ?? '')

  const { data: categories = [] } = useQuery({ queryKey: ['job-categories'], queryFn: jobsApi.categories })
  const { data: skills = [] } = useQuery({ queryKey: ['public-skills'], queryFn: () => jobsApi.skills() })
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: [...queryKey, viewerKey, query], queryFn: () => jobsApi.search(query) })

  const filteredSkills = useMemo(() => {
    const byCategory = selectedCategoryId
      ? skills.filter((skill) => skill.categoryId === selectedCategoryId)
      : skills

    // منع أي تكرار في الاسم عند عرض كل التخصصات
    const seen = new Set<string>()
    return byCategory.filter((skill) => {
      const key = skill.name.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [skills, selectedCategoryId])

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    for (const key of ['location', 'type', 'workMode']) {
      const value = String(form.get(key) ?? '')
      if (value) next.set(key, value)
    }
    if (selectedCategoryId) next.set('categoryId', selectedCategoryId)
    if (selectedSkillId) next.set('skillId', selectedSkillId)
    if (search.trim()) next.set('search', search.trim())
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedCategoryId('')
    setSelectedSkillId('')
    setSearchParams(new URLSearchParams())
  }

  return <main className="content-wrap">
    <PageTitle title={t('jobsPageTitle')} description={t('jobsPageDescription')} />
    <div className="jobs-journey"><JourneyPath /></div>
    <form className="job-search-form" onSubmit={applyFilters}>
      <Field label={t('jobTitleOrSkill')}><div className="search-control"><Search size={18} aria-hidden="true" /><TextInput value={search} onChange={(event) => setSearch(event.target.value)} name="search" placeholder={t('jobSearchPlaceholder')} /></div></Field>
      <Field label={t('categoryLabel')}>
        <SelectInput
          name="categoryId"
          value={selectedCategoryId}
          onChange={(event) => {
            setSelectedCategoryId(event.target.value)
            setSelectedSkillId('')
          }}
        >
          <option value="">{t('allCategories')}</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </SelectInput>
      </Field>
      <Field label={t('opportunityTypeLabel')}><SelectInput name="type" defaultValue={query.type ?? ''}><option value="">{t('allOptions')}</option><option value="job">{t('typeJob')}</option><option value="internship">{t('typeInternship')}</option></SelectInput></Field>
      <Field label={t('workModeLabel')}><SelectInput name="workMode" defaultValue={query.workMode ?? ''}><option value="">{t('allOptions')}</option><option value="onSite">{t('workModeOnSite')}</option><option value="hybrid">{t('workModeHybrid')}</option><option value="remote">{t('workModeRemote')}</option></SelectInput></Field>
      <Field label={t('skillLabel')}>
        <SelectInput
          name="skillId"
          value={selectedSkillId}
          onChange={(event) => setSelectedSkillId(event.target.value)}
        >
          <option value="">{t('allSkills')}</option>
          {filteredSkills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
        </SelectInput>
      </Field>
      <Field label={t('locationLabel')}><TextInput name="location" defaultValue={query.location ?? ''} placeholder={t('locationPlaceholder')} /></Field>
      <div className="search-actions"><Button type="submit"><Search size={16} /> {t('search')}</Button><button className="text-link" type="button" onClick={clearFilters}>{t('clear')}</button></div>
    </form>
    <div className="results-heading"><h2>{t('searchResultsHeading')}</h2>{!isPending && !isError && <span>{t('opportunityCount', { count: data.totalCount })}</span>}</div>
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <><JobList jobs={data.items} /><Pagination page={data.page} pageSize={data.pageSize} total={data.totalCount} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next) }} /></> : <EmptyState title={t('noFilterResultsTitle')} body={t('noFilterResultsBody')} action={<button className="button button-secondary" onClick={clearFilters}>{t('clear')}</button>} />}
  </main>
}

function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const { t } = useLanguage()
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (lastPage < 2) return null
  return <nav className="pagination-row" aria-label={t('paginationLabel')}><button className="button button-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t('previous')}</button><span>{t('pageOf', { page, total: lastPage })}</span><button className="button button-secondary" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>{t('next')}</button></nav>
}

export function JobList({ jobs, onRemoveSaved }: { jobs: JobSummary[]; onRemoveSaved?: (jobId: string) => void }) {
  const { t, locale } = useLanguage()
  return <div className="job-list">{jobs.map((job) => <article className="job-row" key={job.id}>
    <div className="job-main"><span className="job-company"><Building2 size={15} />{job.companyName}</span><h3><Link to={`/jobs/${job.id}`}>{job.title}</Link></h3><div className="job-facts"><span><MapPin size={15} />{job.location}</span><span><BriefcaseBusiness size={15} />{job.type === 'internship' ? t('typeInternship') : t('typeJob')} · {job.workMode === 'remote' ? t('workModeRemote') : job.workMode === 'hybrid' ? t('workModeHybrid') : t('workModeOnSite')}</span><span><CalendarDays size={15} />{t('closingAtLabel')} {formatDate(job.closingAt, locale)}</span></div>{job.skills.length > 0 && <div className="skill-tags">{job.skills.slice(0, 5).map((skill) => <span key={skill}>{skill}</span>)}</div>}</div>
    <div className="job-aside"><span>{formatMoney(job.minimumSalary, job.maximumSalary, job.currency, locale)}</span><div className="job-aside-actions"><SaveJobButton jobId={job.id} isSaved={job.isSaved} onRemoved={() => onRemoveSaved?.(job.id)} /><Link className="text-link" to={`/jobs/${job.id}`}>{t('viewDetails')} <DirectionalArrow size={15} /></Link></div></div>
  </article>)}</div>
}

export function JobDetailsPage() {
  const { jobId = '' } = useParams()
  const { user } = useAuth()
  const { t, locale, direction } = useLanguage()
  const queryClient = useQueryClient()
  const { data: job, isPending, isError, error, refetch } = useQuery({ queryKey: ['job', jobId, user?.id ?? 'public'], queryFn: () => jobsApi.get(jobId), enabled: Boolean(jobId) })
  const { data: resumes = [] } = useQuery({ queryKey: ['seeker-resumes'], queryFn: seekerApi.resumes, enabled: user?.roles.includes('JobSeeker') === true })
  const [resumeId, setResumeId] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [success, setSuccess] = useState(false)
  const apply = useMutation({ mutationFn: () => seekerApi.apply(jobId, resumeId || null, coverLetter.trim() || null), onSuccess: async () => { setSuccess(true); await queryClient.invalidateQueries({ queryKey: ['seeker-applications'] }) } })
  if (isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  return <main className="content-wrap detail-wrap"><Link className="back-link" to="/jobs"><DirectionalArrow size={16} /> {t('backToJobs')}</Link>
    <section className="job-detail-head"><span className="job-company"><Building2 size={16} />{job.companyName}</span><h1>{job.title}</h1><div className="job-facts"><span><MapPin size={16} />{job.location}</span><span><BriefcaseBusiness size={16} />{job.categoryName}</span><span><CalendarDays size={16} />{t('closingAtLabel')} {formatDate(job.closingAt, locale)}</span></div><div className="detail-head-actions"><div className="detail-salary">{formatMoney(job.minimumSalary, job.maximumSalary, job.currency, locale)}</div><SaveJobButton jobId={job.id} isSaved={job.isSaved} /></div></section>
    <div className="detail-layout"><article className="detail-copy"><h2>{t('aboutOpportunity')}</h2><p className="preserve-lines">{job.description}</p><h2>{t('requiredSkills')}</h2>{job.skills.length ? <div className="skill-tags">{job.skills.map((skill) => <span key={skill}>{skill}</span>)}</div> : <p>{t('noRequiredSkills')}</p>}<h2>{t('aboutEmployer')}</h2><p>{job.companyName} · {job.industry}</p><p>{job.companyLocation}</p>{job.companyWebsite && <a href={job.companyWebsite} target="_blank" rel="noreferrer">{t('visitEmployerWebsite')} {direction === 'rtl' ? <ArrowUpLeft size={14} /> : <ArrowUpRight size={14} />}</a>}</article>
      <aside className="apply-panel"><h2>{t('applyForOpportunity')}</h2><p>{t('applyNote')}</p>{success ? <Notice>{t('applySuccess')}</Notice> : user?.roles.includes('JobSeeker') ? <div className="apply-form">
        {resumes.length > 0 && <Field label={t('attachedResume')}><SelectInput value={resumeId} onChange={(event) => setResumeId(event.target.value)}><option value="">{t('useDefaultResume')}</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}{resume.isDefault ? ` ${t('defaultTag')}` : ''}</option>)}</SelectInput></Field>}
        <Field label={t('coverLetterLabel')}><TextArea rows={5} maxLength={2000} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} placeholder={t('coverLetterPlaceholder')} /></Field><InlineError error={apply.error} /><Button busy={apply.isPending} onClick={() => apply.mutate()}>{t('submitApplication')}</Button>
      </div> : <><p>{t('signInAsSeekerToApply')}</p><Link className="button button-primary" to={user ? homeFor(user.roles[0]) : `/login?returnTo=/jobs/${job.id}`}>{user ? t('backToAccount') : t('signIn')}</Link></>}</aside>
    </div>
  </main>
}
