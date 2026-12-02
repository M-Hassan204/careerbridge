import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BriefcaseBusiness, Building2, ChevronLeft, ChevronRight, Download, GraduationCap, Plus, UserRound, Users } from 'lucide-react'
import { jobsApi } from '@/api/jobs'
import { recruiterApi } from '@/api/recruiter'
import type { ApplicationStatus, CompanyRequest, JobForm } from '@/api/contracts'
import { companySchema, jobSchema } from '@/features/forms/schemas'
import { Button, DirectionalArrow, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextArea, TextInput } from '@/components/ui'
import { formatDate, saveBlob } from '@/lib/format'
import { useLanguage } from '@/i18n/useLanguage'
import type { MessageKey } from '@/i18n/messages'

const companyKey = ['recruiter-company'] as const
const recruiterJobsKey = ['recruiter-jobs'] as const
const statusKeys: Record<ApplicationStatus, MessageKey> = {
  submitted: 'statusSubmitted',
  underReview: 'statusUnderReview',
  accepted: 'statusAcceptAction',
  rejected: 'statusRejectAction',
  withdrawn: 'statusWithdrawn',
}

export function RecruiterDashboard() {
  const { t } = useLanguage()
  const company = useQuery({ queryKey: companyKey, queryFn: recruiterApi.company })
  const jobs = useQuery({ queryKey: recruiterJobsKey, queryFn: () => recruiterApi.jobs() })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const client = useQueryClient()
  const update = useMutation({ mutationFn: (data: CompanyRequest) => recruiterApi.updateCompany(data), onSuccess: async () => { setSaved(true); await client.invalidateQueries({ queryKey: companyKey }) } })
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaved(false); setError(null)
    const form = new FormData(event.currentTarget)
    const parsed = companySchema.safeParse({ name: form.get('name'), location: form.get('location'), industry: form.get('industry'), description: form.get('description'), websiteUrl: form.get('websiteUrl') ?? '', contactPhone: form.get('contactPhone') ?? '' })
    if (!parsed.success) { setError(new Error(t('companyValidationError'))); return }
    update.mutate(parsed.data)
  }
  if (company.isPending) return <main className="content-wrap"><Loading /></main>
  if (company.isError) return <main className="content-wrap"><ErrorState error={company.error} onRetry={() => void company.refetch()} /></main>
  return <main className="content-wrap"><PageTitle title={t('recruiterSpaceTitle')} description={t('recruiterSpaceDesc')} action={<Link className="button button-primary" to="/recruiter/jobs"><Plus size={16} /> {t('manageJobs')}</Link>} />
    <section className="company-status-bar"><Building2 size={22} /><div><strong>{company.data.name}</strong><p>{company.data.industry} · {company.data.location}{company.data.contactPhone ? <> · <span dir="ltr">{company.data.contactPhone}</span></> : null}</p></div><StatusBadge value={company.data.reviewStatus} />{company.data.reviewStatus !== 'Approved' && <p className="review-hint">{t('companyPendingHint')} {company.data.reviewReason ? t('companyReviewReason', { reason: company.data.reviewReason }) : t('companyUnderReviewHint')}</p>}</section>
    <div className="dashboard-columns recruiter-columns"><section className="form-section"><h2>{t('companyDetailsHeading')}</h2><form className="stack-form" onSubmit={(event) => void submit(event)}><Field label={t('companyName')}><TextInput name="name" defaultValue={company.data.name} maxLength={160} required /></Field><div className="two-col-form"><Field label={t('industry')}><TextInput name="industry" defaultValue={company.data.industry} maxLength={100} required /></Field><Field label={t('locationLabel')}><TextInput name="location" defaultValue={company.data.location} maxLength={120} required /></Field></div><Field label={t('websiteLabel')}><TextInput type="url" name="websiteUrl" defaultValue={company.data.websiteUrl ?? ''} dir="ltr" /></Field><Field label={t('contactPhoneOptional')}><TextInput type="tel" name="contactPhone" defaultValue={company.data.contactPhone ?? ''} dir="ltr" maxLength={40} placeholder="+20 100 000 0000" /></Field><Field label={t('companyDescription')}><TextArea name="description" defaultValue={company.data.description} maxLength={2000} rows={4} required /></Field><InlineError error={error ?? update.error} />{saved && <Notice>{t('companyUpdatedNotice')}</Notice>}<Button busy={update.isPending}>{t('saveDataButton')}</Button></form></section>
      <section className="dashboard-aside"><h2>{t('yourCurrentJobs')}</h2>{jobs.isPending ? <Loading /> : jobs.isError ? <ErrorState error={jobs.error} onRetry={() => void jobs.refetch()} /> : jobs.data.items.length ? <div className="record-list">{jobs.data.items.slice(0, 5).map((job) => <div className="record-row" key={job.id}><div><Link className="row-title" to={`/recruiter/jobs/${job.id}/applicants`}>{job.title}</Link><p>{job.categoryName} · {job.location}</p></div><StatusBadge value={job.status} /></div>)}</div> : <EmptyState title={t('noJobsYetTitle')} body={t('noJobsYetBody')} action={<Link className="button button-secondary" to="/recruiter/jobs">{t('addJobCta')}</Link>} />}</section></div>
  </main>
}

