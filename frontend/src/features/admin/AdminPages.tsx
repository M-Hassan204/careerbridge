import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Building2, BriefcaseBusiness, GraduationCap, Plus, Search, Users } from 'lucide-react'
import { adminApi } from '@/api/admin'
import type { JobSummary, ReviewRequest, UniversityRequest } from '@/api/contracts'
import { Button, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextArea, TextInput } from '@/components/ui'
import { formatDate, formatMoney } from '@/lib/format'

const overviewKey = ['admin-overview'] as const
const companiesKey = ['admin-pending-companies'] as const
const pendingJobsKey = ['admin-pending-jobs'] as const
const usersKey = ['admin-users'] as const

export function AdminDashboard() {
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: overviewKey, queryFn: adminApi.overview })
  return <main className="content-wrap"><PageTitle title="إدارة المنصة" description="راجع الشركات والفرص قبل نشرها، وأدر حسابات المنصة وتصنيفاتها." />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : <>
      <section className="admin-overview"><div><Building2 /><span>شركات بانتظار المراجعة</span><strong>{data.pendingCompanies}</strong><Link to="/admin/companies">مراجعة الشركات <ArrowLeft size={14} /></Link></div><div><BriefcaseBusiness /><span>فرص بانتظار المراجعة</span><strong>{data.pendingJobs}</strong><Link to="/admin/jobs">مراجعة الفرص <ArrowLeft size={14} /></Link></div><div><GraduationCap /><span>فرص منشورة</span><strong>{data.publishedJobs}</strong><Link to="/admin/jobs">قائمة المراجعة <ArrowLeft size={14} /></Link></div><div><Users /><span>جامعات نشطة</span><strong>{data.activeUniversities}</strong><Link to="/admin/universities">إدارة الجامعات <ArrowLeft size={14} /></Link></div></section>
      <section className="admin-next"><h2>قوائم العمل</h2><p>ابدأ بالطلبات التي تنتظر قرار الإدارة. لن تظهر أي فرصة للعامة قبل اعتماد الشركة والفرصة.</p><div><Link to="/admin/companies" className="button button-secondary">الشركات المعلقة</Link><Link to="/admin/jobs" className="button button-secondary">الفرص المعلقة</Link><Link to="/admin/users" className="button button-secondary">إدارة المستخدمين</Link></div></section>
    </>}
  </main>
}

export function AdminCompanies() {
  const client = useQueryClient()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: companiesKey, queryFn: () => adminApi.pendingCompanies() })
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [actionError, setActionError] = useState<unknown>(null)
  const review = useMutation({ mutationFn: ({ id, request }: { id: string; request: ReviewRequest }) => adminApi.reviewCompany(id, request), onSuccess: async () => { setActionError(null); await client.invalidateQueries({ queryKey: companiesKey }); await client.invalidateQueries({ queryKey: overviewKey }) }, onError: setActionError })
  return <main className="content-wrap"><PageTitle title="مراجعة الشركات" description="اعتمد بيانات جهة العمل أو ارفضها مع توضيح السبب للشركة." />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <div className="review-list">{data.items.map((company) => <article className="review-row" key={company.id}><div className="review-details"><div className="review-heading"><Building2 size={20} /><h2>{company.name}</h2><StatusBadge value={company.reviewStatus} /></div><p>{company.industry} · {company.location}</p><p>{company.description}</p>{company.websiteUrl && <a href={company.websiteUrl} target="_blank" rel="noreferrer" dir="ltr">{company.websiteUrl}</a>}{company.contactPhone && <p>رقم التواصل: <span dir="ltr">{company.contactPhone}</span></p>}{company.reviewReason && <p className="review-reason">سبب سابق: {company.reviewReason}</p>}</div><div className="review-actions"><Field label="سبب الرفض (مطلوب عند الرفض)"><TextInput maxLength={500} value={reasons[company.id] ?? ''} onChange={(event) => setReasons({ ...reasons, [company.id]: event.target.value })} placeholder="اكتب سببًا واضحًا" /></Field><Button busy={review.isPending} onClick={() => review.mutate({ id: company.id, request: { approve: true, reason: null } })}>اعتماد الشركة</Button><Button variant="danger" disabled={review.isPending || !(reasons[company.id] ?? '').trim()} onClick={() => review.mutate({ id: company.id, request: { approve: false, reason: (reasons[company.id] ?? '').trim() } })}>رفض مع السبب</Button></div></article>)}</div> : <EmptyState title="لا توجد شركات بانتظار المراجعة" body="ستظهر هنا طلبات التسجيل الجديدة للشركات." />}
    <InlineError error={actionError} />
  </main>
}

