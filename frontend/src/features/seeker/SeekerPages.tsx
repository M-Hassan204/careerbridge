import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Download, FileText, Pencil, Plus, Sparkles, Trash2, UserRound, Users } from 'lucide-react'
import { jobsApi } from '@/api/jobs'
import { seekerApi } from '@/api/seeker'
import type { ProfileUpdate, ResumeContent, ResumeRequest, UserSkillRequest } from '@/api/contracts'
import { profileSchema, educationSchema, experienceSchema, projectSchema, resumeSchema } from '@/features/forms/schemas'
import { useAuth } from '@/features/auth/useAuth'
import { Button, DirectionalArrow, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextArea, TextInput } from '@/components/ui'
import { JobList, JourneyPath } from '@/features/jobs/PublicJobs'
import { SaveJobButton } from '@/components/SaveJobButton'
import { formatDate, saveBlob } from '@/lib/format'
import { useLanguage } from '@/i18n/useLanguage'

const profileKey = ['seeker-profile'] as const
const educationKey = ['seeker-education'] as const
const experienceKey = ['seeker-experience'] as const
const projectsKey = ['seeker-projects'] as const
const skillsKey = ['seeker-skills'] as const
const applicationsKey = ['seeker-applications'] as const
const resumesKey = ['seeker-resumes'] as const
const savedJobsKey = ['seeker-saved-jobs'] as const

export function SeekerDashboard() {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const profile = useQuery({ queryKey: profileKey, queryFn: seekerApi.profile })
  const applications = useQuery({ queryKey: applicationsKey, queryFn: seekerApi.applications })
  const skills = useQuery({ queryKey: skillsKey, queryFn: seekerApi.skills })
  const latest = applications.data?.slice(0, 3) ?? []
  const complete = profile.data ? [profile.data.headline, profile.data.summary, profile.data.location].filter(Boolean).length : 0
  const step = applications.data?.length ? 3 : skills.data?.length ? 1 : complete > 0 ? 1 : 0
  return <main className="content-wrap">
    <PageTitle title={t('seekerGreeting', { name: user?.firstName ?? '' })} description={t('seekerDashboardDesc')} action={<Link className="button button-primary" to="/jobs">{t('exploreJobs')} <DirectionalArrow size={16} /></Link>} />
    <section className="journey-section dashboard-journey"><div className="section-heading"><div><h2>{t('yourJourney')}</h2><p>{t('yourJourneyDesc')}</p></div><Link className="text-link" to="/seeker/profile">{t('completeProfile')} <DirectionalArrow size={15} /></Link></div><JourneyPath active={step} /></section>
    <div className="dashboard-columns"><section><div className="section-heading"><div><h2>{t('latestApplications')}</h2><p>{t('latestApplicationsDesc')}</p></div><Link className="text-link" to="/seeker/applications">{t('allApplications')} <DirectionalArrow size={15} /></Link></div>
      {applications.isPending ? <Loading /> : applications.isError ? <ErrorState error={applications.error} onRetry={() => void applications.refetch()} /> : latest.length ? <div className="application-list">{latest.map((item) => <div className="application-row" key={item.id}><div><Link className="row-title" to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link><p>{item.companyName} · {t('appliedOn', { date: formatDate(item.appliedAt, locale) })}</p></div><StatusBadge value={item.status} /></div>)}</div> : <EmptyState title={t('noApplicationsYetTitle')} body={t('noApplicationsYetBody')} action={<Link className="button button-secondary" to="/jobs">{t('browseJobs')}</Link>} />}</section>
      <aside className="dashboard-aside"><h2>{t('quickLinks')}</h2><Link to="/seeker/profile"><UserRound size={17} /> {t('quickUpdateProfile')}</Link><Link to="/seeker/recommendations"><Sparkles size={17} /> {t('quickMatchingJobs')}</Link><Link to="/seeker/saved-jobs"><Bookmark size={17} /> {t('quickSavedJobs')}</Link><Link to="/seeker/referrals"><Users size={17} /> {t('quickReferrals')}</Link><Link to="/seeker/resumes"><FileText size={17} /> {t('quickResumes')}</Link></aside></div>
  </main>
}

export function SeekerSavedJobs() {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const [page, setPage] = useState(1)
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: [...savedJobsKey, user?.id, page], queryFn: () => seekerApi.savedJobs(page, 12) })
  const client = useQueryClient()
  const removeUnavailable = useMutation({ mutationFn: seekerApi.removeSavedJob, onSuccess: async () => { await client.invalidateQueries({ queryKey: savedJobsKey }) } })
  const pageCount = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1

  if (isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>

  const available = data.items.flatMap((item) => item.job ? [item.job] : [])
  const unavailable = data.items.filter((item) => !item.isAvailable)
  return <main className="content-wrap saved-jobs-page">
    <PageTitle title={t('savedJobsTitle')} description={t('savedJobsDesc')} action={<Link className="button button-secondary" to="/jobs">{t('exploreMoreJobs')} <DirectionalArrow size={16} /></Link>} />
    {!data.totalCount ? <EmptyState title={t('savedEmptyTitle')} body={t('savedEmptyBody')} action={<Link className="button button-primary" to="/jobs">{t('browseJobs')}</Link>} /> : <>
      {available.length > 0 && <section><div className="results-heading"><h2>{t('availableToApply')}</h2><span>{t('countInPage', { count: available.length })}</span></div><JobList jobs={available} onRemoveSaved={() => {
        if (data.totalCount <= (page - 1) * data.pageSize + 1) setPage((current) => Math.max(1, current - 1))
      }} /></section>}
      {unavailable.length > 0 && <section className="saved-unavailable-section"><div className="results-heading"><h2>{t('noLongerAvailable')}</h2><span>{t('canRemoveFromList')}</span></div><div className="saved-unavailable-list">{unavailable.map((item) => <article className="saved-unavailable-row" key={item.jobId}>
        <div><strong>{t('jobUnavailableTitle')}</strong><p>{t('jobUnavailableBody')}</p><small>{t('savedAt', { date: formatDate(item.savedAt, locale) })}</small></div>
        <button className="text-link text-danger" type="button" disabled={removeUnavailable.isPending} onClick={() => removeUnavailable.mutate(item.jobId, { onSuccess: () => {
          if (data.totalCount <= (page - 1) * data.pageSize + 1) setPage((current) => Math.max(1, current - 1))
        } })}>{t('remove')}</button>
      </article>)}</div><InlineError error={removeUnavailable.error} /></section>}
      {pageCount > 1 && <nav className="pagination-row" aria-label={t('savedPaginationLabel')}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>{t('previous')}</Button><span>{t('pageOf', { page, total: pageCount })}</span><Button variant="secondary" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>{t('next')}</Button></nav>}
    </>}
  </main>
}

