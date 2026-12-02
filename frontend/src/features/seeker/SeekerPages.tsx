import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, Download, FileText, Pencil, Plus, Sparkles, Trash2, UserRound, Users } from 'lucide-react'
import { jobsApi } from '@/api/jobs'
import { seekerApi } from '@/api/seeker'
import type { ProfileUpdate, ResumeContent, ResumeRequest, UserSkillRequest } from '@/api/contracts'
import { profileSchema, educationSchema, experienceSchema, projectSchema, resumeSchema } from '@/features/forms/schemas'
import { useAuth } from '@/features/auth/useAuth'
import { Button, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextArea, TextInput } from '@/components/ui'
import { JobList, JourneyPath } from '@/features/jobs/PublicJobs'
import { SaveJobButton } from '@/components/SaveJobButton'
import { formatDate, saveBlob } from '@/lib/format'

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
  const profile = useQuery({ queryKey: profileKey, queryFn: seekerApi.profile })
  const applications = useQuery({ queryKey: applicationsKey, queryFn: seekerApi.applications })
  const skills = useQuery({ queryKey: skillsKey, queryFn: seekerApi.skills })
  const latest = applications.data?.slice(0, 3) ?? []
  const complete = profile.data ? [profile.data.headline, profile.data.summary, profile.data.location].filter(Boolean).length : 0
  const step = applications.data?.length ? 3 : skills.data?.length ? 1 : complete > 0 ? 1 : 0
  return <main className="content-wrap">
    <PageTitle title={`أهلًا ${user?.firstName ?? ''}`} description="تابع ملفك المهني وفرصك وطلباتك من مكان واحد." action={<Link className="button button-primary" to="/jobs">استكشف الفرص <ArrowLeft size={16} /></Link>} />
    <section className="journey-section dashboard-journey"><div className="section-heading"><div><h2>رحلتك المهنية</h2><p>أكمل ملفك وأضف مهاراتك لتساعد أصحاب العمل على فهم خبرتك.</p></div><Link className="text-link" to="/seeker/profile">إكمال الملف <ArrowLeft size={15} /></Link></div><JourneyPath active={step} /></section>
    <div className="dashboard-columns"><section><div className="section-heading"><div><h2>أحدث طلباتي</h2><p>حالة كل طلب كما حدّثتها جهة العمل.</p></div><Link className="text-link" to="/seeker/applications">كل الطلبات <ArrowLeft size={15} /></Link></div>
      {applications.isPending ? <Loading /> : applications.isError ? <ErrorState error={applications.error} onRetry={() => void applications.refetch()} /> : latest.length ? <div className="application-list">{latest.map((item) => <div className="application-row" key={item.id}><div><Link className="row-title" to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link><p>{item.companyName} · تم التقديم {formatDate(item.appliedAt)}</p></div><StatusBadge value={item.status} /></div>)}</div> : <EmptyState title="لم ترسل طلبات بعد" body="ابدأ بتصفح الفرص المنشورة وقدّم للفرصة المناسبة." action={<Link className="button button-secondary" to="/jobs">تصفح الفرص</Link>} />}</section>
      <aside className="dashboard-aside"><h2>روابط سريعة</h2><Link to="/seeker/profile"><UserRound size={17} /> تحديث الملف والمهارات</Link><Link to="/seeker/recommendations"><Sparkles size={17} /> فرص تناسب مهاراتك</Link><Link to="/seeker/saved-jobs"><Bookmark size={17} /> الفرص المحفوظة</Link><Link to="/seeker/referrals"><Users size={17} /> دعوات الشركات من الجامعة</Link><Link to="/seeker/resumes"><FileText size={17} /> إنشاء أو تنزيل السيرة الذاتية</Link></aside></div>
  </main>
}