export function AdminJobs() {
  const client = useQueryClient()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: pendingJobsKey, queryFn: () => adminApi.pendingJobs() })
  const [actionError, setActionError] = useState<unknown>(null)
  const review = useMutation({ mutationFn: ({ id, request }: { id: string; request: ReviewRequest }) => adminApi.reviewJob(id, request), onSuccess: async () => { setActionError(null); await client.invalidateQueries({ queryKey: pendingJobsKey }); await client.invalidateQueries({ queryKey: overviewKey }) }, onError: setActionError })
  return <main className="content-wrap"><PageTitle title="مراجعة الفرص" description="تحقق من تفاصيل الفرصة ومهاراتها قبل الموافقة على نشرها." />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <div className="review-list">{data.items.map((job) => <ReviewJobRow key={job.id} job={job} busy={review.isPending} onReview={(request) => review.mutate({ id: job.id, request })} />)}</div> : <EmptyState title="لا توجد فرص بانتظار المراجعة" body="ستظهر هنا الفرص التي أرسلتها الشركات بعد اعتماد حساباتها." />}
    <InlineError error={actionError} />
  </main>
}

function ReviewJobRow({ job, busy, onReview }: { job: JobSummary; busy: boolean; onReview: (request: ReviewRequest) => void }) {
  const [expanded, setExpanded] = useState(false)
  const [reason, setReason] = useState('')
  const details = useQuery({ queryKey: ['admin-job-review', job.id], queryFn: () => adminApi.jobReview(job.id), enabled: expanded })
  return <article className="review-row job-review-row"><div className="review-details"><div className="review-heading"><BriefcaseBusiness size={20} /><h2>{job.title}</h2><StatusBadge value={job.status} /></div><p>{job.companyName} · {job.categoryName} · {job.location}</p><p>{job.type === 'internship' ? 'تدريب' : 'وظيفة'} · {job.workMode === 'remote' ? 'عن بُعد' : job.workMode === 'hybrid' ? 'هجين' : 'من مقر الشركة'} · آخر موعد {formatDate(job.closingAt)}</p><p>{formatMoney(job.minimumSalary, job.maximumSalary, job.currency)}</p>{job.skills.length ? <div className="skill-tags">{job.skills.map((skill) => <span key={skill}>{skill}</span>)}</div> : <p className="muted-copy">لم تُحدد مهارات مطلوبة.</p>}<button className="text-link review-detail-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>{expanded ? 'إخفاء التفاصيل' : 'قراءة وصف الفرصة'} <ArrowLeft size={14} /></button>
    {expanded && (details.isPending ? <Loading label="جارٍ تحميل تفاصيل الفرصة…" /> : details.isError ? <ErrorState error={details.error} onRetry={() => void details.refetch()} /> : <div className="review-job-detail"><p><strong>الشركة:</strong> {details.data.companyName} · {details.data.companyLocation} <StatusBadge value={details.data.companyReviewStatus} /></p>{details.data.companyReviewStatus !== 'Approved' && <Notice kind="warning">لا يمكن نشر الفرصة قبل اعتماد الشركة.{details.data.companyReviewReason ? ` ${details.data.companyReviewReason}` : ''}</Notice>}<h3>وصف الفرصة</h3><p className="preserve-lines">{details.data.description}</p><div className="review-job-meta"><span>التصنيف: {details.data.categoryName}</span><span>النوع: {details.data.type === 'internship' ? 'تدريب' : 'وظيفة'}</span><span>النمط: {details.data.workMode === 'remote' ? 'عن بُعد' : details.data.workMode === 'hybrid' ? 'هجين' : 'من مقر الشركة'}</span><span>الموقع: {details.data.location}</span><span>الراتب: {formatMoney(details.data.minimumSalary, details.data.maximumSalary, details.data.currency)}</span><span>آخر موعد: {formatDate(details.data.closingAt)}</span></div></div>)}
    </div><div className="review-actions"><Field label="سبب الرفض (مطلوب عند الرفض)"><TextArea rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="اكتب سببًا واضحًا" /></Field><Button busy={busy} disabled={!details.data || details.data.companyReviewStatus !== 'Approved'} onClick={() => onReview({ approve: true, reason: null })}>الموافقة والنشر</Button><Button variant="danger" disabled={busy || !reason.trim()} onClick={() => onReview({ approve: false, reason: reason.trim() })}>رفض مع السبب</Button></div></article>
}

