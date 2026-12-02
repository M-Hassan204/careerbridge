import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BriefcaseBusiness, Building2, ChevronLeft, ChevronRight, Download, GraduationCap, Plus, UserRound, Users } from 'lucide-react'
import { jobsApi } from '@/api/jobs'
import { recruiterApi } from '@/api/recruiter'
import type { ApplicationStatus, CompanyRequest, JobForm } from '@/api/contracts'
import { companySchema, jobSchema } from '@/features/forms/schemas'
import { Button, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextArea, TextInput } from '@/components/ui'
import { formatDate, saveBlob } from '@/lib/format'

const companyKey = ['recruiter-company'] as const
const recruiterJobsKey = ['recruiter-jobs'] as const
const statusNames: Record<ApplicationStatus, string> = { submitted: 'تم التقديم', underReview: 'قيد المراجعة', accepted: 'قبول', rejected: 'رفض', withdrawn: 'منسحب' }

export function RecruiterDashboard() {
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
    if (!parsed.success) { setError(new Error('راجع بيانات الشركة المطلوبة، ثم حاول الحفظ.')); return }
    update.mutate(parsed.data)
  }
  if (company.isPending) return <main className="content-wrap"><Loading /></main>
  if (company.isError) return <main className="content-wrap"><ErrorState error={company.error} onRetry={() => void company.refetch()} /></main>
  return <main className="content-wrap"><PageTitle title="مساحة الشركة" description="أدر بيانات جهة العمل وفرصها وطلبات المتقدمين." action={<Link className="button button-primary" to="/recruiter/jobs"><Plus size={16} /> إدارة الفرص</Link>} />
    <section className="company-status-bar"><Building2 size={22} /><div><strong>{company.data.name}</strong><p>{company.data.industry} · {company.data.location}{company.data.contactPhone ? <> · <span dir="ltr">{company.data.contactPhone}</span></> : null}</p></div><StatusBadge value={company.data.reviewStatus} />{company.data.reviewStatus !== 'Approved' && <p className="review-hint">لن تظهر فرصك للباحثين قبل اعتماد الشركة. {company.data.reviewReason ? `السبب: ${company.data.reviewReason}` : 'تتم مراجعة بيانات الشركة من إدارة المنصة.'}</p>}</section>
    <div className="dashboard-columns recruiter-columns"><section className="form-section"><h2>بيانات الشركة</h2><form className="stack-form" onSubmit={(event) => void submit(event)}><Field label="اسم الشركة"><TextInput name="name" defaultValue={company.data.name} maxLength={160} required /></Field><div className="two-col-form"><Field label="المجال"><TextInput name="industry" defaultValue={company.data.industry} maxLength={100} required /></Field><Field label="الموقع"><TextInput name="location" defaultValue={company.data.location} maxLength={120} required /></Field></div><Field label="الموقع الإلكتروني"><TextInput type="url" name="websiteUrl" defaultValue={company.data.websiteUrl ?? ''} dir="ltr" /></Field><Field label="رقم التواصل"><TextInput type="tel" name="contactPhone" defaultValue={company.data.contactPhone ?? ''} dir="ltr" maxLength={40} placeholder="+20 100 000 0000" /></Field><Field label="نبذة عن الشركة"><TextArea name="description" defaultValue={company.data.description} maxLength={2000} rows={4} required /></Field><InlineError error={error ?? update.error} />{saved && <Notice>تم تحديث بيانات الشركة.</Notice>}<Button busy={update.isPending}>حفظ البيانات</Button></form></section>
      <section className="dashboard-aside"><h2>فرصك الحالية</h2>{jobs.isPending ? <Loading /> : jobs.isError ? <ErrorState error={jobs.error} onRetry={() => void jobs.refetch()} /> : jobs.data.items.length ? <div className="record-list">{jobs.data.items.slice(0, 5).map((job) => <div className="record-row" key={job.id}><div><Link className="row-title" to={`/recruiter/jobs/${job.id}/applicants`}>{job.title}</Link><p>{job.categoryName} · {job.location}</p></div><StatusBadge value={job.status} /></div>)}</div> : <EmptyState title="لا توجد فرص بعد" body="أنشئ مسودة فرصة ثم أرسلها لمراجعة الإدارة." action={<Link className="button button-secondary" to="/recruiter/jobs">إضافة فرصة</Link>} />}</section></div>
  </main>
}