export function SeekerSavedJobs() {
  const { user } = useAuth()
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
    <PageTitle title="الفرص المحفوظة" description="احتفظ بالفرص التي تهمك وارجع إليها قبل انتهاء موعد التقديم." action={<Link className="button button-secondary" to="/jobs">استكشاف فرص أخرى <ArrowLeft size={16} /></Link>} />
    {!data.totalCount ? <EmptyState title="قائمتك فارغة الآن" body="احفظ أي فرصة مناسبة من صفحة البحث أو تفاصيل الفرصة لتجدها هنا لاحقًا." action={<Link className="button button-primary" to="/jobs">تصفح الفرص</Link>} /> : <>
      {available.length > 0 && <section><div className="results-heading"><h2>متاحة للتقديم</h2><span>{available.length} في هذه الصفحة</span></div><JobList jobs={available} onRemoveSaved={() => {
        if (data.totalCount <= (page - 1) * data.pageSize + 1) setPage((current) => Math.max(1, current - 1))
      }} /></section>}
      {unavailable.length > 0 && <section className="saved-unavailable-section"><div className="results-heading"><h2>لم تعد متاحة</h2><span>يمكنك إزالة العناصر من القائمة</span></div><div className="saved-unavailable-list">{unavailable.map((item) => <article className="saved-unavailable-row" key={item.jobId}>
        <div><strong>الفرصة لم تعد متاحة</strong><p>قد تكون انتهت أو أوقفتها جهة العمل، لذلك لا تظهر تفاصيلها أو بيانات الشركة.</p><small>أُضيفت للمحفوظات {formatDate(item.savedAt)}</small></div>
        <button className="text-link text-danger" type="button" disabled={removeUnavailable.isPending} onClick={() => removeUnavailable.mutate(item.jobId, { onSuccess: () => {
          if (data.totalCount <= (page - 1) * data.pageSize + 1) setPage((current) => Math.max(1, current - 1))
        } })}>إزالة</button>
      </article>)}</div><InlineError error={removeUnavailable.error} /></section>}
      {pageCount > 1 && <nav className="pagination-row" aria-label="صفحات الفرص المحفوظة"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>السابق</Button><span>صفحة {page} من {pageCount}</span><Button variant="secondary" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>التالي</Button></nav>}
    </>}
  </main>
}

