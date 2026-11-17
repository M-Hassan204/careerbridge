import { useState } from 'react'
import { ArrowLeft, BriefcaseBusiness, Check, ChevronLeft, ChevronRight, GraduationCap, MapPin, Plus, Send, UserMinus, Users } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { jobsApi } from '@/api/jobs'
import { universityApi } from '@/api/university'
import type { UniversityStudent } from '@/api/contracts'
import { Button, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextInput } from '@/components/ui'
import { formatDate, formatMoney } from '@/lib/format'

type WorkspaceTab = 'overview' | 'requests' | 'students' | 'referrals' | 'opportunities'
const tabs: { id: WorkspaceTab; label: string }[] = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'requests', label: 'طلبات الانضمام' },
  { id: 'students', label: 'طلاب الجامعة' },
  { id: 'referrals', label: 'ترشيحات الشركات' },
  { id: 'opportunities', label: 'الفرص والترشيح' },
]

export function UniversityDashboard() {
  const client = useQueryClient()
  const [tab, setTab] = useState<WorkspaceTab>('overview')
  const [pendingPage, setPendingPage] = useState(1)
  const [studentPage, setStudentPage] = useState(1)
  const [referralPage, setReferralPage] = useState(1)
  const [studentSearch, setStudentSearch] = useState('')
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})
  const [selectedJob, setSelectedJob] = useState('')
  const [feedback, setFeedback] = useState('')

  const university = useQuery({ queryKey: ['representative-university'], queryFn: universityApi.me })
  const pending = useQuery({ queryKey: ['university-students', 'pending', pendingPage], queryFn: () => universityApi.students('pending', pendingPage) })
  const students = useQuery({ queryKey: ['university-students', 'approved', studentPage], queryFn: () => universityApi.students('approved', studentPage) })
  const referrals = useQuery({ queryKey: ['university-student-referrals', referralPage], queryFn: () => universityApi.referrals(referralPage) })
  const jobs = useQuery({ queryKey: ['university-public-jobs'], queryFn: () => jobsApi.search({ page: 1, pageSize: 20 }) })
  const recommendations = useQuery({ queryKey: ['university-recommendations'], queryFn: () => universityApi.recommendations() })

  const review = useMutation({
    mutationFn: ({ profileId, approve, reason }: { profileId: string; approve: boolean; reason: string | null }) => universityApi.reviewStudent(profileId, approve, reason),
    onSuccess: async (_, variables) => {
      setFeedback(variables.approve ? 'تم اعتماد طلب الطالب وإضافته إلى قائمة الجامعة.' : 'تم رفض الطلب وإبلاغ الطالب بسبب القرار.')
      setReviewNotes((current) => ({ ...current, [variables.profileId]: '' }))
      await client.invalidateQueries({ queryKey: ['university-students'] })
    },
  })
  const removeStudent = useMutation({
    mutationFn: universityApi.removeStudent,
    onSuccess: async () => {
      setFeedback('تمت إزالة الطالب من سجل الجامعة وإبلاغه. بقي تاريخ الترشيحات السابقة محفوظًا للمتابعة.')
      await Promise.all([
        client.invalidateQueries({ queryKey: ['university-students'] }),
        client.invalidateQueries({ queryKey: ['university-student-referrals'] }),
      ])
      if ((students.data?.items.length ?? 0) <= 1 && studentPage > 1) setStudentPage((page) => Math.max(1, page - 1))
    },
  })
  const referStudent = useMutation({
    mutationFn: ({ studentProfileId, jobId }: { studentProfileId: string; jobId: string }) => universityApi.referStudent(studentProfileId, jobId),
    onSuccess: async (referral) => {
      setFeedback(`أُرسل ترشيح ${referral.studentName} إلى ${referral.companyName} للمراجعة.`)
      await Promise.all([client.invalidateQueries({ queryKey: ['university-student-referrals'] }), client.invalidateQueries({ queryKey: ['university-students'] })])
    },
  })
  const recommendJob = useMutation({
    mutationFn: universityApi.recommend,
    onSuccess: async () => { setFeedback('وصلت الفرصة للطلاب المعتمدين الذين وافقوا على توصيات الجامعة.'); await client.invalidateQueries({ queryKey: ['university-recommendations'] }) },
  })
  const removeRecommendation = useMutation({
    mutationFn: universityApi.removeRecommendation,
    onSuccess: async () => { setFeedback('تم إيقاف توصية الفرصة.'); await client.invalidateQueries({ queryKey: ['university-recommendations'] }) },
  })

  const queries = [university, pending, students, referrals, jobs, recommendations]
  const failed = queries.find((query) => query.isError)
  if (queries.some((query) => query.isPending)) return <main className="content-wrap"><Loading /></main>
  if (failed) return <main className="content-wrap"><ErrorState error={failed.error} onRetry={() => { for (const query of queries) void query.refetch() }} /></main>
  if (!university.data || !pending.data || !students.data || !referrals.data || !jobs.data || !recommendations.data) return <main className="content-wrap"><Loading /></main>

  const approvedStudents = students.data.items.filter((student) => {
    const term = studentSearch.trim().toLocaleLowerCase('ar')
    return !term || `${student.firstName} ${student.lastName} ${student.email} ${student.universityStudentId ?? ''} ${student.headline ?? ''} ${student.location ?? ''}`.toLocaleLowerCase('ar').includes(term)
  })
  const recommendedJobIds = new Set(recommendations.data.items.map((recommendation) => recommendation.jobId))
  function goTo(next: WorkspaceTab) { setFeedback(''); setTab(next) }

  return <main className="content-wrap university-dashboard">
    <PageTitle title="مساحة الجامعة" description="راجع طلبات الطلاب، نظّم قائمتهم، ونسّق الترشيحات مع الشركات خطوة بخطوة." action={<div className="university-label"><GraduationCap size={20} />{university.data.name}</div>} />
    {feedback && <Notice>{feedback}</Notice>}
    <InlineError error={review.error ?? removeStudent.error ?? referStudent.error ?? recommendJob.error ?? removeRecommendation.error} />

    <nav className="university-tabs" role="tablist" aria-label="أقسام مساحة الجامعة">
      {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} aria-controls="university-workspace-panel" className={tab === item.id ? 'university-tab is-active' : 'university-tab'} onClick={() => goTo(item.id)}>
        {item.label}{item.id === 'requests' && pending.data.totalCount > 0 && <span className="tab-count">{pending.data.totalCount}</span>}
      </button>)}
    </nav>

    <section id="university-workspace-panel" role="tabpanel" className="university-panel" aria-label={tabs.find((item) => item.id === tab)?.label}>
      {tab === 'overview' && <>
        <div className="university-overview-line"><div><h2>متابعة الطلاب والترشيحات</h2><p>كل رقم يفتح القائمة المرتبطة به، وحالات الترشيح تتحدث بعد رد كل جهة.</p></div></div>
        <div className="university-overview-stats">
          <button type="button" onClick={() => goTo('requests')}><span>طلبات تحتاج مراجعة</span><strong>{pending.data.totalCount}</strong><small>طلبات ربط أرسلها الطلاب</small></button>
          <button type="button" onClick={() => goTo('students')}><span>طلاب معتمدون</span><strong>{students.data.totalCount}</strong><small>ملفات وافقت الجامعة على ربطها</small></button>
          <button type="button" onClick={() => goTo('referrals')}><span>ترشيحات الطلاب للشركات</span><strong>{referrals.data.totalCount}</strong><small>{referrals.data.items.filter((item) => item.status === 'pendingRecruiter').length} بانتظار رد الشركة الآن</small></button>
        </div>
        <div className="university-next-steps"><h2>الخطوات القادمة</h2>
          <button type="button" onClick={() => goTo('requests')}><span className="next-step-icon"><Users size={18} /></span><span><strong>راجع طلبات الارتباط</strong><small>لا يظهر الطالب في قائمة الجامعة قبل اعتماد الطلب.</small></span><ArrowLeft size={17} /></button>
          <button type="button" onClick={() => goTo('students')}><span className="next-step-icon"><GraduationCap size={18} /></span><span><strong>افتح سجل الطلاب</strong><small>تأكد من موافقة الطالب على مشاركة ملفه قبل الترشيح.</small></span><ArrowLeft size={17} /></button>
          <button type="button" onClick={() => goTo('opportunities')}><span className="next-step-icon"><BriefcaseBusiness size={18} /></span><span><strong>رشّح طالبًا لفرصة</strong><small>الشركة تراجع الترشيح، ثم ترسل دعوة للطالب.</small></span><ArrowLeft size={17} /></button>
        </div>
      </>}

      {tab === 'requests' && <section className="university-work">
        <div className="section-heading"><div><h2>طلبات الانضمام للجامعة</h2><p>الطالب يظهر في سجل الجامعة بعد موافقتكم. يرى الممثل الاسم والبريد والبيانات المهنية الأساسية التي وافق الطالب على مشاركتها.</p></div></div>
        {pending.data.items.length ? <><div className="university-student-list">{pending.data.items.map((student) => <article className="university-student-row" key={student.profileId}>
          <StudentIdentity student={student} />
          <div className="university-review-note"><TextInput aria-label={`سبب القرار للطالب ${student.firstName}`} value={reviewNotes[student.profileId] ?? ''} onChange={(event) => setReviewNotes((current) => ({ ...current, [student.profileId]: event.target.value }))} placeholder="ملاحظة للطالب عند الرفض (اختياري)" maxLength={500} /></div>
          <div className="university-row-actions"><Button variant="secondary" disabled={review.isPending || !student.universityStudentId} onClick={() => review.mutate({ profileId: student.profileId, approve: true, reason: null })}><Check size={15} /> قبول الطلب</Button><Button variant="quiet" disabled={review.isPending} onClick={() => review.mutate({ profileId: student.profileId, approve: false, reason: reviewNotes[student.profileId]?.trim() || null })}>رفض الطلب</Button></div>
        </article>)}</div><Pagination page={pendingPage} totalCount={pending.data.totalCount} onChange={setPendingPage} /></> : <EmptyState title="لا توجد طلبات بانتظار المراجعة" body="طلبات الطلاب الجدد ستظهر هنا مع بياناتهم التي وافقوا على مشاركتها." />}
      </section>}

      {tab === 'students' && <section className="university-work">
        <div className="section-heading"><div><h2>طلاب الجامعة المعتمدون</h2><p>يعرض السجل الرقم الجامعي والبيانات التي وافق الطالب على مشاركتها. لا تُعرض السيرة الذاتية أو تفاصيل الطلبات.</p></div><span className="record-count">{students.data.totalCount} طالب</span></div>
        <div className="university-student-toolbar"><Field label="ابحث في هذه الصفحة"><TextInput type="search" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder="الاسم أو البريد أو الرقم الجامعي أو التخصص" /></Field><p>تظهر المهارات والموقع المهني لمساعدة الممثل على اختيار فرص مناسبة.</p></div>
        {approvedStudents.length ? <><div className="university-student-list">{approvedStudents.map((student) => <article className="university-student-row" key={student.profileId}>
          <StudentIdentity student={student} />
          <div className="university-student-permission">{!student.universityStudentId ? <span>الرقم الجامعي غير مضاف</span> : student.canReceiveReferral ? <StatusBadge value="approved" /> : <span>لم يسمح الطالب بالترشيح للشركات</span>}</div>
          <div className="university-row-actions">
            {student.canReceiveReferral && <Button variant="secondary" onClick={() => goTo('opportunities')}><Send size={15} /> ترشيح لفرصة</Button>}
            <Button variant="danger" disabled={removeStudent.isPending} onClick={() => {
              const name = `${student.firstName} ${student.lastName}`
              if (window.confirm(`إزالة ${name} من سجل الجامعة؟ سيُلغى الارتباط وموافقات الجامعة، مع الاحتفاظ بتاريخ الترشيحات السابقة.`)) removeStudent.mutate(student.profileId)
            }}><UserMinus size={15} /> إزالة من السجل</Button>
          </div>
        </article>)}</div><Pagination page={studentPage} totalCount={students.data.totalCount} onChange={setStudentPage} /></> : <EmptyState title="لا يوجد طلاب في هذه الصفحة" body={studentSearch ? 'جرّب البحث باسم آخر أو امسح عبارة البحث.' : 'بعد موافقة الجامعة على طلبات الارتباط، ستظهر ملفات الطلاب هنا.'} />}
      </section>}

      {tab === 'referrals' && <section className="university-work">
        <div className="section-heading"><div><h2>متابعة ترشيحات الشركات</h2><p>تابع انتقال كل ترشيح من مراجعة الشركة إلى دعوة الطالب ثم قراره.</p></div><span className="record-count">{referrals.data.totalCount} ترشيح</span></div>
        {referrals.data.items.length ? <><div className="university-referral-list">{referrals.data.items.map((item) => <article className="university-referral-row" key={item.id}>
          <div className="university-referral-main"><span className="job-company">{item.studentName} · {item.companyName}</span><h2>{item.jobTitle}</h2><p>أُرسل {formatDate(item.createdAt)}{item.recruiterReviewedAt ? ` · رد الشركة ${formatDate(item.recruiterReviewedAt)}` : ''}</p>
            {item.recruiterReason && <p className="referral-note">ملاحظة الشركة: {item.recruiterReason}</p>}
            {item.applicationId && <span className="referral-note">قبل الطالب الدعوة وأنشأ طلب تقديم.</span>}
          </div><div className="university-referral-actions"><StatusBadge value={item.status} />{item.status === 'pendingRecruiter' && <small>تظهر للشركة للمراجعة</small>}{item.status === 'pendingStudent' && <small>أرسلت الشركة دعوة للطالب</small>}</div>
        </article>)}</div><Pagination page={referralPage} totalCount={referrals.data.totalCount} onChange={setReferralPage} /></> : <EmptyState title="لم ترسل الجامعة ترشيحات بعد" body="من قسم الفرص والترشيح اختر طالبًا معتمدًا وفرصة منشورة لإرسال توصية شخصية إلى الشركة." action={<Button variant="secondary" onClick={() => goTo('opportunities')}>اختيار طالب وفرصة</Button>} />}
      </section>}

      {tab === 'opportunities' && <div className="university-opportunity-work">
        <section className="university-work">
          <div className="section-heading"><div><h2>ترشيح طالب إلى شركة</h2><p>اختر فرصة منشورة ثم رشّح طالبًا وافق على مشاركة ملفه المهني مع الشركات.</p></div></div>
          {jobs.data.items.length ? <>
            <Field label="الفرصة التي تريد ترشيح الطالب لها"><SelectInput value={selectedJob} onChange={(event) => setSelectedJob(event.target.value)}><option value="">اختر فرصة منشورة</option>{jobs.data.items.map((job) => <option key={job.id} value={job.id}>{job.title} · {job.companyName}</option>)}</SelectInput></Field>
            {selectedJob && <div className="university-selected-job">{(() => { const job = jobs.data.items.find((item) => item.id === selectedJob); return job ? <><BriefcaseBusiness size={17} /><span><strong>{job.title}</strong><small>{job.companyName} · {job.location} · آخر موعد {formatDate(job.closingAt)}</small></span></> : null })()}</div>}
            {students.data.items.length ? <div className="university-student-list university-referral-picker">{students.data.items.map((student) => <article className="university-student-row" key={student.profileId}>
              <StudentIdentity student={student} />
              <div className="university-student-permission">{student.canReceiveReferral ? <span className="permission-ready">يمكن ترشيحه</span> : <span>مشاركة الملف غير مفعلة</span>}</div>
              <Button variant="secondary" disabled={!selectedJob || !student.canReceiveReferral || referStudent.isPending} onClick={() => referStudent.mutate({ studentProfileId: student.profileId, jobId: selectedJob })}><Send size={15} /> إرسال للشركة</Button>
            </article>)}</div> : <EmptyState title="لا يوجد طلاب معتمدون بعد" body="راجع طلبات الانضمام أولًا، ثم ارجع لاختيار طالب." action={<Button variant="quiet" onClick={() => goTo('requests')}>طلبات الانضمام</Button>} />}
          </> : <EmptyState title="لا توجد فرص منشورة الآن" body="ستظهر هنا الوظائف والتدريبات المعتمدة والمتاحة. يمكنكم ترشيح الفرص للطلاب عند نشرها." />}
        </section>

        <section className="university-work">
          <div className="section-heading"><div><h2>فرص الجامعة للطلاب</h2><p>التوصية العامة تظهر للطلاب المعتمدين الذين وافقوا على استقبال ترشيحات الجامعة.</p></div></div>
          {jobs.data.items.length ? <div className="recommend-job-list">{jobs.data.items.map((job) => <article className="recommend-job-row" key={job.id}><div><span className="job-company">{job.companyName} · {job.categoryName}</span><h3>{job.title}</h3><p><MapPin size={15} />{job.location} · {job.type === 'internship' ? 'تدريب' : 'وظيفة'} · {formatMoney(job.minimumSalary, job.maximumSalary, job.currency)}</p><small>آخر موعد: {formatDate(job.closingAt)}</small></div><Button variant={recommendedJobIds.has(job.id) ? 'quiet' : 'secondary'} disabled={recommendedJobIds.has(job.id) || recommendJob.isPending} onClick={() => recommendJob.mutate(job.id)}>{recommendedJobIds.has(job.id) ? 'موصى بها للطلاب' : <><Plus size={15} /> توصية عامة</>}</Button></article>)}</div> : <EmptyState title="لا توجد فرص متاحة الآن" body="تظهر الفرص المنشورة وغير المنتهية هنا." />}
          {recommendations.data.items.length > 0 && <div className="recommendation-history"><h3>التوصيات العامة الحالية</h3>{recommendations.data.items.map((item) => <div className="recommendation-history-row" key={item.id}><span>{item.jobTitle} · {item.companyName}</span><button type="button" className="text-link text-danger" disabled={removeRecommendation.isPending} onClick={() => removeRecommendation.mutate(item.id)}>إيقاف التوصية</button></div>)}</div>}
        </section>
      </div>}
    </section>
    <p className="university-privacy"><Users size={16} /> لا يرى ممثل الجامعة السير الذاتية أو الطلبات الخاصة. لا يصل ملف الطالب إلى الشركة إلا بعد موافقته الصريحة على الترشيح المؤسسي.</p>
  </main>
}