export function RecruiterJobs() {
  const client = useQueryClient()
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
    if (!parsed.success) { setFormError(new Error('راجع بيانات الفرصة والتواريخ ونطاق الراتب.')); return }
    if (editing && editing !== 'new') update.mutate({ id: editing, data: parsed.data })
    else create.mutate(parsed.data)
  }

  if (isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  return <main className="content-wrap"><PageTitle title="فرص الشركة" description="أنشئ فرصة، راجع تفاصيلها، ثم أرسلها للمراجعة قبل نشرها." action={<Button onClick={() => { create.reset(); update.reset(); setFormError(null); setEditing('new') }}><Plus size={16} /> فرصة جديدة</Button>} />
    {saved && <Notice>تم حفظ الفرصة.</Notice>}
    {page.items.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>الفرصة</th><th>الموقع</th><th>آخر موعد</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>{page.items.map((job) => <tr key={job.id}><td><strong>{job.title}</strong><small>{job.categoryName} · {job.type === 'internship' ? 'تدريب' : 'وظيفة'}</small></td><td>{job.location}</td><td>{formatDate(job.closingAt)}</td><td><StatusBadge value={job.status} />{job.reviewReason && <small className="table-reason">{job.reviewReason}</small>}</td><td><div className="table-actions">{['draft', 'rejected'].includes(job.status) && <button className="text-link" onClick={() => { setEditing(job.id); setFormError(null) }}>تعديل</button>}{job.status === 'draft' || job.status === 'rejected' ? <button className="text-link" disabled={submitForReview.isPending} onClick={() => submitForReview.mutate(job.id)}>إرسال للمراجعة</button> : null}{job.status === 'published' && <Link className="text-link" to={`/recruiter/jobs/${job.id}/applicants`}><Users size={14} /> المتقدمون</Link>}{['published', 'pendingReview'].includes(job.status) && <button className="text-link text-danger" onClick={() => { if (window.confirm('إغلاق الفرصة؟ لن تستقبل طلبات جديدة.')) close.mutate(job.id) }}>إغلاق</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="لم تنشئ فرصًا بعد" body="أضف تفاصيل فرصة العمل أو التدريب، ثم أرسلها إلى الإدارة للمراجعة." action={<Button onClick={() => setEditing('new')}><Plus size={16} /> إنشاء فرصة</Button>} />}
    {(editing === 'new' || editing) && <section className="form-section job-editor"><div className="section-heading"><div><h2>{editing === 'new' ? 'إنشاء فرصة' : 'تعديل الفرصة'}</h2><p>الفرص الجديدة تبدأ كمسودات ولا تظهر للعامة قبل الموافقة.</p></div><button className="text-link" onClick={() => setEditing('')}>إغلاق</button></div>
      {editing !== 'new' && editJob.isPending ? <Loading /> : editing !== 'new' && editJob.isError ? <ErrorState error={editJob.error} onRetry={() => void editJob.refetch()} /> : <form className="stack-form" onSubmit={(event) => void saveJob(event)}>
        <JobEditorFields categories={categories} skills={skills} initial={editing !== 'new' ? editJob.data : undefined} />
        <InlineError error={formError ?? create.error ?? update.error} /><Button busy={create.isPending || update.isPending}>حفظ المسودة</Button>
      </form>}
    </section>}
    <InlineError error={submitForReview.error ?? close.error} />
  </main>
}

function JobEditorFields({ categories, skills, initial }: { categories: { id: string; name: string; slug?: string }[]; skills: { id: string; name: string; categoryId: string; categorySlug?: string }[]; initial?: { categoryId: string; title: string; description: string; location: string; type: JobForm['type']; workMode: JobForm['workMode']; minimumSalary: number | null; maximumSalary: number | null; closingAt: string | null; skillIds: string[] } }) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(initial?.categoryId ?? '')
  const [selectedSkillIds, setSelectedSkillIds] = useState(initial?.skillIds ?? [])
  const generalSkills = skills.filter((skill) => skill.categorySlug === 'general-skills')
  const categorySkills = skills.filter((skill) => skill.categoryId === selectedCategoryId)

  return <><div className="two-col-form"><Field label="عنوان الفرصة"><TextInput name="title" defaultValue={initial?.title} maxLength={160} required /></Field><Field label="التصنيف"><SelectInput name="categoryId" value={selectedCategoryId} onChange={(event) => { const categoryId = event.target.value; setSelectedCategoryId(categoryId); setSelectedSkillIds((current) => current.filter((id) => skills.some((skill) => skill.id === id && (skill.categorySlug === 'general-skills' || skill.categoryId === categoryId)))) }} required><option value="">اختر تصنيفًا</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</SelectInput></Field><Field label="نوع الفرصة"><SelectInput name="type" defaultValue={initial?.type ?? 'job'}><option value="job">وظيفة</option><option value="internship">تدريب</option></SelectInput></Field><Field label="نمط العمل"><SelectInput name="workMode" defaultValue={initial?.workMode ?? 'onSite'}><option value="onSite">من مقر الشركة</option><option value="hybrid">هجين</option><option value="remote">عن بُعد</option></SelectInput></Field><Field label="الموقع"><TextInput name="location" defaultValue={initial?.location} maxLength={120} required /></Field><Field label="آخر موعد للتقديم"><TextInput type="date" name="closingAt" defaultValue={initial?.closingAt?.slice(0, 10)} /></Field><Field label="الحد الأدنى للراتب (جنيه) اختياري"><TextInput type="number" min="0" step="1" name="minimumSalary" defaultValue={initial?.minimumSalary ?? ''} /></Field><Field label="الحد الأقصى للراتب (جنيه) اختياري"><TextInput type="number" min="0" step="1" name="maximumSalary" defaultValue={initial?.maximumSalary ?? ''} /></Field></div>
    <Field label="وصف الفرصة"><TextArea name="description" defaultValue={initial?.description} rows={7} maxLength={5000} required /></Field>
    <fieldset className="skill-checks"><legend>المهارات العامة (متاحة لكل الفرص)</legend>{generalSkills.length ? <div className="check-grid">{generalSkills.map((skill) => <label key={skill.id}><input type="checkbox" name="skillIds" value={skill.id} checked={selectedSkillIds.includes(skill.id)} onChange={(event) => setSelectedSkillIds((current) => event.target.checked ? [...current, skill.id] : current.filter((id) => id !== skill.id))} /><span>{skill.name}</span></label>)}</div> : <p>المهارات العامة غير متاحة حاليًا.</p>}</fieldset>
    <fieldset className="skill-checks"><legend>مهارات التخصص</legend>{!selectedCategoryId ? <p>اختر تصنيفًا لعرض مهاراته.</p> : categorySkills.length ? <div className="check-grid">{categorySkills.map((skill) => <label key={skill.id}><input type="checkbox" name="skillIds" value={skill.id} checked={selectedSkillIds.includes(skill.id)} onChange={(event) => setSelectedSkillIds((current) => event.target.checked ? [...current, skill.id] : current.filter((id) => id !== skill.id))} /><span>{skill.name}</span></label>)}</div> : <p>لا توجد مهارات متاحة لهذا التصنيف.</p>}</fieldset>
  </>
}

export function RecruiterApplicants() {
  const { jobId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const filter = params.get('status') as ApplicationStatus | null
  const client = useQueryClient()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['job-applicants', jobId, filter], queryFn: () => recruiterApi.applicants(jobId, 1, filter ?? undefined), enabled: Boolean(jobId) })
  const update = useMutation({ mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) => recruiterApi.updateApplication(id, status), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['job-applicants', jobId] }) } })
  async function downloadResume(applicationId: string) {
    try { const blob = await recruiterApi.applicantResume(applicationId); saveBlob(blob, `resume-${applicationId}.pdf`) } catch (reason) { window.alert(reason instanceof Error ? reason.message : 'تعذر تنزيل السيرة الذاتية.') }
  }
  return <main className="content-wrap"><Link className="back-link" to="/recruiter/jobs"><ArrowLeft size={16} /> فرص الشركة</Link><PageTitle title="المتقدمون" description="راجع الطلبات، وحمّل السير المرفقة، وحدّث حالة كل طلب." />
    <div className="filter-row"><label>تصفية حسب الحالة <SelectInput value={filter ?? ''} onChange={(event) => { const next = new URLSearchParams(params); if (event.target.value) next.set('status', event.target.value); else next.delete('status'); setParams(next) }}><option value="">كل الحالات</option>{Object.entries(statusNames).filter(([key]) => key !== 'withdrawn').map(([key, name]) => <option key={key} value={key}>{name}</option>)}</SelectInput></label></div>
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <div className="applicant-list">{data.items.map((person) => <article className="applicant-row" key={person.id}><div className="applicant-person"><div className="avatar-mark">{person.firstName.slice(0, 1)}{person.lastName.slice(0, 1)}</div><div><h2>{person.firstName} {person.lastName}</h2><p>{person.headline ?? 'باحث عن فرصة مهنية'} · {person.location ?? 'الموقع غير محدد'}</p><a href={`mailto:${person.email}`} dir="ltr">{person.email}</a><small>تاريخ التقديم: {formatDate(person.appliedAt)}</small></div></div><div className="applicant-actions"><StatusBadge value={person.status} /><Link className="button button-secondary" to={`/recruiter/applications/${person.id}/profile`}><UserRound size={15} /> عرض الملف</Link>{person.resumeId && <Button variant="secondary" onClick={() => void downloadResume(person.id)}><Download size={15} /> تنزيل السيرة</Button>}{person.status === 'submitted' && <Button variant="quiet" disabled={update.isPending} onClick={() => update.mutate({ id: person.id, status: 'underReview' })}>بدء المراجعة</Button>}{['submitted', 'underReview'].includes(person.status) && <><Button variant="primary" disabled={update.isPending} onClick={() => update.mutate({ id: person.id, status: 'accepted' })}>قبول</Button><Button variant="danger" disabled={update.isPending} onClick={() => { if (window.confirm(`رفض طلب ${person.firstName} ${person.lastName}؟`)) update.mutate({ id: person.id, status: 'rejected' }) }}>رفض</Button></>}</div>{person.coverLetter && <div className="cover-letter"><strong>رسالة التقديم</strong><p>{person.coverLetter}</p></div>}</article>)}</div> : <EmptyState title="لا يوجد متقدمون بهذه الحالة" body="ستظهر الطلبات هنا بعد أن يتقدم الباحثون للفرصة." />}
    <InlineError error={update.error} />
  </main>
}