export function SeekerProfile() {
  const { hash } = useLocation()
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
      setProfileError(new Error(missingUniversityId ? 'أدخل رقمك الجامعي لإرسال طلب الارتباط.' : 'راجع بيانات الملف ثم حاول الحفظ مرة أخرى.'))
      return
    }
    profileMutation.mutate(parsed.data)
  }

  async function submitEducation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setEducationError(null)
    const formElement = event.currentTarget
    const values = new FormData(formElement)
    const parsed = educationSchema.safeParse({ institution: values.get('institution'), degree: values.get('degree'), fieldOfStudy: values.get('fieldOfStudy'), startDate: values.get('startDate'), endDate: String(values.get('endDate') ?? '') || null })
    if (!parsed.success) { setEducationError(new Error('أكمل بيانات التعليم وتأكد من ترتيب التواريخ.')); return }
    if (editingEducation) updateEducation.mutate({ id: editingEducation, data: parsed.data }, { onSuccess: () => { formElement.reset(); setEditingEducation('') } })
    else addEducation.mutate(parsed.data, { onSuccess: () => formElement.reset() })
  }

  async function submitExperience(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setExperienceError(null)
    const formElement = event.currentTarget
    const values = new FormData(formElement)
    const current = values.get('isCurrent') === 'on'
    const parsed = experienceSchema.safeParse({ employerName: values.get('employerName'), jobTitle: values.get('jobTitle'), description: values.get('description'), startDate: values.get('startDate'), endDate: current ? null : String(values.get('endDate') ?? '') || null, isCurrent: current })
    if (!parsed.success) { setExperienceError(new Error('أكمل بيانات الخبرة وحدد تاريخ النهاية أو اختر أنها خبرة حالية.')); return }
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
  return <main className="content-wrap"><PageTitle title="ملفي المهني" description="احتفظ ببياناتك وخبراتك ومهاراتك محدثة لتقديم صورة واضحة عن مسارك." />
    <section className="form-section"><h2>البيانات المهنية</h2><p>بيانات التواصل الأساسية مرتبطة بحسابك ولا تظهر إلا ضمن الطلبات التي ترسلها.</p><form className="stack-form" onSubmit={(event) => void saveProfile(event)}>
      <div className="two-col-form"><Field label="المسمى المهني"><TextInput name="headline" defaultValue={item.headline ?? ''} maxLength={120} placeholder="مثال: خريج هندسة برمجيات" /></Field><Field label="الموقع"><TextInput name="location" defaultValue={item.location ?? ''} maxLength={120} placeholder="المدينة" /></Field></div>
      <Field label="نبذة مهنية"><TextArea name="summary" defaultValue={item.summary ?? ''} rows={4} maxLength={2000} placeholder="اكتب نبذة مختصرة عن اهتمامك وخبراتك…" /></Field>
      <div className="university-link-settings"><Field label="الجامعة" hint="سيظهر طلبك لممثل الجامعة لمراجعته."><SelectInput name="universityId" defaultValue={item.universityId ?? ''}><option value="">لا أرغب في ربط الجامعة</option>{universities.data?.filter((university) => university.isActive).map((university) => <option key={university.id} value={university.id}>{university.name}</option>)}</SelectInput></Field>
        <Field label="رقم الطالب الجامعي" hint="مطلوب عند اختيار جامعة، ولا يظهر إلا لممثلها."><TextInput name="universityStudentId" defaultValue={item.universityStudentId ?? ''} maxLength={80} autoComplete="off" dir="auto" placeholder="مثال: 2026-12345" /></Field>
        <div className="university-consents"><label className="consent-field"><input type="checkbox" name="consent" defaultChecked={item.universityRecommendationsConsent} /><span>أوافق على طلب الربط واستقبال فرص الجامعة. بعد القبول يرى الممثل اسمي وبريدي ورقم الطالب ومعلوماتي المهنية الأساسية.</span></label><label className="consent-field"><input type="checkbox" name="referralConsent" defaultChecked={item.universityReferralConsent} /><span>أسمح للجامعة بترشيح ملفي المهني الأساسي لشركات الوظائف والتدريب. أستطيع قبول دعوة الشركة أو رفضها.</span></label>
        </div></div>
      {item.universityId && <div className="university-affiliation-state"><StatusBadge value={item.universityAffiliationStatus} /><span>{item.universityAffiliationStatus === 'pending' ? 'لن تظهر ترشيحات الجامعة قبل اعتماد طلب الربط.' : item.universityAffiliationStatus === 'rejected' ? item.universityReviewNote ?? 'يمكنك تحديث بيانات الجامعة وإعادة إرسال الطلب.' : item.universityAffiliationStatus === 'approved' ? `ملفك مرتبط بـ ${item.universityName}.` : 'أرسل طلب الربط لمراجعته.'}</span></div>}
      <InlineError error={profileError ?? profileMutation.error} />{profileSaved && <Notice>تم حفظ بيانات ملفك.</Notice>}<Button busy={profileMutation.isPending}>حفظ بيانات الملف</Button>
    </form></section>
    <div className="profile-sections"><section className="form-section"><h2>التعليم</h2>{education.isPending ? <Loading /> : education.isError ? <ErrorState error={education.error} onRetry={() => void education.refetch()} /> : education.data?.length ? <div className="record-list">{education.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.degree} · {entry.fieldOfStudy}</strong><p>{entry.institution} · {formatDate(entry.startDate)} – {formatDate(entry.endDate)}</p></div><div className="record-actions"><button className="icon-button" aria-label={`تعديل ${entry.institution}`} onClick={() => setEditingEducation(entry.id)}><Pencil size={16} /></button><button className="icon-button danger-icon" aria-label={`حذف ${entry.institution}`} onClick={() => { if (window.confirm('حذف سجل التعليم؟')) deleteEducation.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">لم تضف سجلًا تعليميًا بعد.</p>}
      <form className="compact-form" key={editingEducation || 'new-education'} onSubmit={(event) => void submitEducation(event)}><div className="two-col-form"><Field label="الجامعة أو المؤسسة"><TextInput name="institution" defaultValue={educationEdit?.institution} required maxLength={160} /></Field><Field label="الدرجة العلمية"><TextInput name="degree" defaultValue={educationEdit?.degree} required maxLength={120} placeholder="بكالوريوس" /></Field><Field label="التخصص"><TextInput name="fieldOfStudy" defaultValue={educationEdit?.fieldOfStudy} required maxLength={120} /></Field><Field label="من"><TextInput type="date" name="startDate" defaultValue={educationEdit?.startDate} required /></Field><Field label="حتى (اختياري)"><TextInput type="date" name="endDate" defaultValue={educationEdit?.endDate ?? ''} /></Field></div><InlineError error={educationError ?? addEducation.error ?? updateEducation.error} /><div className="form-buttons"><Button variant="secondary" busy={addEducation.isPending || updateEducation.isPending}>{editingEducation ? 'حفظ سجل التعليم' : <><Plus size={16} /> إضافة تعليم</>}</Button>{editingEducation && <Button type="button" variant="quiet" onClick={() => setEditingEducation('')}>إلغاء التعديل</Button>}</div></form>
    </section>
    <section className="form-section"><h2>الخبرة العملية</h2>{experience.isPending ? <Loading /> : experience.isError ? <ErrorState error={experience.error} onRetry={() => void experience.refetch()} /> : experience.data?.length ? <div className="record-list">{experience.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.jobTitle} · {entry.employerName}</strong><p>{formatDate(entry.startDate)} – {entry.isCurrent ? 'حتى الآن' : formatDate(entry.endDate)}</p><p>{entry.description}</p></div><div className="record-actions"><button className="icon-button" aria-label={`تعديل ${entry.jobTitle}`} onClick={() => setEditingExperience(entry.id)}><Pencil size={16} /></button><button className="icon-button danger-icon" aria-label={`حذف ${entry.jobTitle}`} onClick={() => { if (window.confirm('حذف سجل الخبرة؟')) deleteExperience.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">لم تضف خبرة عملية بعد. يمكنك إضافة التدريب والمشروعات العملية.</p>}
      <form className="compact-form" key={editingExperience || 'new-experience'} onSubmit={(event) => void submitExperience(event)}><div className="two-col-form"><Field label="جهة العمل"><TextInput name="employerName" defaultValue={experienceEdit?.employerName} required maxLength={160} /></Field><Field label="المسمى الوظيفي"><TextInput name="jobTitle" defaultValue={experienceEdit?.jobTitle} required maxLength={120} /></Field><Field label="من"><TextInput type="date" name="startDate" defaultValue={experienceEdit?.startDate} required /></Field><Field label="حتى"><TextInput type="date" name="endDate" defaultValue={experienceEdit?.endDate ?? ''} /></Field></div><Field label="المهام والإنجازات"><TextArea name="description" defaultValue={experienceEdit?.description} rows={3} maxLength={2000} required /></Field><label className="consent-field"><input type="checkbox" name="isCurrent" defaultChecked={experienceEdit?.isCurrent ?? false} /><span>أعمل هنا حاليًا</span></label><InlineError error={experienceError ?? addExperience.error ?? updateExperience.error} /><div className="form-buttons"><Button variant="secondary" busy={addExperience.isPending || updateExperience.isPending}>{editingExperience ? 'حفظ سجل الخبرة' : <><Plus size={16} /> إضافة خبرة</>}</Button>{editingExperience && <Button type="button" variant="quiet" onClick={() => setEditingExperience('')}>إلغاء التعديل</Button>}</div></form>
    </section></div>
    <section id="projects" className="form-section"><h2>المشاريع</h2><p>أضف مشاريعك الدراسية أو الشخصية. تظهر للشركة عندما تفتح ملفك من طلب التقديم.</p>{projects.isPending ? <Loading /> : projects.isError ? <ErrorState error={projects.error} onRetry={() => void projects.refetch()} /> : projects.data?.length ? <div className="record-list">{projects.data.map((entry) => <div className="record-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.description}</p>{entry.url && <a href={entry.url} target="_blank" rel="noopener noreferrer" dir="ltr">{entry.url}</a>}</div><div className="record-actions"><button type="button" className="icon-button" aria-label={`تعديل ${entry.title}`} onClick={() => setEditingProject(entry.id)}><Pencil size={16} /></button><button type="button" className="icon-button danger-icon" aria-label={`حذف ${entry.title}`} onClick={() => { if (window.confirm('حذف المشروع؟')) deleteProject.mutate(entry.id) }}><Trash2 size={17} /></button></div></div>)}</div> : <p className="muted-copy">لم تضف مشاريع بعد.</p>}
      <form className="compact-form" key={editingProject || 'new-project'} onSubmit={(event) => void submitProject(event)}><div className="two-col-form"><Field label="اسم المشروع"><TextInput name="title" defaultValue={projectEdit?.title} required maxLength={160} /></Field><Field label="رابط المشروع (اختياري)"><TextInput type="url" name="url" defaultValue={projectEdit?.url ?? ''} dir="ltr" maxLength={300} placeholder="https://github.com/..." /></Field></div><Field label="وصف المشروع"><TextArea name="description" defaultValue={projectEdit?.description} rows={3} maxLength={2000} required /></Field><InlineError error={projectError ?? addProject.error ?? updateProject.error ?? deleteProject.error} /><div className="form-buttons"><Button variant="secondary" busy={addProject.isPending || updateProject.isPending}>{editingProject ? 'حفظ المشروع' : <><Plus size={16} /> إضافة مشروع</>}</Button>{editingProject && <Button type="button" variant="quiet" onClick={() => setEditingProject('')}>إلغاء التعديل</Button>}</div></form>
    </section>
    <section id="skills" className="form-section"><h2>مهاراتي</h2><p>أضف المهارات التي تمتلكها. تستخدم المنصة المهارات المشتركة لشرح مدى توافق الفرص.</p>{skills.data?.length ? <div className="skill-records">{skills.data.map((skill) => <div className="skill-record" key={skill.skillId}><div><strong>{skill.name}</strong><span>{skill.proficiency === 'beginner' ? 'مبتدئ' : skill.proficiency === 'intermediate' ? 'متوسط' : skill.proficiency === 'advanced' ? 'متقدم' : 'خبير'} · {skill.yearsOfExperience} سنة</span></div><button className="icon-button danger-icon" aria-label={`حذف مهارة ${skill.name}`} onClick={() => void removeSkill(skill.skillId)}><Trash2 size={16} /></button></div>)}</div> : <p className="muted-copy">أضف مهارتك الأولى لعرض فرص أقرب إلى خبرتك.</p>}
      <form className="skill-form" onSubmit={(event) => void addSkill(event)}><Field label="المهارة"><SelectInput value={selectedSkill} onChange={(event) => setSelectedSkill(event.target.value)} required><option value="">اختر مهارة</option>{catalog.data?.filter((skill) => !skills.data?.some((entry) => entry.skillId === skill.id)).map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}</SelectInput></Field><Field label="مستوى الإتقان"><SelectInput value={proficiency} onChange={(event) => setProficiency(event.target.value as typeof proficiency)}><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option><option value="expert">خبير</option></SelectInput></Field><Field label="سنوات الخبرة"><TextInput type="number" min="0" max="60" step="0.5" value={years} onChange={(event) => setYears(event.target.value)} required /></Field><Button type="submit" variant="secondary" busy={replaceSkills.isPending}><Plus size={16} /> إضافة المهارة</Button></form><InlineError error={skillError ?? replaceSkills.error} />
    </section>
  </main>
}

export function SeekerApplications() {
  const client = useQueryClient()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: applicationsKey, queryFn: seekerApi.applications })
  const withdraw = useMutation({ mutationFn: seekerApi.withdraw, onSuccess: async () => { await client.invalidateQueries({ queryKey: applicationsKey }) } })
  return <main className="content-wrap"><PageTitle title="طلباتي" description="تابع حالة الطلبات التي أرسلتها، ويمكنك سحب الطلب قبل القرار النهائي." />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.length ? <div className="application-list application-list-full">{data.map((item) => <article className="application-row" key={item.id}><div><Link className="row-title" to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link><p>{item.companyName} · أُرسل في {formatDate(item.appliedAt)}</p><div className="application-timeline"><span className="timeline-active">تم التقديم</span><i /><span className={item.status === 'underReview' || item.status === 'accepted' || item.status === 'rejected' ? 'timeline-active' : ''}>المراجعة</span><i /><span className={item.status === 'accepted' || item.status === 'rejected' ? 'timeline-active' : ''}>{item.status === 'accepted' ? 'قبول' : item.status === 'rejected' ? 'رفض' : 'القرار النهائي'}</span></div></div><div className="row-actions"><StatusBadge value={item.status} />{['submitted', 'underReview'].includes(item.status) && <Button variant="quiet" onClick={() => { if (window.confirm('سحب طلب التقديم؟')) withdraw.mutate(item.id) }}>سحب الطلب</Button>}</div></article>)}</div> : <EmptyState title="لا توجد طلبات حتى الآن" body="عندما تتقدم لفرصة منشورة ستظهر لك حالة الطلب هنا." action={<Link className="button button-primary" to="/jobs">اكتشف الفرص</Link>} />}
    <InlineError error={withdraw.error} />
  </main>
}

export function SeekerRecommendations() {
  const { user } = useAuth()
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['seeker-recommendations', user?.id], queryFn: jobsApi.skillRecommendations })
  return <main className="content-wrap"><PageTitle title="فرص تناسب مهاراتك" description="تُحسب المطابقة من المهارات المطلوبة في كل فرصة، مع توضيح المهارات المشتركة والناقصة." />
    {isPending ? <Loading /> : isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : data.length ? <div className="recommendation-list">{data.map((item) => <article className="recommendation-row" key={item.job.id}><div className="recommendation-score">{item.score === null ? <span>—</span> : <><strong>{item.score}%</strong><small>تطابق مهارات</small></>}</div><div className="recommendation-body"><span className="job-company">{item.job.companyName} · {item.job.location}</span><h2><Link to={`/jobs/${item.job.id}`}>{item.job.title}</Link></h2><p>{item.score === null ? 'لم تحدد جهة العمل مهارات مطلوبة، لذلك لا يمكن حساب نسبة مطابقة.' : `تتوافق ${item.matchedSkills.length} من ${item.matchedSkills.length + item.missingSkills.length} مهارة مطلوبة مع ملفك.`}</p>{item.matchedSkills.length > 0 && <div className="skill-tags"><span className="tag-label">تطابق</span>{item.matchedSkills.map((skill) => <span className="tag-good" key={skill}>{skill}</span>)}</div>}{item.missingSkills.length > 0 && <div className="skill-tags"><span className="tag-label">تحتاجها الفرصة</span>{item.missingSkills.map((skill) => <span key={skill}>{skill}</span>)}</div>}<div className="recommendation-footer"><Link className="text-link" to={`/jobs/${item.job.id}`}>عرض الفرصة <ArrowLeft size={15} /></Link><SaveJobButton jobId={item.job.id} isSaved={item.job.isSaved} /></div></div></article>)}</div> : <EmptyState title="لا توجد توصيات بعد" body="أضف مهاراتك إلى ملفك، وستظهر هنا الفرص المنشورة وتفاصيل تطابق المهارات." action={<Link className="button button-secondary" to="/seeker/profile">إضافة مهارات</Link>} />}
  </main>
}

export function SeekerReferrals() {
  const client = useQueryClient()
  const [resumeByReferral, setResumeByReferral] = useState<Record<string, string>>({})
  const referrals = useQuery({ queryKey: ['seeker-university-referrals'], queryFn: seekerApi.universityReferrals })
  const resumes = useQuery({ queryKey: resumesKey, queryFn: seekerApi.resumes })
  const respond = useMutation({
    mutationFn: ({ id, accept, resumeId }: { id: string; accept: boolean; resumeId: string | null }) => seekerApi.respondToUniversityReferral(id, accept, resumeId),
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: ['seeker-university-referrals'] }), client.invalidateQueries({ queryKey: applicationsKey })]) },
  })

  return <main className="content-wrap"><PageTitle title="دعوات الشركات" description="تابع الترشيحات التي أرسلتها الجامعة، واقبل دعوة الشركة لتحويلها إلى طلب تقديم أو اعتذر عنها." />
    {referrals.isPending ? <Loading /> : referrals.isError ? <ErrorState error={referrals.error} onRetry={() => void referrals.refetch()} /> : referrals.data.length ? <div className="university-referral-list">
      {referrals.data.map((item) => {
        const isActionable = item.status === 'pendingStudent'
        const defaultResume = resumes.data?.find((resume) => resume.isDefault)?.id ?? ''
        const selectedResume = resumeByReferral[item.id] ?? defaultResume
        return <article className="university-referral-row" key={item.id}>
          <div className="university-referral-main"><span className="job-company">{item.universityName} رشحتك إلى {item.companyName}</span><h2><Link to={`/jobs/${item.jobId}`}>{item.jobTitle}</Link></h2><p>تاريخ الترشيح: {formatDate(item.sentAt)}</p>
            {item.recruiterReason && <p className="referral-note">ملاحظة من الشركة: {item.recruiterReason}</p>}
            {!item.jobAvailable && isActionable && <p className="referral-note">الفرصة لم تعد متاحة. تواصل مع الجامعة إذا احتجت إلى مساعدة.</p>}
            {item.applicationId && <Link className="text-link" to="/seeker/applications">عرض طلب التقديم <ArrowLeft size={15} /></Link>}
          </div>
          <div className="university-referral-actions"><StatusBadge value={item.status} />
            {isActionable && <><label className="referral-resume-field">السيرة المرفقة <SelectInput value={selectedResume} onChange={(event) => setResumeByReferral((current) => ({ ...current, [item.id]: event.target.value }))}><option value="">المتابعة بدون سيرة</option>{resumes.data?.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}{resume.isDefault ? ' · الافتراضية' : ''}</option>)}</SelectInput></label>
              <Button disabled={!item.jobAvailable || respond.isPending || resumes.isPending} onClick={() => respond.mutate({ id: item.id, accept: true, resumeId: selectedResume || null })}>قبول الدعوة والتقديم</Button>
              <Button variant="quiet" disabled={respond.isPending} onClick={() => { if (window.confirm('رفض دعوة المشاركة؟')) respond.mutate({ id: item.id, accept: false, resumeId: null }) }}>رفض الدعوة</Button></>}
          </div>
        </article>
      })}
    </div> : <EmptyState title="لا توجد دعوات حتى الآن" body="إذا رشحتك الجامعة لشركة ووافقت الشركة على الترشيح، ستظهر دعوة المشاركة هنا." action={<Link className="button button-secondary" to="/seeker/profile">مراجعة إعدادات مشاركة الجامعة</Link>} />}
    {resumes.isError && <InlineError error={resumes.error} />}
    <InlineError error={respond.error} />
  </main>
}