export function AdminUsers() {
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: [...usersKey, term], queryFn: () => adminApi.users(term) })
  const suspend = useMutation({ mutationFn: ({ id, suspended }: { id: string; suspended: boolean }) => adminApi.suspendUser(id, suspended), onSuccess: async () => { await client.invalidateQueries({ queryKey: usersKey }) } })
  const roles: Record<string, string> = { JobSeeker: 'باحث عن عمل', Recruiter: 'جهة عمل', Admin: 'مدير', UniversityRepresentative: 'ممثل جامعة' }
  return <main className="content-wrap"><PageTitle title="المستخدمون" description="ابحث عن الحسابات وفعّلها أو أوقفها عند الحاجة." />
    <form className="admin-search" onSubmit={(event) => { event.preventDefault(); setTerm(search.trim()) }}><Field label="البحث بالبريد أو الاسم"><div className="search-control"><Search size={17} /><TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="اكتب الاسم أو البريد الإلكتروني" /></div></Field><Button type="submit">بحث</Button></form>
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.items.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>المستخدم</th><th>نوع الحساب</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>{data.items.map((person) => <tr key={person.id}><td><strong>{person.firstName} {person.lastName}</strong><small dir="ltr">{person.email}</small></td><td>{person.roles.map((role) => roles[role] ?? role).join('، ')}</td><td><span className={`status-badge ${person.isSuspended ? 'status-bad' : 'status-good'}`}>{person.isSuspended ? 'موقوف' : 'نشط'}</span></td><td><Button variant={person.isSuspended ? 'secondary' : 'danger'} disabled={suspend.isPending} onClick={() => { const action = !person.isSuspended; if (window.confirm(`${action ? 'إيقاف' : 'إعادة تفعيل'} حساب ${person.firstName} ${person.lastName}؟`)) suspend.mutate({ id: person.id, suspended: action }) }}>{person.isSuspended ? 'إعادة التفعيل' : 'إيقاف الحساب'}</Button></td></tr>)}</tbody></table></div> : <EmptyState title="لا توجد حسابات مطابقة" body="تحقق من كتابة الاسم أو البريد الإلكتروني بطريقة صحيحة." />}
    <InlineError error={suspend.error} />
  </main>
}