export function RecruiterUniversityReferrals() {
  const client = useQueryClient()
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

  return <main className="content-wrap"><PageTitle title="ترشيحات الجامعات" description="راجع الطلاب الذين رشحتهم الجامعات لفرصك. اعتماد الترشيح يرسل دعوة مشاركة للطالب؛ وقبوله ينشئ طلب تقديم في قائمة المتقدمين." action={<Link className="button button-secondary" to="/recruiter/jobs"><BriefcaseBusiness size={16} /> فرص الشركة</Link>} />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <>
      <div className="referral-review-summary"><GraduationCap size={19} /><span>{data.totalCount} ترشيح من جامعات</span><span>{data.items.filter((item) => item.status === 'pendingRecruiter').length} بانتظار مراجعتك في هذه الصفحة</span></div>
      <div className="university-referral-list">{data.items.map((item) => <article className="university-referral-row recruiter-referral-row" key={item.id}>
        <div className="university-referral-main"><span className="job-company">{item.universityName} رشحت الطالب لهذه الفرصة</span><h2><Link to={`/recruiter/jobs/${item.jobId}/applicants`}>{item.jobTitle}</Link></h2>
          <div className="referral-candidate"><div className="avatar-mark">{item.studentName.split(' ').slice(0, 2).map((name) => name[0]).join('')}</div><div><strong>{item.studentName}</strong><p>{item.headline ?? 'باحث عن فرصة مهنية'} · {item.location ?? 'الموقع غير محدد'}</p><a href={`mailto:${item.studentEmail}`} dir="ltr">{item.studentEmail}</a></div></div>
          {item.skills.length > 0 && <div className="university-skill-list">{item.skills.slice(0, 8).map((skill) => <span key={skill}>{skill}</span>)}</div>}
          <small>وصل الترشيح {formatDate(item.sentAt)}</small>
        </div>
        <div className="university-referral-actions"><StatusBadge value={item.status} />
          {item.status === 'pendingRecruiter' ? <><label className="referral-resume-field">ملاحظة للجامعة عند الرفض (اختياري)<TextInput value={declineNotes[item.id] ?? ''} onChange={(event) => setDeclineNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={500} /></label><Button disabled={respond.isPending} onClick={() => respond.mutate({ id: item.id, accept: true, reason: null })}>اعتماد وإرسال دعوة</Button><Button variant="danger" disabled={respond.isPending} onClick={() => respond.mutate({ id: item.id, accept: false, reason: declineNotes[item.id]?.trim() || null })}>رفض الترشيح</Button></> : item.status === 'pendingStudent' ? <small>وصلت دعوة المشاركة للطالب. ستظهر في طلبات المتقدمين إذا قبل.</small> : item.status === 'studentAccepted' ? <Link className="text-link" to={`/recruiter/jobs/${item.jobId}/applicants`}>فتح طلب التقديم <ArrowLeft size={15} /></Link> : null}
        </div>
      </article>)}</div>
      {data.totalCount > data.pageSize && <nav className="pagination-row" aria-label="صفحات ترشيحات الجامعات"><Button variant="quiet" disabled={pageNumber <= 1} onClick={() => setPageNumber((value) => value - 1)}><ChevronRight size={16} /> السابق</Button><span>صفحة {data.page} من {Math.ceil(data.totalCount / data.pageSize)}</span><Button variant="quiet" disabled={pageNumber * data.pageSize >= data.totalCount} onClick={() => setPageNumber((value) => value + 1)}>التالي <ChevronLeft size={16} /></Button></nav>}
    </> : <EmptyState title="لا توجد ترشيحات من الجامعات" body="عندما ترشح جامعة طالبًا لفرصة منشورة تملكها، سيظهر الترشيح هنا لمراجعته." action={<Link className="button button-secondary" to="/recruiter/jobs">مراجعة الفرص المنشورة</Link>} />}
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
  return <main className="content-wrap"><button type="button" className="back-link" onClick={() => window.history.back()}><ArrowLeft size={16} /> رجوع للمتقدمين</button>
    <PageTitle title={`${data.firstName} ${data.lastName}`} description={`${data.headline ?? 'باحث عن فرصة مهنية'} · ${data.location ?? 'الموقع غير محدد'}`} action={data.resumeId ? <Button variant="secondary" onClick={() => void downloadResume()}><Download size={15} /> تنزيل السيرة</Button> : undefined} />
    <section className="form-section"><StatusBadge value={data.status} /><p><a href={`mailto:${data.email}`} dir="ltr">{data.email}</a> · تاريخ التقديم: {formatDate(data.appliedAt)}</p>{data.summary && <p>{data.summary}</p>}</section>
    <div className="profile-sections"><section className="form-section"><h2>التعليم</h2>{data.education.length ? <div className="record-list">{data.education.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.degree} · {entry.fieldOfStudy}</strong><p>{entry.institution} · {formatDate(entry.startDate)} – {formatDate(entry.endDate)}</p></div></div>)}</div> : <p className="muted-copy">لا توجد بيانات تعليم.</p>}</section>
      <section className="form-section"><h2>الخبرة العملية</h2>{data.experience.length ? <div className="record-list">{data.experience.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.jobTitle} · {entry.employerName}</strong><p>{formatDate(entry.startDate)} – {entry.isCurrent ? 'حتى الآن' : formatDate(entry.endDate)}</p><p>{entry.description}</p></div></div>)}</div> : <p className="muted-copy">لا توجد خبرات.</p>}</section></div>
    <section className="form-section"><h2>المشاريع</h2>{data.projects.length ? <div className="record-list">{data.projects.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.description}</p>{entry.url && <a href={entry.url} target="_blank" rel="noopener noreferrer" dir="ltr">{entry.url}</a>}</div></div>)}</div> : <p className="muted-copy">لا توجد مشاريع.</p>}</section>
    <section className="form-section"><h2>المهارات</h2>{data.skills.length ? <div className="skill-records">{data.skills.map((skill) => <div className="skill-record" key={skill.skillId}><div><strong>{skill.name}</strong><span>{levels[skill.proficiency] ?? skill.proficiency} · {skill.yearsOfExperience} سنة</span></div></div>)}</div> : <p className="muted-copy">لا توجد مهارات.</p>}</section>
  </main>
}