export function RecruiterJobs() {
  const client = useQueryClient()
  const { t, locale } = useLanguage()
  const { data: page, isPending, isError, error, refetch } = useQuery({ queryKey: recruiterJobsKey, queryFn: () => recruiterApi.jobs() })
  const [editing, setEditing] = useState('')
  const [formError, setFormError] = useState<unknown>(null)
  const [saved, setSaved] = useState(false)
  const { data: categories = [] } = useQuery({ queryKey: ['job-categories'], queryFn: jobsApi.categories })
  const { data: skills = [] } = useQuery({ queryKey: ['public-skills'], queryFn: () => jobsApi.skills() })
  const editJob = useQuery({ queryKey: ['recruiter-job', editing], queryFn: () => recruiterApi.job(editing), enabled: Boolean(editing) && editing !== 'new' })
  const create = useMutation({ mutationFn: recruiterApi.createJob, onSuccess: async () => { setSaved(true); setEditing(''); await client.invalidateQueries({ queryKey: recruiterJobsKey }) } })
  const update = useMutation({ mutationFn: ({ id, data }: { id: string; data: JobForm }) => recruiterApi.updateJob(id, data), onSuccess: async () => { setSaved(true); setEditing(''); await client.invalidateQueries({ queryKey: recruiterJobsKey }) } })
  const submitForReview = useMutation({ mutationFn: recruiterApi.submitJob, onSuccess: async () => { await client.invalidateQueries({ queryKey: recruiterJobsKey }) } })
  const close = useMutation({ mutationFn: recruiterApi.closeJob, onSuccess: async () => { await client.invalidateQueries({ queryKey: recruiterJobsKey }) } })

  async function saveJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError(null); setSaved(false); create.reset(); update.reset()
    const form = new FormData(event.currentTarget)
    const skillIds = form.getAll('skillIds').map(String)
    const closing = String(form.get('closingAt') ?? '')
    const parsed = jobSchema.safeParse({ categoryId: form.get('categoryId'), title: form.get('title'), description: form.get('description'), location: form.get('location'), type: form.get('type'), workMode: form.get('workMode'), minimumSalary: String(form.get('minimumSalary') ?? '') === '' ? null : Number(form.get('minimumSalary')), maximumSalary: String(form.get('maximumSalary') ?? '') === '' ? null : Number(form.get('maximumSalary')), salaryCurrency: 'EGP', closingAt: closing ? new Date(`${closing}T23:59:00`).toISOString() : null, skillIds })
    if (!parsed.success) { setFormError(new Error(t('jobValidationError'))); return }
    if (editing && editing !== 'new') update.mutate({ id: editing, data: parsed.data })
    else create.mutate(parsed.data)
  }

  if (isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  return <main className="content-wrap"><PageTitle title={t('recruiterJobsTitle')} description={t('recruiterJobsDesc')} action={<Button onClick={() => { create.reset(); update.reset(); setFormError(null); setEditing('new') }}><Plus size={16} /> {t('newJobButton')}</Button>} />
    {saved && <Notice>{t('jobSavedNotice')}</Notice>}
    {page.items.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>{t('tableColJob')}</th><th>{t('tableColLocation')}</th><th>{t('tableColDeadline')}</th><th>{t('tableColStatus')}</th><th>{t('tableColActions')}</th></tr></thead><tbody>{page.items.map((job) => <tr key={job.id}><td><strong>{job.title}</strong><small>{job.categoryName} · {job.type === 'internship' ? t('typeInternship') : t('typeJob')}</small></td><td>{job.location}</td><td>{formatDate(job.closingAt, locale)}</td><td><StatusBadge value={job.status} />{job.reviewReason && <small className="table-reason">{job.reviewReason}</small>}</td><td><div className="table-actions">{['draft', 'rejected'].includes(job.status) && <button className="text-link" onClick={() => { setEditing(job.id); setFormError(null) }}>{t('editAction')}</button>}{job.status === 'draft' || job.status === 'rejected' ? <button className="text-link" disabled={submitForReview.isPending} onClick={() => submitForReview.mutate(job.id)}>{t('submitForReviewAction')}</button> : null}{job.status === 'published' && <Link className="text-link" to={`/recruiter/jobs/${job.id}/applicants`}><Users size={14} /> {t('applicantsAction')}</Link>}{['published', 'pendingReview'].includes(job.status) && <button className="text-link text-danger" onClick={() => { if (window.confirm(t('confirmCloseJob'))) close.mutate(job.id) }}>{t('closeAction')}</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title={t('noCreatedJobsTitle')} body={t('noCreatedJobsBody')} action={<Button onClick={() => setEditing('new')}><Plus size={16} /> {t('createJobButton')}</Button>} />}
    {(editing === 'new' || editing) && <section className="form-section job-editor"><div className="section-heading"><div><h2>{editing === 'new' ? t('createJobHeading') : t('editJobHeading')}</h2><p>{t('jobDraftHint')}</p></div><button className="text-link" onClick={() => setEditing('')}>{t('close')}</button></div>
      {editing !== 'new' && editJob.isPending ? <Loading /> : editing !== 'new' && editJob.isError ? <ErrorState error={editJob.error} onRetry={() => void editJob.refetch()} /> : <form className="stack-form" onSubmit={(event) => void saveJob(event)}>
        <JobEditorFields categories={categories} skills={skills} initial={editing !== 'new' ? editJob.data : undefined} />
        <InlineError error={formError ?? create.error ?? update.error} /><Button busy={create.isPending || update.isPending}>{t('saveDraftButton')}</Button>
      </form>}
    </section>}
    <InlineError error={submitForReview.error ?? close.error} />
  </main>
}

function JobEditorFields({ categories, skills, initial }: { categories: { id: string; name: string; slug?: string }[]; skills: { id: string; name: string; categoryId: string; categorySlug?: string }[]; initial?: { categoryId: string; title: string; description: string; location: string; type: JobForm['type']; workMode: JobForm['workMode']; minimumSalary: number | null; maximumSalary: number | null; closingAt: string | null; skillIds: string[] } }) {
  const { t } = useLanguage()
  const [selectedCategoryId, setSelectedCategoryId] = useState(initial?.categoryId ?? '')
  const [selectedSkillIds, setSelectedSkillIds] = useState(initial?.skillIds ?? [])
  const generalSkills = skills.filter((skill) => skill.categorySlug === 'general-skills')
  const categorySkills = skills.filter((skill) => skill.categoryId === selectedCategoryId)

  return <><div className="two-col-form"><Field label={t('jobTitleField')}><TextInput name="title" defaultValue={initial?.title} maxLength={160} required /></Field><Field label={t('jobCategoryField')}><SelectInput name="categoryId" value={selectedCategoryId} onChange={(event) => { const categoryId = event.target.value; setSelectedCategoryId(categoryId); setSelectedSkillIds((current) => current.filter((id) => skills.some((skill) => skill.id === id && (skill.categorySlug === 'general-skills' || skill.categoryId === categoryId)))) }} required><option value="">{t('chooseCategory')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</SelectInput></Field><Field label={t('opportunityTypeLabel')}><SelectInput name="type" defaultValue={initial?.type ?? 'job'}><option value="job">{t('typeJob')}</option><option value="internship">{t('typeInternship')}</option></SelectInput></Field><Field label={t('workModeLabel')}><SelectInput name="workMode" defaultValue={initial?.workMode ?? 'onSite'}><option value="onSite">{t('workModeOnSite')}</option><option value="hybrid">{t('workModeHybrid')}</option><option value="remote">{t('workModeRemote')}</option></SelectInput></Field><Field label={t('locationLabel')}><TextInput name="location" defaultValue={initial?.location} maxLength={120} required /></Field><Field label={t('closingDateField')}><TextInput type="date" name="closingAt" defaultValue={initial?.closingAt?.slice(0, 10)} /></Field><Field label={t('minSalaryField')}><TextInput type="number" min="0" step="1" name="minimumSalary" defaultValue={initial?.minimumSalary ?? ''} /></Field><Field label={t('maxSalaryField')}><TextInput type="number" min="0" step="1" name="maximumSalary" defaultValue={initial?.maximumSalary ?? ''} /></Field></div>
    <Field label={t('jobDescriptionField')}><TextArea name="description" defaultValue={initial?.description} rows={7} maxLength={5000} required /></Field>
    <fieldset className="skill-checks"><legend>{t('requiredSkills')} ({t('allOptions')})</legend>{generalSkills.length ? <div className="check-grid">{generalSkills.map((skill) => <label key={skill.id}><input type="checkbox" name="skillIds" value={skill.id} checked={selectedSkillIds.includes(skill.id)} onChange={(event) => setSelectedSkillIds((current) => event.target.checked ? [...current, skill.id] : current.filter((id) => id !== skill.id))} /><span>{skill.name}</span></label>)}</div> : <p>{t('noSkillsAvailable')}</p>}</fieldset>
    <fieldset className="skill-checks"><legend>{t('skillLabel')}</legend>{!selectedCategoryId ? <p>{t('chooseCategory')}</p> : categorySkills.length ? <div className="check-grid">{categorySkills.map((skill) => <label key={skill.id}><input type="checkbox" name="skillIds" value={skill.id} checked={selectedSkillIds.includes(skill.id)} onChange={(event) => setSelectedSkillIds((current) => event.target.checked ? [...current, skill.id] : current.filter((id) => id !== skill.id))} /><span>{skill.name}</span></label>)}</div> : <p>{t('noSkillsAvailable')}</p>}</fieldset>
  </>
}

export function RecruiterApplicants() {
  const { jobId = '' } = useParams()
  const { t, locale } = useLanguage()
  const [params, setParams] = useSearchParams()
  const filter = params.get('status') as ApplicationStatus | null
  const [pdfLang, setPdfLang] = useState<'ar' | 'en'>(locale)
  const client = useQueryClient()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['job-applicants', jobId, filter], queryFn: () => recruiterApi.applicants(jobId, 1, filter ?? undefined), enabled: Boolean(jobId) })
  const update = useMutation({ mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) => recruiterApi.updateApplication(id, status), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['job-applicants', jobId] }) } })
  async function downloadResume(applicationId: string) {
    try { const blob = await recruiterApi.applicantResume(applicationId, pdfLang); saveBlob(blob, `resume-${applicationId}-${pdfLang}.pdf`) } catch (reason) { window.alert(reason instanceof Error ? reason.message : t('resumeDownloadError')) }
  }
  return <main className="content-wrap"><Link className="back-link" to="/recruiter/jobs"><DirectionalArrow size={16} /> {t('recruiterJobsTitle')}</Link><PageTitle title={t('applicantsAction')} description={t('applicantsPageDesc')} />
    <div className="filter-row"><label>{t('filterByStatus')} <SelectInput value={filter ?? ''} onChange={(event) => { const next = new URLSearchParams(params); if (event.target.value) next.set('status', event.target.value); else next.delete('status'); setParams(next) }}><option value="">{t('allStatuses')}</option>{Object.entries(statusKeys).filter(([key]) => key !== 'withdrawn').map(([key, msgKey]) => <option key={key} value={key}>{t(msgKey)}</option>)}</SelectInput></label><label>{t('pdfLanguageLabel')} <SelectInput value={pdfLang} onChange={(event) => setPdfLang(event.target.value as 'ar' | 'en')}><option value="ar">{t('pdfLangAr')}</option><option value="en">{t('pdfLangEn')}</option></SelectInput></label></div>
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <div className="applicant-list">{data.items.map((person) => <article className="applicant-row" key={person.id}><div className="applicant-person"><div className="avatar-mark">{person.firstName.slice(0, 1)}{person.lastName.slice(0, 1)}</div><div><h2>{person.firstName} {person.lastName}</h2><p>{person.headline ?? t('jobSeekerFallback')} · {person.location ?? t('locationUnspecified')}</p><a href={`mailto:${person.email}`} dir="ltr">{person.email}</a><small>{t('appliedDateLabel', { date: formatDate(person.appliedAt, locale) })}</small></div></div><div className="applicant-actions"><StatusBadge value={person.status} /><Link className="button button-secondary" to={`/recruiter/applications/${person.id}/profile`}><UserRound size={15} /> عرض الملف</Link>{person.resumeId && <Button variant="secondary" onClick={() => void downloadResume(person.id)}><Download size={15} /> {t('downloadResumeButton')}</Button>}{person.status === 'submitted' && <Button variant="quiet" disabled={update.isPending} onClick={() => update.mutate({ id: person.id, status: 'underReview' })}>{t('startReviewButton')}</Button>}{['submitted', 'underReview'].includes(person.status) && <><Button variant="primary" disabled={update.isPending} onClick={() => update.mutate({ id: person.id, status: 'accepted' })}>{t('statusAcceptAction')}</Button><Button variant="danger" disabled={update.isPending} onClick={() => { if (window.confirm(t('confirmRejectApplicant', { name: `${person.firstName} ${person.lastName}` }))) update.mutate({ id: person.id, status: 'rejected' }) }}>{t('statusRejectAction')}</Button></>}</div>{person.coverLetter && <div className="cover-letter"><strong>{t('coverLetterHeading')}</strong><p>{person.coverLetter}</p></div>}</article>)}</div> : <EmptyState title={t('noApplicantsTitle')} body={t('noApplicantsBody')} />}
    <InlineError error={update.error} />
  </main>
}