export function AdminCatalog() {
  const client = useQueryClient()
  const categories = useQuery({ queryKey: ['admin-categories'], queryFn: adminApi.categories })
  const skills = useQuery({ queryKey: ['admin-skills'], queryFn: adminApi.skills })
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState('')
  const categoryCreate = useMutation({ mutationFn: ({ name, slug }: { name: string; slug: string }) => adminApi.createCategory(name, slug), onSuccess: async () => { setMessage('تم إنشاء التصنيف.'); await client.invalidateQueries({ queryKey: ['admin-categories'] }) }, onError: setError })
  const categoryUpdate = useMutation({ mutationFn: ({ id, name, slug, isActive }: { id: string; name: string; slug: string; isActive: boolean }) => adminApi.updateCategory(id, name, slug, isActive), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin-categories'] }); await client.invalidateQueries({ queryKey: ['job-categories'] }) }, onError: setError })
  const skillCreate = useMutation({ mutationFn: ({ name, categoryId }: { name: string; categoryId: string }) => adminApi.createSkill(name, categoryId), onSuccess: async () => { setMessage('تمت إضافة المهارة.'); await client.invalidateQueries({ queryKey: ['admin-skills'] }); await client.invalidateQueries({ queryKey: ['public-skills'] }) }, onError: setError })
  const skillUpdate = useMutation({ mutationFn: ({ id, name, categoryId, isActive }: { id: string; name: string; categoryId: string; isActive: boolean }) => adminApi.updateSkill(id, name, categoryId, isActive), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin-skills'] }); await client.invalidateQueries({ queryKey: ['public-skills'] }) }, onError: setError })
  const generalSkillsCategory = categories.data?.find((category) => category.slug === 'general-skills')
  const regularCategories = categories.data?.filter((category) => category.slug !== 'general-skills') ?? []
  const generalSkills = skills.data?.filter((skill) => skill.categoryId === generalSkillsCategory?.id) ?? []
  const regularSkills = skills.data?.filter((skill) => skill.categoryId !== generalSkillsCategory?.id) ?? []

  function createCategory(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const name = String(form.get('name') ?? '').trim(); const slug = String(form.get('slug') ?? '').trim(); if (name && slug) categoryCreate.mutate({ name, slug }) }
  function createSkill(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const name = String(form.get('name') ?? '').trim(); const categoryId = String(form.get('categoryId') ?? ''); if (name && categoryId) skillCreate.mutate({ name, categoryId }) }
  function createGeneralSkill(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const name = String(form.get('name') ?? '').trim(); if (name && generalSkillsCategory) skillCreate.mutate({ name, categoryId: generalSkillsCategory.id }) }
  const loading = categories.isPending || skills.isPending
  if (loading) return <main className="content-wrap"><Loading /></main>
  if (categories.isError || skills.isError) return <main className="content-wrap"><ErrorState error={categories.error ?? skills.error} onRetry={() => { void categories.refetch(); void skills.refetch() }} /></main>
  return <main className="content-wrap"><PageTitle title="التصنيفات" description="أدر تصنيفات الوظائف ومهاراتها." />{message && <Notice>{message}</Notice>}<InlineError error={error} />
    <div className="catalog-grid"><section className="form-section"><h2>التخصصات</h2><form className="compact-form catalog-create" onSubmit={createCategory}><Field label="اسم التصنيف"><TextInput name="name" required maxLength={100} /></Field><Field label="الرابط (بالإنجليزية)"><TextInput name="slug" dir="ltr" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="computer-science" /></Field><Button type="submit" variant="secondary" busy={categoryCreate.isPending}><Plus size={15} /> إضافة</Button></form><div className="catalog-list">{regularCategories.map((item) => <div className="catalog-row" key={item.id}><div><strong>{item.name}</strong><small dir="ltr">{item.slug}</small></div><Button variant={item.isActive === false ? 'secondary' : 'quiet'} onClick={() => categoryUpdate.mutate({ id: item.id, name: item.name, slug: item.slug, isActive: item.isActive === false })}>{item.isActive === false ? 'تفعيل' : 'إيقاف'}</Button></div>)}</div></section>
      <section className="form-section"><h2>مهارات التخصصات</h2><form className="compact-form catalog-create" onSubmit={createSkill}><Field label="اسم المهارة"><TextInput name="name" required maxLength={80} /></Field><Field label="التخصص"><SelectInput name="categoryId" required defaultValue=""><option value="">اختر التخصص</option>{regularCategories.filter((item) => item.isActive !== false).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field><Button type="submit" variant="secondary" busy={skillCreate.isPending}><Plus size={15} /> إضافة</Button></form><div className="catalog-list">{regularSkills.map((item) => <div className="catalog-row" key={item.id}><div><strong>{item.name}</strong><small>{categories.data.find((category) => category.id === item.categoryId)?.name ?? 'تصنيف غير متاح'}</small></div><SelectInput aria-label={`تخصص المهارة ${item.name}`} value={item.categoryId} disabled={skillUpdate.isPending} onChange={(event) => skillUpdate.mutate({ id: item.id, name: item.name, categoryId: event.target.value, isActive: item.isActive !== false })}>{regularCategories.map((category) => <option key={category.id} value={category.id} disabled={category.isActive === false}>{category.name}{category.isActive === false ? ' (موقوف)' : ''}</option>)}</SelectInput><Button variant={item.isActive === false ? 'secondary' : 'quiet'} disabled={skillUpdate.isPending} onClick={() => skillUpdate.mutate({ id: item.id, name: item.name, categoryId: item.categoryId, isActive: item.isActive === false })}>{item.isActive === false ? 'تفعيل' : 'إيقاف'}</Button></div>)}</div></section>
      <section className="form-section"><h2>المهارات العامة</h2><p>تظهر هذه المهارات في نموذج كل وظيفة أو تدريب، مهما كان تصنيفه.</p><form className="compact-form catalog-create" onSubmit={createGeneralSkill}><Field label="اسم المهارة العامة"><TextInput name="name" required maxLength={80} /></Field><Button type="submit" variant="secondary" busy={skillCreate.isPending} disabled={!generalSkillsCategory}><Plus size={15} /> إضافة مهارة عامة</Button></form>{!generalSkillsCategory && <Notice>فئة المهارات العامة غير مهيأة.</Notice>}<div className="catalog-list">{generalSkills.map((item) => <div className="catalog-row" key={item.id}><div><strong>{item.name}</strong><small>{item.isActive === false ? 'موقوفة' : 'متاحة لكل الفرص'}</small></div><Button variant={item.isActive === false ? 'secondary' : 'quiet'} disabled={skillUpdate.isPending} onClick={() => skillUpdate.mutate({ id: item.id, name: item.name, categoryId: item.categoryId, isActive: item.isActive === false })}>{item.isActive === false ? 'تفعيل' : 'إيقاف'}</Button></div>)}</div></section>
    </div>
  </main>
}

export function AdminUniversities() {
  const client = useQueryClient()
  const universities = useQuery({ queryKey: ['admin-universities'], queryFn: adminApi.universities })
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState('')
  const universityCreate = useMutation({ mutationFn: adminApi.createUniversity, onSuccess: async () => { setError(null); setMessage('تم تسجيل الجامعة.'); await client.invalidateQueries({ queryKey: ['admin-universities'] }); await client.invalidateQueries({ queryKey: ['public-universities'] }) }, onError: (reason) => { setMessage(''); setError(reason) } })
  const universityUpdate = useMutation({ mutationFn: ({ id, data }: { id: string; data: UniversityRequest }) => adminApi.updateUniversity(id, data), onSuccess: async () => { setError(null); await client.invalidateQueries({ queryKey: ['admin-universities'] }); await client.invalidateQueries({ queryKey: ['public-universities'] }) }, onError: setError })
  const representative = useMutation({
    mutationFn: adminApi.createUniversityRepresentative,
    onSuccess: () => {
      setError(null)
      setMessage('تم إنشاء حساب ممثل الجامعة. أرسل بيانات الدخول عبر قناة آمنة.')
    },
    onError: (reason) => {
      setMessage('')
      setError(reason)
    },
  })

  function createRepresentative(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const payload = {
      email: String(form.get('email') ?? '').trim(),
      password: String(form.get('password') ?? ''),
      firstName: String(form.get('firstName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      universityId: String(form.get('universityId') ?? ''),
    }
    representative.mutate(payload, { onSuccess: () => formElement.reset() })
  }

  function createUniversity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    universityCreate.mutate({ name: String(form.get('name') ?? '').trim(), location: String(form.get('location') ?? '').trim(), slug: String(form.get('slug') ?? '').trim(), isActive: true }, { onSuccess: () => formElement.reset() })
  }

  if (universities.isPending) return <main className="content-wrap"><Loading /></main>
  if (universities.isError) return <main className="content-wrap"><ErrorState error={universities.error} onRetry={() => void universities.refetch()} /></main>

  const activeUniversities = universities.data.filter((university) => university.isActive)

  return <main className="content-wrap">
    <PageTitle title="إدارة الجامعات" description="سجّل الجامعات وأدر حالتها وأنشئ حسابات ممثليها." action={<Link className="button button-secondary" to="/admin/catalog">إدارة التصنيفات</Link>} />
    {message && <Notice>{message}</Notice>}
    <InlineError error={error} />
    <section className="form-section admin-representative-form">
      <h2>الجامعات</h2>
      <form className="compact-form catalog-create" onSubmit={createUniversity}><Field label="اسم الجامعة"><TextInput name="name" required maxLength={160} /></Field><Field label="الموقع"><TextInput name="location" required maxLength={120} /></Field><Field label="الرابط"><TextInput name="slug" dir="ltr" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="cairo-university" /></Field><Button type="submit" variant="secondary" busy={universityCreate.isPending}><Plus size={15} /> تسجيل الجامعة</Button></form>
      <div className="catalog-list">{universities.data.map((item) => <div className="catalog-row" key={item.id}><div><strong>{item.name}</strong><small>{item.location} · {item.isActive ? 'نشطة' : 'موقوفة'}</small></div><Button variant="quiet" disabled={universityUpdate.isPending} onClick={() => universityUpdate.mutate({ id: item.id, data: { name: item.name, location: item.location, slug: item.slug, isActive: !item.isActive } })}>{item.isActive ? 'إيقاف' : 'تفعيل'}</Button></div>)}</div>
    </section>
    <section className="form-section admin-representative-form">
      <h2>إنشاء حساب ممثل جامعة</h2>
      <p>هذا الحساب تنشئه الإدارة فقط. بعد الإنشاء، أرسل بيانات الدخول للممثل عبر قناة آمنة.</p>
      {activeUniversities.length === 0 && <Notice>سجّل جامعة نشطة أولًا من قسم الجامعات في هذه الصفحة.</Notice>}
      <form className="stack-form" onSubmit={createRepresentative}>
        <div className="two-col-form">
          <Field label="الاسم الأول"><TextInput name="firstName" required maxLength={80} /></Field>
          <Field label="اسم العائلة"><TextInput name="lastName" required maxLength={80} /></Field>
          <Field label="البريد الإلكتروني"><TextInput name="email" type="email" dir="ltr" required /></Field>
          <Field label="كلمة مرور مؤقتة"><TextInput name="password" type="password" dir="ltr" required minLength={10} autoComplete="new-password" /></Field>
        </div>
        <Field label="الجامعة">
          <SelectInput name="universityId" required defaultValue="" disabled={activeUniversities.length === 0}>
            <option value="">اختر الجامعة</option>
            {activeUniversities.map((university) => <option key={university.id} value={university.id}>{university.name}</option>)}
          </SelectInput>
        </Field>
        <Button busy={representative.isPending} disabled={activeUniversities.length === 0}>إنشاء حساب ممثل الجامعة</Button>
      </form>
    </section>
  </main>
}