export function SeekerProfile() {
  const { hash } = useLocation()
  const { t, locale } = useLanguage()
  const client = useQueryClient()
  const profile = useQuery({ queryKey: profileKey, queryFn: seekerApi.profile })
  const education = useQuery({ queryKey: educationKey, queryFn: seekerApi.education })
  const experience = useQuery({ queryKey: experienceKey, queryFn: seekerApi.experience })
  const skills = useQuery({ queryKey: skillsKey, queryFn: seekerApi.skills })
  const projects = useQuery({ queryKey: projectsKey, queryFn: seekerApi.projects })
  const addProject = useMutation({ mutationFn: seekerApi.addProject, onSuccess: async () => { await client.invalidateQueries({ queryKey: projectsKey }) } })
  const updateProject = useMutation({ mutationFn: ({ id, data }: { id: string; data: Parameters<typeof seekerApi.addProject>[0] }) => seekerApi.updateProject(id, data), onSuccess: async () => { await client.invalidateQueries({ queryKey: projectsKey }) } })
  const deleteProject = useMutation({ mutationFn: seekerApi.deleteProject, onSuccess: async () => { await client.invalidateQueries({ queryKey: projectsKey } ) } })
  const [editingProject, setEditingProject] = useState('')
  const [projectError, setProjectError] = useState<unknown>(null)
  const universities = useQuery({ queryKey: ['public-universities'], queryFn: jobsApi.universities })
  const catalog = useQuery({ queryKey: ['public-skills'], queryFn: () => jobsApi.skills() })
  const [profileSaved, setProfileSaved] = useState(false)
  const profileMutation = useMutation({ mutationFn: (data: ProfileUpdate) => seekerApi.updateProfile(data), onSuccess: async () => { setProfileSaved(true); await client.invalidateQueries({ queryKey: profileKey }) } })
  const addEducation = useMutation({ mutationFn: seekerApi.addEducation, onSuccess: async () => { await client.invalidateQueries({ queryKey: educationKey }) } })
  const updateEducation = useMutation({ mutationFn: ({ id, data }: { id: string; data: Parameters<typeof seekerApi.addEducation>[0] }) => seekerApi.updateEducation(id, data), onSuccess: async () => { await client.invalidateQueries({ queryKey: educationKey }) } })
  const addExperience = useMutation({ mutationFn: seekerApi.addExperience, onSuccess: async () => { await client.invalidateQueries({ queryKey: experienceKey }) } })
  const updateExperience = useMutation({ mutationFn: ({ id, data }: { id: string; data: Parameters<typeof seekerApi.addExperience>[0] }) => seekerApi.updateExperience(id, data), onSuccess: async () => { await client.invalidateQueries({ queryKey: experienceKey }) } })
  const deleteEducation = useMutation({ mutationFn: seekerApi.deleteEducation, onSuccess: async () => { await client.invalidateQueries({ queryKey: educationKey }) } })
  const deleteExperience = useMutation({ mutationFn: seekerApi.deleteExperience, onSuccess: async () => { await client.invalidateQueries({ queryKey: experienceKey }) } })
  const replaceSkills = useMutation({ mutationFn: seekerApi.replaceSkills, onSuccess: async () => { await client.invalidateQueries({ queryKey: skillsKey }) } })
  const [selectedSkill, setSelectedSkill] = useState('')
  const [editingEducation, setEditingEducation] = useState('')
  const [editingExperience, setEditingExperience] = useState('')
  const [proficiency, setProficiency] = useState<UserSkillRequest['proficiency']>('beginner')
  const [years, setYears] = useState('0')
  const [profileError, setProfileError] = useState<unknown>(null)
  const [educationError, setEducationError] = useState<unknown>(null)
  const [experienceError, setExperienceError] = useState<unknown>(null)
  const [skillError, setSkillError] = useState<unknown>(null)
  const ready = Boolean(profile.data) && !education.isPending && !experience.isPending && !skills.isPending

  useEffect(() => {
    if (hash === '#skills' && ready) document.getElementById('skills')?.scrollIntoView({ block: 'start' })
  }, [hash, ready])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProfileError(null); setProfileSaved(false)
    const values = new FormData(event.currentTarget)
    const universityId = String(values.get('universityId') ?? '') || null
    const universityStudentId = String(values.get('universityStudentId') ?? '').trim() || null
    const consent = Boolean(universityId) && values.get('consent') === 'on'
    const referralConsent = Boolean(universityId) && values.get('referralConsent') === 'on'
    const parsed = profileSchema.safeParse({ headline: String(values.get('headline') ?? '') || null, summary: String(values.get('summary') ?? '') || null, location: String(values.get('location') ?? '') || null, universityId, universityStudentId, universityRecommendationsConsent: consent, universityReferralConsent: referralConsent })
    if (!parsed.success) {
      const missingUniversityId = parsed.error.issues.some((issue) => issue.path.includes('universityStudentId'))
      setProfileError(new Error(missingUniversityId ? t('universityStudentIdRequired') : t('profileValidationError')))
      return
    }
    profileMutation.mutate(parsed.data)
  }

  async function submitEducation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setEducationError(null)
    const formElement = event.currentTarget
    const values = new FormData(formElement)
    const parsed = educationSchema.safeParse({ institution: values.get('institution'), degree: values.get('degree'), fieldOfStudy: values.get('fieldOfStudy'), startDate: values.get('startDate'), endDate: String(values.get('endDate') ?? '') || null })
    if (!parsed.success) { setEducationError(new Error(t('educationValidationError'))); return }
    if (editingEducation) updateEducation.mutate({ id: editingEducation, data: parsed.data }, { onSuccess: () => { formElement.reset(); setEditingEducation('') } })
    else addEducation.mutate(parsed.data, { onSuccess: () => formElement.reset() })
  }

  async function submitExperience(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setExperienceError(null)
    const formElement = event.currentTarget
    const values = new FormData(formElement)
    const current = values.get('isCurrent') === 'on'
    const parsed = experienceSchema.safeParse({ employerName: values.get('employerName'), jobTitle: values.get('jobTitle'), description: values.get('description'), startDate: values.get('startDate'), endDate: current ? null : String(values.get('endDate') ?? '') || null, isCurrent: current })
    if (!parsed.success) { setExperienceError(new Error(t('experienceValidationError'))); return }
    if (editingExperience) updateExperience.mutate({ id: editingExperience, data: parsed.data }, { onSuccess: () => { formElement.reset(); setEditingExperience('') } })
    else addExperience.mutate(parsed.data, { onSuccess: () => formElement.reset() })
  }

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProjectError(null)
    const formElement = event.currentTarget
    const values = new FormData(formElement)
    const parsed = projectSchema.safeParse({ title: values.get('title'), description: values.get('description'), url: String(values.get('url') ?? '').trim() })
    if (!parsed.success) { setProjectError(new Error('أكمل اسم المشروع ووصفه، وتأكد أن الرابط يبدأ بـ https://')); return }
    if (editingProject) updateProject.mutate({ id: editingProject, data: parsed.data }, { onSuccess: () => { formElement.reset(); setEditingProject('') } })
    else addProject.mutate(parsed.data, { onSuccess: () => formElement.reset() })
  }

  async function addSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSkillError(null)
    if (!selectedSkill || skills.data?.some((item) => item.skillId === selectedSkill)) return
    const next: UserSkillRequest[] = [...(skills.data ?? []).map(({ skillId, proficiency: level, yearsOfExperience }) => ({ skillId, proficiency: level, yearsOfExperience })), { skillId: selectedSkill, proficiency, yearsOfExperience: Number(years) }]
    replaceSkills.mutate(next, { onSuccess: () => setSelectedSkill(''), onError: setSkillError })
  }

  async function removeSkill(skillId: string) {
    const next = (skills.data ?? []).filter((item) => item.skillId !== skillId).map(({ skillId: id, proficiency: level, yearsOfExperience }) => ({ skillId: id, proficiency: level, yearsOfExperience }))
    replaceSkills.mutate(next, { onError: setSkillError })
  }

  if (!ready && profile.isPending) return <main className="content-wrap"><Loading /></main>
  if (profile.isError) return <main className="content-wrap"><ErrorState error={profile.error} onRetry={() => void profile.refetch()} /></main>
  const item = profile.data
  if (!item) return <main className="content-wrap"><Loading /></main>
  const educationEdit = education.data?.find((entry) => entry.id === editingEducation)
  const experienceEdit = experience.data?.find((entry) => entry.id === editingExperience)
  const projectEdit = projects.data?.find((entry) => entry.id === editingProject)
  return <main className="content-wrap"><PageTitle title={t('profileTitle')} description={t('profileDesc')} />
    <section className="form-section"><h2>{t('professionalDetails')}</h2><p>{t('professionalDetailsNote')}</p><form className="stack-form" onSubmit={(event) => void saveProfile(event)}>
      <div className="two-col-form"><Field label={t('headlineLabel')}><TextInput name="headline" defaultValue={item.headline ?? ''} maxLength={120} placeholder={t('headlinePlaceholder')} /></Field><Field label={t('locationLabel')}><TextInput name="location" defaultValue={item.location ?? ''} maxLength={120} placeholder={t('cityPlaceholder')} /></Field></div>
      <Field label={t('summaryLabel')}><TextArea name="summary" defaultValue={item.summary ?? ''} rows={4} maxLength={2000} placeholder={t('summaryPlaceholder')} /></Field>
      <div className="university-link-settings"><Field label={t('universityLabel')} hint={t('universityHint')}><SelectInput name="universityId" defaultValue={item.universityId ?? ''}><option value="">{t('noUniversityLink')}</option>{universities.data?.filter((university) => university.isActive).map((university) => <option key={university.id} value={university.id}>{university.name}</option>)}</SelectInput></Field>
        <Field label={t('universityStudentIdLabel')} hint={t('universityStudentIdHint')}><TextInput name="universityStudentId" defaultValue={item.universityStudentId ?? ''} maxLength={80} autoComplete="off" dir="auto" placeholder={t('universityStudentIdPlaceholder')} /></Field>
        <div className="university-consents"><label className="consent-field"><input type="checkbox" name="consent" defaultChecked={item.universityRecommendationsConsent} /><span>{t('universityConsentText')}</span></label><label className="consent-field"><input type="checkbox" name="referralConsent" defaultChecked={item.universityReferralConsent} /><span>{t('universityReferralConsentText')}</span></label>
        </div></div>
      {item.universityId && <div className="university-affiliation-state"><StatusBadge value={item.universityAffiliationStatus} /><span>{item.universityAffiliationStatus === 'pending' ? t('affiliationPendingHint') : item.universityAffiliationStatus === 'rejected' ? item.universityReviewNote ?? t('affiliationRejectedHint') : item.universityAffiliationStatus === 'approved' ? t('affiliationApprovedHint', { name: item.universityName ?? '' }) : t('affiliationDefaultHint')}</span></div>}
      <InlineError error={profileError ?? profileMutation.error} />{profileSaved && <Notice>{t('profileSavedNotice')}</Notice>}<Button busy={profileMutation.isPending}>{t('saveProfileButton')}</Button>
    </form></section>
    <div className="profile-sections"><section className="form-section"><h2>{t('educationTitle')}</h2>{education.isPending ? <Loading /> : education.isError ? <ErrorState error={education.error} onRetry={() => void education.refetch()} /> : education.data?.length ? <div className="record-list">{education.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.degree} · {entry.fieldOfStudy}</strong><p>{entry.institution} · {formatDate(entry.startDate, locale)} – {formatDate(entry.endDate, locale)}</p></div><div className="record-actions"><button className="icon-button" aria-label={t('editItemAria', { name: entry.institution })} onClick={() => setEditingEducation(entry.id)}><Pencil size={16} /></button><button className="icon-button danger-icon" aria-label={t('deleteItemAria', { name: entry.institution })} onClick={() => { if (window.confirm(t('confirmDeleteEducation'))) deleteEducation.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">{t('noEducationYet')}</p>}
      <form className="compact-form" key={editingEducation || 'new-education'} onSubmit={(event) => void submitEducation(event)}><div className="two-col-form"><Field label={t('institutionLabel')}><TextInput name="institution" defaultValue={educationEdit?.institution} required maxLength={160} /></Field><Field label={t('degreeLabel')}><TextInput name="degree" defaultValue={educationEdit?.degree} required maxLength={120} placeholder={t('degreePlaceholder')} /></Field><Field label={t('fieldOfStudyLabel')}><TextInput name="fieldOfStudy" defaultValue={educationEdit?.fieldOfStudy} required maxLength={120} /></Field><Field label={t('fromDate')}><TextInput type="date" name="startDate" defaultValue={educationEdit?.startDate} required /></Field><Field label={t('toDateOptional')}><TextInput type="date" name="endDate" defaultValue={educationEdit?.endDate ?? ''} /></Field></div><InlineError error={educationError ?? addEducation.error ?? updateEducation.error} /><div className="form-buttons"><Button variant="secondary" busy={addEducation.isPending || updateEducation.isPending}>{editingEducation ? t('saveEducation') : <><Plus size={16} /> {t('addEducation')}</>}</Button>{editingEducation && <Button type="button" variant="quiet" onClick={() => setEditingEducation('')}>{t('cancelEdit')}</Button>}</div></form>
    </section>
    <section className="form-section"><h2>{t('experienceTitle')}</h2>{experience.isPending ? <Loading /> : experience.isError ? <ErrorState error={experience.error} onRetry={() => void experience.refetch()} /> : experience.data?.length ? <div className="record-list">{experience.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.jobTitle} · {entry.employerName}</strong><p>{formatDate(entry.startDate, locale)} – {entry.isCurrent ? t('untilNow') : formatDate(entry.endDate, locale)}</p><p>{entry.description}</p></div><div className="record-actions"><button className="icon-button" aria-label={t('editItemAria', { name: entry.jobTitle })} onClick={() => setEditingExperience(entry.id)}><Pencil size={16} /></button><button className="icon-button danger-icon" aria-label={t('deleteItemAria', { name: entry.jobTitle })} onClick={() => { if (window.confirm(t('confirmDeleteExperience'))) deleteExperience.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">{t('noExperienceYet')}</p>}
      <form className="compact-form" key={editingExperience || 'new-experience'} onSubmit={(event) => void submitExperience(event)}><div className="two-col-form"><Field label={t('employerLabel')}><TextInput name="employerName" defaultValue={experienceEdit?.employerName} required maxLength={160} /></Field><Field label={t('jobTitleLabel')}><TextInput name="jobTitle" defaultValue={experienceEdit?.jobTitle} required maxLength={120} /></Field><Field label={t('fromDate')}><TextInput type="date" name="startDate" defaultValue={experienceEdit?.startDate} required /></Field><Field label={t('toDate')}><TextInput type="date" name="endDate" defaultValue={experienceEdit?.endDate ?? ''} /></Field></div><Field label={t('tasksAndAchievements')}><TextArea name="description" defaultValue={experienceEdit?.description} rows={3} maxLength={2000} required /></Field><label className="consent-field"><input type="checkbox" name="isCurrent" defaultChecked={experienceEdit?.isCurrent ?? false} /><span>{t('currentlyWorkingHere')}</span></label><InlineError error={experienceError ?? addExperience.error ?? updateExperience.error} /><div className="form-buttons"><Button variant="secondary" busy={addExperience.isPending || updateExperience.isPending}>{editingExperience ? t('saveExperience') : <><Plus size={16} /> {t('addExperience')}</>}</Button>{editingExperience && <Button type="button" variant="quiet" onClick={() => setEditingExperience('')}>{t('cancelEdit')}</Button>}</div></form>
    </section></div>
    <section id="projects" className="form-section"><h2>المشاريع</h2><p>أضف مشاريعك الدراسية أو الشخصية. تظهر للشركة عندما تفتح ملفك من طلب التقديم.</p>{projects.isPending ? <Loading /> : projects.isError ? <ErrorState error={projects.error} onRetry={() => void projects.refetch()} /> : projects.data?.length ? <div className="record-list">{projects.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.description}</p>{entry.url && <a href={entry.url} target="_blank" rel="noopener noreferrer" dir="ltr">{entry.url}</a>}</div><div className="record-actions"><button type="button" className="icon-button" aria-label={`تعديل ${entry.title}`} onClick={() => setEditingProject(entry.id)}><Pencil size={16} /></button><button type="button" className="icon-button danger-icon" aria-label={`حذف ${entry.title}`} onClick={() => { if (window.confirm('حذف المشروع؟')) deleteProject.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">لم تضف مشاريع بعد.</p>}
      <form className="compact-form" key={editingProject || 'new-project'} onSubmit={(event) => void submitProject(event)}><div className="two-col-form"><Field label="اسم المشروع"><TextInput name="title" defaultValue={projectEdit?.title} required maxLength={160} /></Field><Field label="رابط المشروع (اختياري)"><TextInput type="url" name="url" defaultValue={projectEdit?.url ?? ''} dir="ltr" maxLength={300} placeholder="https://github.com/..." /></Field></div><Field label="وصف المشروع"><TextArea name="description" defaultValue={projectEdit?.description} rows={3} maxLength={2000} required /></Field><InlineError error={projectError ?? addProject.error ?? updateProject.error ?? deleteProject.error} /><div className="form-buttons"><Button variant="secondary" busy={addProject.isPending || updateProject.isPending}>{editingProject ? 'حفظ المشروع' : <><Plus size={16} /> إضافة مشروع</>}</Button>{editingProject && <Button type="button" variant="quiet" onClick={() => setEditingProject('')}>إلغاء التعديل</Button>}</div></form>
    </section>
    <section id="skills" className="form-section"><h2>{t('mySkillsTitle')}</h2><p>{t('mySkillsDesc')}</p>{skills.data?.length ? <div className="skill-records">{skills.data.map((skill) => <div className="skill-record" key={skill.skillId}><div><strong>{skill.name}</strong><span>{skill.proficiency === 'beginner' ? t('proficiencyBeginner') : skill.proficiency === 'intermediate' ? t('proficiencyIntermediate') : skill.proficiency === 'advanced' ? t('proficiencyAdvanced') : t('proficiencyExpert')} · {t('yearsCount', { years: skill.yearsOfExperience })}</span></div><button className="icon-button danger-icon" aria-label={t('deleteSkillAria', { name: skill.name })} onClick={() => void removeSkill(skill.skillId)}><Trash2 size={16} /></button></div>)}</div> : <p className="muted-copy">{t('noSkillsYet')}</p>}
      <form className="skill-form" onSubmit={(event) => void addSkill(event)}><Field label={t('skillLabel')}><SelectInput value={selectedSkill} onChange={(event) => setSelectedSkill(event.target.value)} required><option value="">{t('chooseSkill')}</option>{catalog.data?.filter((skill) => !skills.data?.some((entry) => entry.skillId === skill.id)).map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}</SelectInput></Field><Field label={t('proficiencyLevel')}><SelectInput value={proficiency} onChange={(event) => setProficiency(event.target.value as typeof proficiency)}><option value="beginner">{t('proficiencyBeginner')}</option><option value="intermediate">{t('proficiencyIntermediate')}</option><option value="advanced">{t('proficiencyAdvanced')}</option><option value="expert">{t('proficiencyExpert')}</option></SelectInput></Field><Field label={t('yearsOfExperience')}><TextInput type="number" min="0" max="60" step="0.5" value={years} onChange={(event) => setYears(event.target.value)} required /></Field><Button type="submit" variant="secondary" busy={replaceSkills.isPending}><Plus size={16} /> {t('addSkill')}</Button></form><InlineError error={skillError ?? replaceSkills.error} />
    </section>
  </main>
}

export function SeekerApplications() {
  const client = useQueryClient()
  const { t, locale } = useLanguage()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: applicationsKey, queryFn: seekerApi.applications })
  const withdraw = useMutation({ mutationFn: seekerApi.withdraw, onSuccess: async () => { await client.invalidateQueries({ queryKey: applicationsKey }) } })
  return <main className="content-wrap"><PageTitle title={t('myApplicationsTitle')} description={t('myApplicationsDesc')} />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.length ? <div className="application-list application-list-full">{data.map((item) => <article className="application-row" key={item.id}><div><Link className="row-title" to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link><p>{item.companyName} · {t('sentOn', { date: formatDate(item.appliedAt, locale) })}</p><div className="application-timeline"><span className="timeline-active">{t('timelineSubmitted')}</span><i /><span className={item.status === 'underReview' || item.status === 'accepted' || item.status === 'rejected' ? 'timeline-active' : ''}>{t('timelineReview')}</span><i /><span className={item.status === 'accepted' || item.status === 'rejected' ? 'timeline-active' : ''}>{item.status === 'accepted' ? t('timelineAccepted') : item.status === 'rejected' ? t('timelineRejected') : t('timelineFinalDecision')}</span></div></div><div className="row-actions"><StatusBadge value={item.status} />{['submitted', 'underReview'].includes(item.status) && <Button variant="quiet" onClick={() => { if (window.confirm(t('confirmWithdraw'))) withdraw.mutate(item.id) }}>{t('withdrawApplication')}</Button>}</div></article>)}</div> : <EmptyState title={t('noApplicationsTitle')} body={t('noApplicationsBody')} action={<Link className="button button-primary" to="/jobs">{t('discoverJobs')}</Link>} />}
    <InlineError error={withdraw.error} />
  </main>
}

export function SeekerRecommendations() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['seeker-recommendations', user?.id], queryFn: jobsApi.skillRecommendations })
  return <main className="content-wrap"><PageTitle title={t('recommendationsTitle')} description={t('recommendationsDesc')} />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.length ? <div className="recommendation-list">{data.map((item) => <article className="recommendation-row" key={item.job.id}><div className="recommendation-score">{item.score === null ? <span>—</span> : <><strong>{item.score}%</strong><small>{t('skillMatchLabel')}</small></>}</div><div className="recommendation-body"><span className="job-company">{item.job.companyName} · {item.job.location}</span><h2><Link to={`/jobs/${item.job.id}`}>{item.job.title}</Link></h2><p>{item.score === null ? t('noSkillScoreText') : t('skillMatchSummary', { matched: item.matchedSkills.length, total: item.matchedSkills.length + item.missingSkills.length })}</p>{item.matchedSkills.length > 0 && <div className="skill-tags"><span className="tag-label">{t('matchedTagLabel')}</span>{item.matchedSkills.map((skill) => <span className="tag-good" key={skill}>{skill}</span>)}</div>}{item.missingSkills.length > 0 && <div className="skill-tags"><span className="tag-label">{t('missingTagLabel')}</span>{item.missingSkills.map((skill) => <span key={skill}>{skill}</span>)}</div>}<div className="recommendation-footer"><Link className="text-link" to={`/jobs/${item.job.id}`}>{t('viewOpportunity')} <DirectionalArrow size={15} /></Link><SaveJobButton jobId={item.job.id} isSaved={item.job.isSaved} /></div></div></article>)}</div> : <EmptyState title={t('noRecommendationsTitle')} body={t('noRecommendationsBody')} action={<Link className="button button-secondary" to="/seeker/profile">{t('addSkillsCta')}</Link>} />}
  </main>
}

export function SeekerReferrals() {
  const client = useQueryClient()
  const { t, locale } = useLanguage()
  const [resumeByReferral, setResumeByReferral] = useState<Record<string, string>>({})
  const referrals = useQuery({ queryKey: ['seeker-university-referrals'], queryFn: seekerApi.universityReferrals })
  const resumes = useQuery({ queryKey: resumesKey, queryFn: seekerApi.resumes })
  const respond = useMutation({
    mutationFn: ({ id, accept, resumeId }: { id: string; accept: boolean; resumeId: string | null }) => seekerApi.respondToUniversityReferral(id, accept, resumeId),
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: ['seeker-university-referrals'] }), client.invalidateQueries({ queryKey: applicationsKey })]) },
  })

  return <main className="content-wrap"><PageTitle title={t('referralsTitle')} description={t('referralsDesc')} />
    {referrals.isPending ? <Loading /> : referrals.isError ? <ErrorState error={referrals.error} onRetry={() => void referrals.refetch()} /> : referrals.data.length ? <div className="university-referral-list">
      {referrals.data.map((item) => {
        const isActionable = item.status === 'pendingStudent'
        const defaultResume = resumes.data?.find((resume) => resume.isDefault)?.id ?? ''
        const selectedResume = resumeByReferral[item.id] ?? defaultResume
        return <article className="university-referral-row" key={item.id}>
          <div className="university-referral-main"><span className="job-company">{t('referredYouTo', { university: item.universityName, company: item.companyName })}</span><h2><Link to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link></h2><p>{t('referralDate', { date: formatDate(item.sentAt, locale) })}</p>
            {item.recruiterReason && <p className="referral-note">{t('companyNote', { note: item.recruiterReason })}</p>}
            {!item.jobAvailable && isActionable && <p className="referral-note">{t('referralJobUnavailable')}</p>}
            {item.applicationId && <Link className="text-link" to="/seeker/applications">{t('viewApplication')} <DirectionalArrow size={15} /></Link>}
          </div>
          <div className="university-referral-actions"><StatusBadge value={item.status} />
            {isActionable && <><label className="referral-resume-field">{t('attachedResumeShort')} <SelectInput value={selectedResume} onChange={(event) => setResumeByReferral((current) => ({ ...current, [item.id]: event.target.value }))}><option value="">{t('continueWithoutResume')}</option>{resumes.data?.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}{resume.isDefault ? t('defaultDotSuffix') : ''}</option>)}</SelectInput></label>
              <Button disabled={!item.jobAvailable || respond.isPending || resumes.isPending} onClick={() => respond.mutate({ id: item.id, accept: true, resumeId: selectedResume || null })}>{t('acceptAndApply')}</Button>
              <Button variant="quiet" disabled={respond.isPending} onClick={() => { if (window.confirm(t('confirmDeclineReferral'))) respond.mutate({ id: item.id, accept: false, resumeId: null }) }}>{t('declineInvitation')}</Button></>}
          </div>
        </article>
      })}
    </div> : <EmptyState title={t('noReferralsTitle')} body={t('noReferralsBody')} action={<Link className="button button-secondary" to="/seeker/profile">{t('reviewUniversitySettings')}</Link>} />}
    {resumes.isError && <InlineError error={resumes.error} />}
    <InlineError error={respond.error} />
  </main>
}