type ResumeDraft = { title: string; phone: string; summary: string; skills: string }
export function SeekerResumes() {
  const client = useQueryClient()
  const { data: resumes = [], isPending, isError, error, refetch } = useQuery({ queryKey: resumesKey, queryFn: seekerApi.resumes })
  const profile = useQuery({ queryKey: profileKey, queryFn: seekerApi.profile })
  const education = useQuery({ queryKey: educationKey, queryFn: seekerApi.education })
  const experience = useQuery({ queryKey: experienceKey, queryFn: seekerApi.experience })
  const skills = useQuery({ queryKey: skillsKey, queryFn: seekerApi.skills })
  const [selected, setSelected] = useState('')
  const [draft, setDraft] = useState<ResumeDraft>({ title: 'سيرتي الذاتية', phone: '', summary: '', skills: '' })
  const [errorState, setErrorState] = useState<unknown>(null)
  const [saved, setSaved] = useState(false)
  const create = useMutation({ mutationFn: seekerApi.createResume, onSuccess: async (item) => { await client.invalidateQueries({ queryKey: resumesKey }); setSelected(item.id); setSaved(true) } })
  const update = useMutation({ mutationFn: ({ id, data }: { id: string; data: ResumeRequest }) => seekerApi.updateResume(id, data), onSuccess: async () => { await client.invalidateQueries({ queryKey: resumesKey }); setSaved(true) } })
  const setDefault = useMutation({ mutationFn: seekerApi.setDefaultResume, onSuccess: async () => { await client.invalidateQueries({ queryKey: resumesKey }) } })
  const remove = useMutation({ mutationFn: seekerApi.deleteResume, onSuccess: async () => { setSelected(''); await client.invalidateQueries({ queryKey: resumesKey }) } })
  const current = resumes.find((resume) => resume.id === selected) ?? (selected ? undefined : resumes.find((resume) => resume.isDefault))

  function selectResume(id: string) {
    const item = resumes.find((resume) => resume.id === id)
    setSelected(id)
    if (item) setDraft({ title: item.title, phone: item.content.phone ?? '', summary: item.content.summary ?? '', skills: item.content.skills.join('، ') })
  }

  function buildRequest(values: ResumeDraft): ResumeRequest | null {
    const person = profile.data
    if (!person) return null
    const content: ResumeContent = {
      name: `${person.firstName} ${person.lastName}`, email: person.email, phone: values.phone || null, summary: values.summary || person.summary,
      education: (education.data ?? []).map((item) => ({ institution: item.institution, degree: item.degree, fieldOfStudy: item.fieldOfStudy, period: `${item.startDate} – ${item.endDate ?? 'حتى الآن'}` })),
      experience: (experience.data ?? []).map((item) => ({ employer: item.employerName, jobTitle: item.jobTitle, description: item.description, period: `${item.startDate} – ${item.isCurrent ? 'حتى الآن' : item.endDate ?? ''}` })),
      skills: values.skills.split(/[،,]/).map((skill) => skill.trim()).filter(Boolean).slice(0, 50).length ? values.skills.split(/[،,]/).map((skill) => skill.trim()).filter(Boolean).slice(0, 50) : (skills.data ?? []).map((item) => item.name),
    }
    const request = { title: values.title, content, isDefault: current?.isDefault ?? resumes.length === 0 }
    const parsed = resumeSchema.safeParse(request)
    if (!parsed.success) { setErrorState(new Error('أدخل عنوانًا صحيحًا للسيرة الذاتية وتأكد من بيانات ملفك.')); return null }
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
    const popup = mode === 'preview' ? window.open('', '_blank') : null
    try {
      const blob = await seekerApi.resumePdf(id)
      if (mode === 'download') saveBlob(blob, 'career-bridge-resume.pdf')
      else if (popup) openBlobInWindow(blob, popup)
      else throw new Error('اسمح بفتح نافذة معاينة السيرة الذاتية من المتصفح.')
    } catch (reason) { popup?.close(); setErrorState(reason) }
  }

  if (isPending || profile.isPending || education.isPending || experience.isPending || skills.isPending) return <main className="content-wrap"><Loading /></main>
  if (isError) return <main className="content-wrap"><ErrorState error={error} onRetry={() => void refetch()} /></main>
  return <main className="content-wrap"><PageTitle title="السيرة الذاتية" description="أنشئ سيرة من بيانات ملفك، ثم نزّلها كملف PDF عربي جاهز للمشاركة." />
    <div className="resume-layout"><section className="resume-list-panel"><div className="section-heading"><div><h2>سيرك الذاتية</h2><p>{resumes.length} سيرة محفوظة</p></div><Button variant="secondary" onClick={() => { setSelected(''); setDraft({ title: 'سيرتي الذاتية', phone: '', summary: profile.data?.summary ?? '', skills: (skills.data ?? []).map((item) => item.name).join('، ') }); setSaved(false) }}><Plus size={16} /> سيرة جديدة</Button></div>
      {resumes.length ? <div className="resume-list">{resumes.map((resume) => <button key={resume.id} className={`resume-item ${current?.id === resume.id ? 'is-selected' : ''}`} onClick={() => selectResume(resume.id)}><FileText size={20} /><span><strong>{resume.title}</strong><small>{resume.isDefault ? 'السيرة الافتراضية' : `آخر تحديث ${formatDate(resume.updatedAt)}`}</small></span>{resume.isDefault && <span className="default-mark">افتراضية</span>}</button>)}</div> : <p className="muted-copy">لم تحفظ سيرة ذاتية بعد.</p>}
    </section><section className="form-section resume-editor"><h2>{current ? 'تعديل السيرة المحددة' : 'إنشاء سيرة ذاتية'}</h2><p>تُستخدم بيانات التعليم والخبرة والمهارات المحفوظة في ملفك عند إنشاء PDF.</p><form className="stack-form" onSubmit={(event) => void submit(event)}><Field label="عنوان السيرة"><TextInput value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={120} required /></Field><Field label="رقم الهاتف"><TextInput value={draft.phone} dir="ltr" onChange={(event) => setDraft({ ...draft, phone: event.target.value })} maxLength={40} placeholder="اختياري" /></Field><Field label="النبذة المهنية"><TextArea rows={4} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} maxLength={2000} /></Field><Field label="المهارات (افصل بينها بفاصلة)"><TextInput value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} placeholder="تحليل البيانات، SQL، ..." /></Field><InlineError error={errorState ?? create.error ?? update.error} />{saved && <Notice>تم حفظ السيرة الذاتية.</Notice>}<Button busy={create.isPending || update.isPending}>{current ? 'حفظ التعديلات' : 'إنشاء السيرة'}</Button></form>
      {current && <div className="resume-actions"><Button variant="secondary" onClick={() => void getPdf(current.id, 'preview')}><FileText size={16} /> معاينة PDF</Button><Button variant="secondary" onClick={() => void getPdf(current.id, 'download')}><Download size={16} /> تنزيل PDF</Button>{!current.isDefault && <Button variant="quiet" onClick={() => setDefault.mutate(current.id)}>تعيين كافتراضية</Button>}<Button variant="danger" onClick={() => { if (window.confirm('حذف هذه السيرة؟ لن تُحذف الطلبات المرتبطة بها.')) remove.mutate(current.id) }}><Trash2 size={16} /> حذف</Button></div>}
    </section></div>
  </main>
}

function openBlobInWindow(blob: Blob, popup: Window): void {
  const url = URL.createObjectURL(blob)
  popup.location.href = url
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