export function RecruiterUniversityReferrals() {
  const client = useQueryClient()
  const { t, locale, direction } = useLanguage()
  const [pageNumber, setPageNumber] = useState(1)
  const [declineNotes, setDeclineNotes] = useState<Record<string, string>>({})
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['recruiter-university-referrals', pageNumber],
    queryFn: () => recruiterApi.universityReferrals(pageNumber),
  })
  const respond = useMutation({
    mutationFn: ({ id, accept, reason }: { id: string; accept: boolean; reason: string | null }) => recruiterApi.updateUniversityReferral(id, accept, reason),
    onSuccess: async (_, variables) => {
      setDeclineNotes((current) => ({ ...current, [variables.id]: '' }))
      await client.invalidateQueries({ queryKey: ['recruiter-university-referrals'] })
    },
  })

  return <main className="content-wrap"><PageTitle title={t('recruiterReferralsTitle')} description={t('recruiterReferralsDesc')} action={<Link className="button button-secondary" to="/recruiter/jobs"><BriefcaseBusiness size={16} /> {t('recruiterJobsTitle')}</Link>} />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <>
      <div className="referral-review-summary"><GraduationCap size={19} /><span>{t('universityReferralsCount', { count: data.totalCount })}</span><span>{t('pendingYourReviewInPage', { count: data.items.filter((item) => item.status === 'pendingRecruiter').length })}</span></div>
      <div className="university-referral-list">{data.items.map((item) => <article className="university-referral-row recruiter-referral-row" key={item.id}>
        <div className="university-referral-main"><span className="job-company">{t('universityReferredStudent', { university: item.universityName })}</span><h2><Link to={`/recruiter/jobs/${item.jobId}/applicants`}>{item.jobTitle}</Link></h2>
          <div className="referral-candidate"><div className="avatar-mark">{item.studentName.split(' ').slice(0, 2).map((name) => name[0]).join('')}</div><div><strong>{item.studentName}</strong><p>{item.headline ?? t('jobSeekerFallback')} · {item.location ?? t('locationUnspecified')}</p><a href={`mailto:${item.studentEmail}`} dir="ltr">{item.studentEmail}</a></div></div>
          {item.skills.length > 0 && <div className="university-skill-list">{item.skills.slice(0, 8).map((skill) => <span key={skill}>{skill}</span>)}</div>}
          <small>{t('referralReceivedAt', { date: formatDate(item.sentAt, locale) })}</small>
        </div>
        <div className="university-referral-actions"><StatusBadge value={item.status} />
          {item.status === 'pendingRecruiter' ? <><label className="referral-resume-field">{t('declineNoteForUniversity')}<TextInput value={declineNotes[item.id] ?? ''} onChange={(event) => setDeclineNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={500} /></label><Button disabled={respond.isPending} onClick={() => respond.mutate({ id: item.id, accept: true, reason: null })}>{t('approveAndSendInvite')}</Button><Button variant="danger" disabled={respond.isPending} onClick={() => respond.mutate({ id: item.id, accept: false, reason: declineNotes[item.id]?.trim() || null })}>{t('declineReferral')}</Button></> : item.status === 'pendingStudent' ? <small>{t('inviteSentToStudentNote')}</small> : item.status === 'studentAccepted' ? <Link className="text-link" to={`/recruiter/jobs/${item.jobId}/applicants`}>{t('openApplicationLink')} <DirectionalArrow size={15} /></Link> : null}
        </div>
      </article>)}</div>
      {data.totalCount > data.pageSize && <nav className="pagination-row" aria-label={t('recruiterReferralsPagination')}><Button variant="quiet" disabled={pageNumber <= 1} onClick={() => setPageNumber((value) => value - 1)}>{direction === 'rtl' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} {t('previous')}</Button><span>{t('pageOf', { page: data.page, total: Math.ceil(data.totalCount / data.pageSize) })}</span><Button variant="quiet" disabled={pageNumber * data.pageSize >= data.totalCount} onClick={() => setPageNumber((value) => value + 1)}>{t('next')} {direction === 'rtl' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</Button></nav>}
    </> : <EmptyState title={t('noRecruiterReferralsTitle')} body={t('noRecruiterReferralsBody')} action={<Link className="button button-secondary" to="/recruiter/jobs">{t('reviewPublishedJobs')}</Link>} />}
    <InlineError error={respond.error} />
  </main>
}