function StudentIdentity({ student }: { student: UniversityStudent }) {
  return <div className="university-person"><div className="avatar-mark">{student.firstName.slice(0, 1)}{student.lastName.slice(0, 1)}</div><div className="university-person-copy"><h3>{student.firstName} {student.lastName}</h3><a href={`mailto:${student.email}`} dir="ltr">{student.email}</a><p className="university-student-number"><span>رقم الطالب:</span> <b dir="auto">{student.universityStudentId ?? 'غير مسجل'}</b></p>{!student.universityStudentId && <small className="university-missing-id">اطلب من الطالب إضافة الرقم قبل اعتماد الطلب أو ترشيحه.</small>}<p>{student.headline ?? 'لم يحدد المسمى المهني'} · {student.location ?? 'الموقع غير محدد'}</p>{student.skills.length > 0 && <div className="university-skill-list">{student.skills.slice(0, 5).map((skill) => <span key={skill}>{skill}</span>)}</div>}</div></div>
}

function Pagination({ page, totalCount, onChange }: { page: number; totalCount: number; onChange: (page: number) => void }) {
  const pageCount = Math.max(1, Math.ceil(totalCount / 20))
  if (pageCount <= 1) return null
  return <nav className="pagination-row" aria-label="صفحات النتائج"><Button variant="quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronRight size={16} /> السابق</Button><span>صفحة {page} من {pageCount}</span><Button variant="quiet" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>التالي <ChevronLeft size={16} /></Button></nav>
}