type ResumeDraft = {
  title: string
  name: string
  email: string
  phone: string
  location: string
  linkedInUrl: string
  portfolioUrl: string
  targetRole: string
  fieldOfInterest: string
  experienceLevel: string
  keyStrengths: string
  summary: string
  education: Array<{ institution: string; degree: string; fieldOfStudy: string; period: string; gpa: string }>
  experience: Array<{ employer: string; jobTitle: string; employmentType: string; period: string; description: string; achievements: string }>
  projects: Array<{ name: string; role: string; technologies: string; link: string; description: string }>
  technicalSkills: string
  toolsAndTechnologies: string
  softSkills: string
  certifications: Array<{ name: string; issuer: string; issueDate: string; credentialUrl: string }>
  languages: Array<{ name: string; proficiency: string }>
}

const emptyDraft = (title: string): ResumeDraft => ({
  title, name: '', email: '', phone: '', location: '', linkedInUrl: '', portfolioUrl: '',
  targetRole: '', fieldOfInterest: '', experienceLevel: '', keyStrengths: '', summary: '',
  education: [], experience: [], projects: [], technicalSkills: '', toolsAndTechnologies: '', softSkills: '',
  certifications: [], languages: [],
})

function splitSkills(value: string): string[] {
  return value.split(/[،,]/).map((item) => item.trim()).filter(Boolean).slice(0, 50)
}