export function RecruiterApplicantProfile() {
  const { applicationId = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['applicant-profile', applicationId], queryFn: () => recruiterApi.applicantProfile(applicationId), enabled: Boolean(applicationId) })
  async function downloadResume() {
    try { const blob = await recruiterApi.applicantResume(applicationId); saveBlob(blob, `resume-${applicationId}.pdf`) } catch (reason) { window.alert(reason instanceof Error ? reason.message : 'تعذر تنزيل السيرة الذاتية.') }
  }
  if (isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  const levels: Record<string, string> = { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', expert: 'خبير' }
  return <main className="content-wrap"><button type="button" className="back-link" onClick={() => window.history.back()}><DirectionalArrow size={16} /> رجوع للمتقدمين</button>
    <PageTitle title={`${data.firstName} ${data.lastName}`} description={`${data.headline ?? 'باحث عن فرصة مهنية'} · ${data.location ?? 'الموقع غير محدد'}`} action={data.resumeId ? <Button variant="secondary" onClick={() => void downloadResume()}><Download size={15} /> تنزيل السيرة</Button> : undefined} />
    <section className="form-section"><StatusBadge value={data.status} /><p><a href={`mailto:${data.email}`} dir="ltr">{data.email}</a> · تاريخ التقديم: {formatDate(data.appliedAt)}</p>{data.summary && <p>{data.summary}</p>}</section>
    <div className="profile-sections"><section className="form-section"><h2>التعليم</h2>{data.education.length ? <div className="record-list">{data.education.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.degree} · {entry.fieldOfStudy}</strong><p>{entry.institution} · {formatDate(entry.startDate)} – {formatDate(entry.endDate)}</p></div></div>)}</div> : <p className="muted-copy">لا توجد بيانات تعليم.</p>}</section>
      <section className="form-section"><h2>الخبرة العملية</h2>{data.experience.length ? <div className="record-list">{data.experience.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.jobTitle} · {entry.employerName}</strong><p>{formatDate(entry.startDate)} – {entry.isCurrent ? 'حتى الآن' : formatDate(entry.endDate)}</p><p>{entry.description}</p></div></div>)}</div> : <p className="muted-copy">لا توجد خبرات.</p>}</section></div>
    <section className="form-section"><h2>المشاريع</h2>{data.projects.length ? <div className="record-list">{data.projects.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.description}</p>{entry.url && <a href={entry.url} target="_blank" rel="noopener noreferrer" dir="ltr">{entry.url}</a>}</div></div>)}</div> : <p className="muted-copy">لا توجد مشاريع.</p>}</section>
    <section className="form-section"><h2>المهارات</h2>{data.skills.length ? <div className="skill-records">{data.skills.map((skill) => <div className="skill-record" key={skill.skillId}><div><strong>{skill.name}</strong><span>{levels[skill.proficiency] ?? skill.proficiency} · {skill.yearsOfExperience} سنة</span></div></div>)}</div> : <p className="muted-copy">لا توجد مهارات.</p>}</section>
  </main>
}