export function SeekerResumes() {
  const client = useQueryClient()
  const { t, locale } = useLanguage()
  const { data: resumes = [], isPending, isError, error, refetch } = useQuery({ queryKey: resumesKey, queryFn: seekerApi.resumes })
  const profile = useQuery({ queryKey: profileKey, queryFn: seekerApi.profile })
  const education = useQuery({ queryKey: educationKey, queryFn: seekerApi.education })
  const experience = useQuery({ queryKey: experienceKey, queryFn: seekerApi.experience })
  const skills = useQuery({ queryKey: skillsKey, queryFn: seekerApi.skills })
  const [selected, setSelected] = useState('')
  const [isCreatingNew, setIsCreatingNew] = useState(false)
  const [hydratedResumeId, setHydratedResumeId] = useState('')
  const [pdfLang, setPdfLang] = useState<'ar' | 'en'>(locale)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [draft, setDraft] = useState<ResumeDraft>(() => emptyDraft(t('defaultResumeTitle')))
  const [errorState, setErrorState] = useState<unknown>(null)
  const [saved, setSaved] = useState(false)
  const create = useMutation({ mutationFn: seekerApi.createResume, onSuccess: async (item) => { await client.invalidateQueries({ queryKey: resumesKey }); setIsCreatingNew(false); setSelected(item.id); setSaved(true) } })
  const update = useMutation({ mutationFn: ({ id, data }: { id: string; data: ResumeRequest }) => seekerApi.updateResume(id, data), onSuccess: async () => { await client.invalidateQueries({ queryKey: resumesKey }); setSaved(true) } })
  const setDefault = useMutation({ mutationFn: seekerApi.setDefaultResume, onSuccess: async () => { await client.invalidateQueries({ queryKey: resumesKey }) } })
  const remove = useMutation({ mutationFn: seekerApi.deleteResume, onSuccess: async () => { setSelected(''); setIsCreatingNew(false); await client.invalidateQueries({ queryKey: resumesKey }) } })
  const current = isCreatingNew ? undefined : (resumes.find((resume) => resume.id === selected) ?? resumes.find((resume) => resume.isDefault))
  const sep = locale === 'ar' ? '، ' : ', '

  function toDraftFromResume(item: typeof resumes[number]): ResumeDraft {
    const c = item.content
    const tech = c.technicalSkills?.length ? c.technicalSkills : c.skills
    return {
      title: item.title,
      name: c.name ?? '',
      email: c.email ?? '',
      phone: c.phone ?? '',
      location: c.location ?? '',
      linkedInUrl: c.linkedInUrl ?? '',
      portfolioUrl: c.portfolioUrl ?? '',
      targetRole: c.targetRole ?? '',
      fieldOfInterest: c.fieldOfInterest ?? '',
      experienceLevel: c.experienceLevel ?? '',
      keyStrengths: c.keyStrengths ?? '',
      summary: c.summary ?? '',
      education: (c.education ?? []).map((e) => ({ institution: e.institution, degree: e.degree, fieldOfStudy: e.fieldOfStudy, period: e.period, gpa: e.gpa ?? '' })),
      experience: (c.experience ?? []).map((e) => ({ employer: e.employer, jobTitle: e.jobTitle, employmentType: e.employmentType ?? '', period: e.period, description: e.description, achievements: e.achievements ?? '' })),
      projects: (c.projects ?? []).map((p) => ({ name: p.name, role: p.role ?? '', technologies: p.technologies ?? '', link: p.link ?? '', description: p.description ?? '' })),
      technicalSkills: (tech ?? []).join(sep),
      toolsAndTechnologies: (c.toolsAndTechnologies ?? []).join(sep),
      softSkills: (c.softSkills ?? []).join(sep),
      certifications: (c.certifications ?? []).map((cert) => ({ name: cert.name, issuer: cert.issuer ?? '', issueDate: cert.issueDate ?? '', credentialUrl: cert.credentialUrl ?? '' })),
      languages: (c.languages ?? []).map((lang) => ({ name: lang.name, proficiency: lang.proficiency ?? '' })),
    }
  }

  function newDraftFromProfile(): ResumeDraft {
    const person = profile.data
    return {
      ...emptyDraft(t('defaultResumeTitle')),
      name: person ? `${person.firstName} ${person.lastName}` : '',
      email: person?.email ?? '',
      phone: person?.phoneNumber ?? '',
      location: person?.location ?? '',
      targetRole: person?.headline ?? '',
      summary: person?.summary ?? '',
      education: (education.data ?? []).map((item) => ({ institution: item.institution, degree: item.degree, fieldOfStudy: item.fieldOfStudy, period: `${item.startDate} – ${item.endDate ?? t('untilNow')}`, gpa: '' })),
      experience: (experience.data ?? []).map((item) => ({ employer: item.employerName, jobTitle: item.jobTitle, employmentType: '', period: `${item.startDate} – ${item.isCurrent ? t('untilNow') : item.endDate ?? ''}`, description: item.description, achievements: '' })),
      technicalSkills: (skills.data ?? []).map((item) => item.name).join(sep),
    }
  }

  function makeEducationEntryKey(institution: string, degree: string, fieldOfStudy: string): string {
    return [institution, degree, fieldOfStudy].map((value) => value.trim().toLocaleLowerCase()).join('|')
  }

  function makeExperienceEntryKey(employer: string, jobTitle: string): string {
    return [employer, jobTitle].map((value) => value.trim().toLocaleLowerCase()).join('|')
  }

  function syncEducationFromProfile() {
    const existing = new Map(draft.education.map((item) => [makeEducationEntryKey(item.institution, item.degree, item.fieldOfStudy), item]))
    setDraft({ ...draft, education: (education.data ?? []).map((item) => {
      const saved = existing.get(makeEducationEntryKey(item.institution, item.degree, item.fieldOfStudy))
      return {
        institution: item.institution,
        degree: item.degree,
        fieldOfStudy: item.fieldOfStudy,
        period: `${item.startDate} – ${item.endDate ?? t('untilNow')}`,
        gpa: saved?.gpa ?? '',
      }
    }) })
  }

  function syncExperienceFromProfile() {
    const existing = new Map(draft.experience.map((item) => [makeExperienceEntryKey(item.employer, item.jobTitle), item]))
    setDraft({ ...draft, experience: (experience.data ?? []).map((item) => {
      const saved = existing.get(makeExperienceEntryKey(item.employerName, item.jobTitle))
      return {
        employer: item.employerName,
        jobTitle: item.jobTitle,
        employmentType: saved?.employmentType ?? '',
        period: `${item.startDate} – ${item.isCurrent ? t('untilNow') : item.endDate ?? ''}`,
        description: item.description,
        achievements: saved?.achievements ?? '',
      }
    }) })
  }

  /* eslint-disable react-hooks/set-state-in-effect -- Hydrate the editable CV from newly fetched profile data. */
  useEffect(() => {
    if (isCreatingNew) return
    if (current) {
      setDraft(toDraftFromResume(current))
      setHydratedResumeId(current.id)
    }
    else if (profile.data) setDraft(newDraftFromProfile())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, isCreatingNew, Boolean(profile.data)])
  /* eslint-enable react-hooks/set-state-in-effect */

  const pdfReady = Boolean(current && hydratedResumeId === current.id)
  const draftDirty = Boolean(pdfReady && current && JSON.stringify(draft) !== JSON.stringify(toDraftFromResume(current)))

  function selectResume(id: string) {
    const item = resumes.find((resume) => resume.id === id)
    setIsCreatingNew(false)
    setSelected(id)
    setHydratedResumeId(id)
    setSaved(false)
    setErrorState(null)
    if (item) setDraft(toDraftFromResume(item))
  }

  function buildRequest(values: ResumeDraft): ResumeRequest | null {
    const person = profile.data
    if (!person) return null
    const tech = splitSkills(values.technicalSkills)
    const tools = splitSkills(values.toolsAndTechnologies)
    const soft = splitSkills(values.softSkills)
    const combinedSkills = Array.from(new Set([...tech, ...tools, ...soft])).slice(0, 50)
    const content: ResumeContent = {
      name: values.name.trim() || `${person.firstName} ${person.lastName}`,
      email: values.email.trim() || person.email,
      phone: values.phone.trim() || null,
      location: values.location.trim() || null,
      linkedInUrl: values.linkedInUrl.trim() || null,
      portfolioUrl: values.portfolioUrl.trim() || null,
      targetRole: values.targetRole.trim() || null,
      fieldOfInterest: values.fieldOfInterest.trim() || null,
      experienceLevel: values.experienceLevel.trim() || null,
      keyStrengths: values.keyStrengths.trim() || null,
      summary: values.summary.trim() || null,
      education: values.education.filter((e) => e.institution.trim()).map((e) => ({
        institution: e.institution.trim(), degree: e.degree.trim(), fieldOfStudy: e.fieldOfStudy.trim(),
        period: e.period.trim(), gpa: e.gpa.trim() || null,
      })),
      experience: values.experience.filter((e) => e.jobTitle.trim()).map((e) => ({
        employer: e.employer.trim(), jobTitle: e.jobTitle.trim(), description: e.description.trim(),
        period: e.period.trim(), employmentType: e.employmentType.trim() || null, achievements: e.achievements.trim() || null,
      })),
      skills: combinedSkills,
      technicalSkills: tech,
      toolsAndTechnologies: tools,
      softSkills: soft,
      projects: values.projects.filter((p) => p.name.trim()).map((p) => ({
        name: p.name.trim(), role: p.role.trim() || null, technologies: p.technologies.trim() || null,
        link: p.link.trim() || null, description: p.description.trim() || null,
      })),
      certifications: values.certifications.filter((c) => c.name.trim()).map((c) => ({
        name: c.name.trim(), issuer: c.issuer.trim() || null, issueDate: c.issueDate.trim() || null, credentialUrl: c.credentialUrl.trim() || null,
      })),
      languages: values.languages.filter((l) => l.name.trim()).map((l) => ({
        name: l.name.trim(), proficiency: l.proficiency.trim() || null,
      })),
    }
    const request = { title: values.title, content, isDefault: current?.isDefault ?? resumes.length === 0 }
    const parsed = resumeSchema.safeParse(request)
    if (!parsed.success) { setErrorState(new Error(t('resumeValidationError'))); return null }
    return parsed.data
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setErrorState(null); setSaved(false)
    const request = buildRequest(draft)
    if (!request) return
    if (current) update.mutate({ id: current.id, data: request })
    else create.mutate(request)
  }

  async function getPdf(id: string, mode: 'download' | 'preview') {
    setErrorState(null)
    if (!current || current.id !== id || !pdfReady) return
    const request = draftDirty ? buildRequest(draft) : null
    if (draftDirty && !request) return
    const popup = mode === 'preview' ? window.open('', '_blank') : null
    setPdfBusy(true)
    try {
      if (request) await update.mutateAsync({ id, data: request })
      const blob = await seekerApi.resumePdf(id, pdfLang)
      if (mode === 'download') saveBlob(blob, `career-bridge-resume-${pdfLang}.pdf`)
      else if (popup) openBlobInWindow(blob, popup)
      else throw new Error(t('popupBlockedError'))
    } catch (reason) { popup?.close(); setErrorState(reason) }
    finally { setPdfBusy(false) }
  }

  if (isPending || profile.isPending || education.isPending || experience.isPending || skills.isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  return <main className="content-wrap"><PageTitle title={t('resumesTitle')} description={t('resumesDesc')} />
    <div className="resume-layout"><section className="resume-list-panel"><div className="section-heading"><div><h2>{t('yourResumes')}</h2><p>{t('savedResumesCount', { count: resumes.length })}</p></div><Button variant="secondary" onClick={() => { setIsCreatingNew(true); setSelected(''); setHydratedResumeId('new'); setDraft(newDraftFromProfile()); setSaved(false); setErrorState(null) }}><Plus size={16} /> {t('newResume')}</Button></div>
      {resumes.length ? <div className="resume-list">{resumes.map((resume) => <button key={resume.id} className={`resume-item ${current?.id === resume.id ? 'is-selected' : ''}`} onClick={() => selectResume(resume.id)}><FileText size={20} /><span><strong>{resume.title}</strong><small>{resume.isDefault ? t('defaultResumeLabel') : t('lastUpdated', { date: formatDate(resume.updatedAt, locale) })}</small></span>{resume.isDefault && <span className="default-mark">{t('defaultBadge')}</span>}</button>)}</div> : <p className="muted-copy">{t('noResumesYet')}</p>}
    </section><section className="form-section resume-editor"><h2>{current ? t('editSelectedResume') : t('createResume')}</h2><p>{t('cvOptionalHint')}</p><form className="stack-form" onSubmit={(event) => void submit(event)}>
      <Field label={t('resumeTitleLabel')}><TextInput value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={120} required /></Field>

      <fieldset className="cv-section"><legend>{t('cvPersonalSection')}</legend>
        <div className="two-col-form">
          <Field label={t('cvFullName')}><TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={160} required /></Field>
          <Field label={t('cvProfessionalEmail')}><TextInput type="email" dir="ltr" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} maxLength={254} required /></Field>
          <Field label={t('phoneLabel')}><TextInput value={draft.phone} dir="ltr" onChange={(e) => setDraft({ ...draft, phone: e.target.value })} maxLength={40} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('locationLabel')}><TextInput value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} maxLength={120} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('cvLinkedInUrl')}><TextInput dir="ltr" value={draft.linkedInUrl} onChange={(e) => setDraft({ ...draft, linkedInUrl: e.target.value })} maxLength={300} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('cvPortfolioUrl')}><TextInput dir="ltr" value={draft.portfolioUrl} onChange={(e) => setDraft({ ...draft, portfolioUrl: e.target.value })} maxLength={300} placeholder={t('optionalPlaceholder')} /></Field>
        </div>
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvSummarySection')}</legend>
        <div className="two-col-form">
          <Field label={t('cvTargetRole')}><TextInput value={draft.targetRole} onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })} maxLength={120} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('cvFieldOfInterest')}><TextInput value={draft.fieldOfInterest} onChange={(e) => setDraft({ ...draft, fieldOfInterest: e.target.value })} maxLength={160} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('cvExperienceLevel')}><TextInput value={draft.experienceLevel} onChange={(e) => setDraft({ ...draft, experienceLevel: e.target.value })} maxLength={80} placeholder={t('optionalPlaceholder')} /></Field>
          <Field label={t('cvKeyStrengths')}><TextInput value={draft.keyStrengths} onChange={(e) => setDraft({ ...draft, keyStrengths: e.target.value })} maxLength={500} placeholder={t('optionalPlaceholder')} /></Field>
        </div>
        <Field label={t('summaryLabel')}><TextArea rows={3} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} maxLength={2000} placeholder={t('optionalPlaceholder')} /></Field>
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvEducationSection')}</legend>
        <div className="cv-section-actions">
          <Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, education: [...draft.education, { institution: '', degree: '', fieldOfStudy: '', period: '', gpa: '' }] })}><Plus size={15} /> {t('cvAddEducation')}</Button>
          {(education.data?.length ?? 0) > 0 && <Button type="button" variant="quiet" onClick={syncEducationFromProfile}>{t('cvSyncFromProfile')}</Button>}
        </div>
        {draft.education.map((edu, idx) => <div className="cv-entry-card" key={idx}>
          <div className="two-col-form">
            <Field label={t('institutionLabel')}><TextInput value={edu.institution} onChange={(e) => { const next = [...draft.education]; next[idx] = { ...edu, institution: e.target.value }; setDraft({ ...draft, education: next }) }} maxLength={160} /></Field>
            <Field label={t('degreeLabel')}><TextInput value={edu.degree} onChange={(e) => { const next = [...draft.education]; next[idx] = { ...edu, degree: e.target.value }; setDraft({ ...draft, education: next }) }} maxLength={120} /></Field>
            <Field label={t('fieldOfStudyLabel')}><TextInput value={edu.fieldOfStudy} onChange={(e) => { const next = [...draft.education]; next[idx] = { ...edu, fieldOfStudy: e.target.value }; setDraft({ ...draft, education: next }) }} maxLength={120} /></Field>
            <Field label={t('cvPeriodLabel')}><TextInput value={edu.period} onChange={(e) => { const next = [...draft.education]; next[idx] = { ...edu, period: e.target.value }; setDraft({ ...draft, education: next }) }} maxLength={80} /></Field>
            <Field label={t('cvGpaOptional')}><TextInput value={edu.gpa} onChange={(e) => { const next = [...draft.education]; next[idx] = { ...edu, gpa: e.target.value }; setDraft({ ...draft, education: next }) }} maxLength={20} /></Field>
          </div>
          <button type="button" className="text-link text-danger" onClick={() => setDraft({ ...draft, education: draft.education.filter((_, i) => i !== idx) })}><Trash2 size={14} /> {t('deleteButton')}</button>
        </div>)}
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvExperienceSection')}</legend>
        <div className="cv-section-actions">
          <Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, experience: [...draft.experience, { employer: '', jobTitle: '', employmentType: '', period: '', description: '', achievements: '' }] })}><Plus size={15} /> {t('cvAddExperience')}</Button>
          {(experience.data?.length ?? 0) > 0 && <Button type="button" variant="quiet" onClick={syncExperienceFromProfile}>{t('cvSyncFromProfile')}</Button>}
        </div>
        {draft.experience.map((exp, idx) => <div className="cv-entry-card" key={idx}>
          <div className="two-col-form">
            <Field label={t('jobTitleLabel')}><TextInput value={exp.jobTitle} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, jobTitle: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={120} /></Field>
            <Field label={t('employerLabel')}><TextInput value={exp.employer} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, employer: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={160} /></Field>
            <Field label={t('cvEmploymentType')}><TextInput value={exp.employmentType} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, employmentType: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={60} placeholder={t('optionalPlaceholder')} /></Field>
            <Field label={t('cvPeriodLabel')}><TextInput value={exp.period} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, period: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={80} /></Field>
          </div>
          <Field label={t('cvResponsibilities')}><TextArea rows={2} value={exp.description} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, description: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={2000} /></Field>
          <Field label={t('cvAchievements')}><TextArea rows={2} value={exp.achievements} onChange={(e) => { const next = [...draft.experience]; next[idx] = { ...exp, achievements: e.target.value }; setDraft({ ...draft, experience: next }) }} maxLength={2000} placeholder={t('optionalPlaceholder')} /></Field>
          <button type="button" className="text-link text-danger" onClick={() => setDraft({ ...draft, experience: draft.experience.filter((_, i) => i !== idx) })}><Trash2 size={14} /> {t('deleteButton')}</button>
        </div>)}
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvProjectsSection')}</legend>
        <div className="cv-section-actions">
          <Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, projects: [...draft.projects, { name: '', role: '', technologies: '', link: '', description: '' }] })}><Plus size={15} /> {t('cvAddProject')}</Button>
        </div>
        {draft.projects.map((proj, idx) => <div className="cv-entry-card" key={idx}>
          <div className="two-col-form">
            <Field label={t('cvProjectName')}><TextInput value={proj.name} onChange={(e) => { const next = [...draft.projects]; next[idx] = { ...proj, name: e.target.value }; setDraft({ ...draft, projects: next }) }} maxLength={160} /></Field>
            <Field label={t('cvProjectRole')}><TextInput value={proj.role} onChange={(e) => { const next = [...draft.projects]; next[idx] = { ...proj, role: e.target.value }; setDraft({ ...draft, projects: next }) }} maxLength={120} /></Field>
            <Field label={t('cvTechnologiesUsed')}><TextInput value={proj.technologies} onChange={(e) => { const next = [...draft.projects]; next[idx] = { ...proj, technologies: e.target.value }; setDraft({ ...draft, projects: next }) }} maxLength={300} /></Field>
            <Field label={t('cvProjectLink')}><TextInput dir="ltr" value={proj.link} onChange={(e) => { const next = [...draft.projects]; next[idx] = { ...proj, link: e.target.value }; setDraft({ ...draft, projects: next }) }} maxLength={300} /></Field>
          </div>
          <Field label={t('cvProjectDesc')}><TextArea rows={2} value={proj.description} onChange={(e) => { const next = [...draft.projects]; next[idx] = { ...proj, description: e.target.value }; setDraft({ ...draft, projects: next }) }} maxLength={2000} /></Field>
          <button type="button" className="text-link text-danger" onClick={() => setDraft({ ...draft, projects: draft.projects.filter((_, i) => i !== idx) })}><Trash2 size={14} /> {t('deleteButton')}</button>
        </div>)}
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvSkillsSection')}</legend>
        {(skills.data?.length ?? 0) > 0 && <div className="cv-section-actions"><Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, technicalSkills: (skills.data ?? []).map((item) => item.name).join(sep) })}>{t('cvSyncFromProfile')}</Button></div>}
        <Field label={t('cvTechnicalSkills')}><TextInput value={draft.technicalSkills} onChange={(e) => setDraft({ ...draft, technicalSkills: e.target.value })} placeholder={t('skillsPlaceholder')} /></Field>
        <Field label={t('cvToolsTech')}><TextInput value={draft.toolsAndTechnologies} onChange={(e) => setDraft({ ...draft, toolsAndTechnologies: e.target.value })} placeholder={t('optionalPlaceholder')} /></Field>
        <Field label={t('cvSoftSkills')}><TextInput value={draft.softSkills} onChange={(e) => setDraft({ ...draft, softSkills: e.target.value })} placeholder={t('optionalPlaceholder')} /></Field>
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvCertificationsSection')}</legend>
        <div className="cv-section-actions">
          <Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, certifications: [...draft.certifications, { name: '', issuer: '', issueDate: '', credentialUrl: '' }] })}><Plus size={15} /> {t('cvAddCertification')}</Button>
        </div>
        {draft.certifications.map((cert, idx) => <div className="cv-entry-card" key={idx}>
          <div className="two-col-form">
            <Field label={t('cvCertificateName')}><TextInput value={cert.name} onChange={(e) => { const next = [...draft.certifications]; next[idx] = { ...cert, name: e.target.value }; setDraft({ ...draft, certifications: next }) }} maxLength={160} /></Field>
            <Field label={t('cvIssuingOrg')}><TextInput value={cert.issuer} onChange={(e) => { const next = [...draft.certifications]; next[idx] = { ...cert, issuer: e.target.value }; setDraft({ ...draft, certifications: next }) }} maxLength={160} /></Field>
            <Field label={t('cvIssueDate')}><TextInput value={cert.issueDate} onChange={(e) => { const next = [...draft.certifications]; next[idx] = { ...cert, issueDate: e.target.value }; setDraft({ ...draft, certifications: next }) }} maxLength={60} /></Field>
            <Field label={t('cvCredentialLink')}><TextInput dir="ltr" value={cert.credentialUrl} onChange={(e) => { const next = [...draft.certifications]; next[idx] = { ...cert, credentialUrl: e.target.value }; setDraft({ ...draft, certifications: next }) }} maxLength={300} /></Field>
          </div>
          <button type="button" className="text-link text-danger" onClick={() => setDraft({ ...draft, certifications: draft.certifications.filter((_, i) => i !== idx) })}><Trash2 size={14} /> {t('deleteButton')}</button>
        </div>)}
      </fieldset>

      <fieldset className="cv-section"><legend>{t('cvLanguagesSection')}</legend>
        <div className="cv-section-actions">
          <Button type="button" variant="quiet" onClick={() => setDraft({ ...draft, languages: [...draft.languages, { name: '', proficiency: '' }] })}><Plus size={15} /> {t('cvAddLanguage')}</Button>
        </div>
        {draft.languages.map((lang, idx) => <div className="cv-entry-card" key={idx}>
          <div className="two-col-form">
            <Field label={t('cvLanguageName')}><TextInput value={lang.name} onChange={(e) => { const next = [...draft.languages]; next[idx] = { ...lang, name: e.target.value }; setDraft({ ...draft, languages: next }) }} maxLength={80} /></Field>
            <Field label={t('cvLanguageProficiency')}><TextInput value={lang.proficiency} onChange={(e) => { const next = [...draft.languages]; next[idx] = { ...lang, proficiency: e.target.value }; setDraft({ ...draft, languages: next }) }} maxLength={80} /></Field>
          </div>
          <button type="button" className="text-link text-danger" onClick={() => setDraft({ ...draft, languages: draft.languages.filter((_, i) => i !== idx) })}><Trash2 size={14} /> {t('deleteButton')}</button>
        </div>)}
      </fieldset>

      <InlineError error={errorState ?? create.error ?? update.error} />{saved && !draftDirty && <Notice>{t('resumeSavedNotice')}</Notice>}<Button busy={create.isPending || update.isPending}>{current ? t('saveChanges') : t('createResumeButton')}</Button></form>
      {current && <div className="resume-actions">{draftDirty && <p className="muted-copy">{t('cvPdfAutoSaveHint')}</p>}<label>{t('pdfLanguageLabel')} <SelectInput value={pdfLang} onChange={(event) => setPdfLang(event.target.value as 'ar' | 'en')}><option value="ar">{t('pdfLangAr')}</option><option value="en">{t('pdfLangEn')}</option></SelectInput></label><Button variant="secondary" disabled={!pdfReady || pdfBusy} busy={pdfBusy} onClick={() => void getPdf(current.id, 'preview')}><FileText size={16} /> {t('previewPdf')}</Button><Button variant="secondary" disabled={!pdfReady || pdfBusy} busy={pdfBusy} onClick={() => void getPdf(current.id, 'download')}><Download size={16} /> {t('downloadPdf')}</Button>{!current.isDefault && <Button variant="quiet" onClick={() => setDefault.mutate(current.id)}>{t('setAsDefault')}</Button>}<Button variant="danger" onClick={() => { if (window.confirm(t('confirmDeleteResume'))) remove.mutate(current.id) }}><Trash2 size={16} /> {t('deleteButton')}</Button></div>}
    </section></div>
  </main>
}

function openBlobInWindow(blob: Blob, popup: Window): void {
  const url = URL.createObjectURL(blob)
  popup.location.href = url
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
