import { useState } from 'react'
import { BriefcaseBusiness, Check, ChevronLeft, ChevronRight, GraduationCap, MapPin, Plus, Send, UserMinus, Users } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { jobsApi } from '@/api/jobs'
import { universityApi } from '@/api/university'
import type { UniversityStudent } from '@/api/contracts'
import { Button, DirectionalArrow, EmptyState, ErrorState, Field, InlineError, Loading, Notice, PageTitle, SelectInput, StatusBadge, TextInput } from '@/components/ui'
import { formatDate, formatMoney } from '@/lib/format'
import { useLanguage } from '@/i18n/useLanguage'
import type { MessageKey } from '@/i18n/messages'

type WorkspaceTab = 'overview' | 'requests' | 'students' | 'referrals' | 'opportunities'
const tabs: { id: WorkspaceTab; labelKey: MessageKey }[] = [
  { id: 'overview', labelKey: 'uniTabOverview' },
  { id: 'requests', labelKey: 'uniTabRequests' },
  { id: 'students', labelKey: 'uniTabStudents' },
  { id: 'referrals', labelKey: 'uniTabReferrals' },
  { id: 'opportunities', labelKey: 'uniTabOpportunities' },
]

export function UniversityDashboard() {
  const client = useQueryClient()
  const { t, locale } = useLanguage()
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
      setFeedback(variables.approve ? t('uniApprovedFeedback') : t('uniRejectedFeedback'))
      setReviewNotes((current) => ({ ...current, [variables.profileId]: '' }))
      await client.invalidateQueries({ queryKey: ['university-students'] })
    },
  })
  const removeStudent = useMutation({
    mutationFn: universityApi.removeStudent,
    onSuccess: async () => {
      setFeedback(t('uniRemovedFeedback'))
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
      setFeedback(t('uniReferredFeedback', { student: referral.studentName, company: referral.companyName }))
      await Promise.all([client.invalidateQueries({ queryKey: ['university-student-referrals'] }), client.invalidateQueries({ queryKey: ['university-students'] })])
    },
  })
  const recommendJob = useMutation({
    mutationFn: universityApi.recommend,
    onSuccess: async () => { setFeedback(t('uniRecommendedFeedback')); await client.invalidateQueries({ queryKey: ['university-recommendations'] }) },
  })
  const removeRecommendation = useMutation({
    mutationFn: universityApi.removeRecommendation,
    onSuccess: async () => { setFeedback(t('uniUnrecommendedFeedback')); await client.invalidateQueries({ queryKey: ['university-recommendations'] }) },
  })

  const queries = [university, pending, students, referrals, jobs, recommendations]
  const failed = queries.find((query) => query.isError)
  if (queries.some((query) => query.isPending)) return <main className="content-wrap"><Loading /></main>
  if (failed) return <main className="content-wrap"><ErrorState error={failed.error} onRetry={() => { for (const query of queries) void query.refetch() }} /></main>
  if (!university.data || !pending.data || !students.data || !referrals.data || !jobs.data || !recommendations.data) return <main className="content-wrap"><Loading /></main>

  const approvedStudents = students.data.items.filter((student) => {
    const term = studentSearch.trim().toLocaleLowerCase(locale)
    return !term || `${student.firstName} ${student.lastName} ${student.email} ${student.universityStudentId ?? ''} ${student.headline ?? ''} ${student.location ?? ''}`.toLocaleLowerCase(locale).includes(term)
  })
  const recommendedJobIds = new Set(recommendations.data.items.map((recommendation) => recommendation.jobId))
  function goTo(next: WorkspaceTab) { setFeedback(''); setTab(next) }
  const activeTab = tabs.find((item) => item.id === tab)

  return <main className="content-wrap university-dashboard">
    <PageTitle title={t('navUniversitySpace')} description={t('uniSpaceDesc')} action={<div className="university-label"><GraduationCap size={20} />{university.data.name}</div>} />
    {feedback && <Notice>{feedback}</Notice>}
    <InlineError error={review.error ?? removeStudent.error ?? referStudent.error ?? recommendJob.error ?? removeRecommendation.error} />

    <nav className="university-tabs" role="tablist" aria-label={t('uniTabsAria')}>
      {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} aria-controls="university-workspace-panel" className={tab === item.id ? 'university-tab is-active' : 'university-tab'} onClick={() => goTo(item.id)}>
        {t(item.labelKey)}{item.id === 'requests' && pending.data.totalCount > 0 && <span className="tab-count">{pending.data.totalCount}</span>}
      </button>)}
    </nav>

    <section id="university-workspace-panel" role="tabpanel" className="university-panel" aria-label={activeTab ? t(activeTab.labelKey) : undefined}>
      {tab === 'overview' && <>
        <div className="university-overview-line"><div><h2>{t('uniOverviewHeading')}</h2><p>{t('uniOverviewDesc')}</p></div></div>
        <div className="university-overview-stats">
          <button type="button" onClick={() => goTo('requests')}><span>{t('uniStatPendingTitle')}</span><strong>{pending.data.totalCount}</strong><small>{t('uniStatPendingDesc')}</small></button>
          <button type="button" onClick={() => goTo('students')}><span>{t('uniStatApprovedTitle')}</span><strong>{students.data.totalCount}</strong><small>{t('uniStatApprovedDesc')}</small></button>
          <button type="button" onClick={() => goTo('referrals')}><span>{t('uniStatReferralsTitle')}</span><strong>{referrals.data.totalCount}</strong><small>{t('uniStatReferralsDesc', { count: referrals.data.items.filter((item) => item.status === 'pendingRecruiter').length })}</small></button>
        </div>
        <div className="university-next-steps"><h2>{t('uniNextStepsTitle')}</h2>
          <button type="button" onClick={() => goTo('requests')}><span className="next-step-icon"><Users size={18} /></span><span><strong>{t('uniStepReviewRequests')}</strong><small>{t('uniStepReviewRequestsDesc')}</small></span><DirectionalArrow size={17} /></button>
          <button type="button" onClick={() => goTo('students')}><span className="next-step-icon"><GraduationCap size={18} /></span><span><strong>{t('uniStepOpenStudents')}</strong><small>{t('uniStepOpenStudentsDesc')}</small></span><DirectionalArrow size={17} /></button>
          <button type="button" onClick={() => goTo('opportunities')}><span className="next-step-icon"><BriefcaseBusiness size={18} /></span><span><strong>{t('uniStepReferStudent')}</strong><small>{t('uniStepReferStudentDesc')}</small></span><DirectionalArrow size={17} /></button>
        </div>
      </>}

      {tab === 'requests' && <section className="university-work">
        <div className="section-heading"><div><h2>{t('uniRequestsHeading')}</h2><p>{t('uniRequestsDesc')}</p></div></div>
        {pending.data.items.length ? <><div className="university-student-list">{pending.data.items.map((student) => <article className="university-student-row" key={student.profileId}>
          <StudentIdentity student={student} />
          <div className="university-review-note"><TextInput aria-label={t('uniDecisionNoteAria', { name: student.firstName })} value={reviewNotes[student.profileId] ?? ''} onChange={(event) => setReviewNotes((current) => ({ ...current, [student.profileId]: event.target.value }))} placeholder={t('uniRejectNotePlaceholder')} maxLength={500} /></div>
          <div className="university-row-actions"><Button variant="secondary" disabled={review.isPending || !student.universityStudentId} onClick={() => review.mutate({ profileId: student.profileId, approve: true, reason: null })}><Check size={15} /> {t('acceptRequest')}</Button><Button variant="quiet" disabled={review.isPending} onClick={() => review.mutate({ profileId: student.profileId, approve: false, reason: reviewNotes[student.profileId]?.trim() || null })}>{t('rejectRequest')}</Button></div>
        </article>)}</div><Pagination page={pendingPage} totalCount={pending.data.totalCount} onChange={setPendingPage} /></> : <EmptyState title={t('noPendingRequestsTitle')} body={t('noPendingRequestsBody')} />}
      </section>}

      {tab === 'students' && <section className="university-work">
        <div className="section-heading"><div><h2>{t('uniApprovedStudentsHeading')}</h2><p>{t('uniApprovedStudentsDesc')}</p></div><span className="record-count">{t('studentsCount', { count: students.data.totalCount })}</span></div>
        <div className="university-student-toolbar"><Field label={t('searchInThisPage')}><TextInput type="search" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder={t('searchStudentPlaceholder')} /></Field><p>{t('uniStudentToolbarHint')}</p></div>
        {approvedStudents.length ? <><div className="university-student-list">{approvedStudents.map((student) => <article className="university-student-row" key={student.profileId}>
          <StudentIdentity student={student} />
          <div className="university-student-permission">{!student.universityStudentId ? <span>{t('missingStudentIdTag')}</span> : student.canReceiveReferral ? <StatusBadge value="approved" /> : <span>{t('studentNoReferralConsent')}</span>}</div>
          <div className="university-row-actions">
            {student.canReceiveReferral && <Button variant="secondary" onClick={() => goTo('opportunities')}><Send size={15} /> {t('referToOpportunity')}</Button>}
            <Button variant="danger" disabled={removeStudent.isPending} onClick={() => {
              const name = `${student.firstName} ${student.lastName}`
              if (window.confirm(t('confirmRemoveStudent', { name }))) removeStudent.mutate(student.profileId)
            }}><UserMinus size={15} /> {t('removeFromRegistry')}</Button>
          </div>
        </article>)}</div><Pagination page={studentPage} totalCount={students.data.totalCount} onChange={setStudentPage} /></> : <EmptyState title={t('noStudentsInPageTitle')} body={studentSearch ? t('noStudentsSearchBody') : t('noStudentsEmptyBody')} />}
      </section>}

      {tab === 'referrals' && <section className="university-work">
        <div className="section-heading"><div><h2>{t('uniReferralsHeading')}</h2><p>{t('uniReferralsDesc')}</p></div><span className="record-count">{t('referralsCount', { count: referrals.data.totalCount })}</span></div>
        {referrals.data.items.length ? <><div className="university-referral-list">{referrals.data.items.map((item) => <article className="university-referral-row" key={item.id}>
          <div className="university-referral-main"><span className="job-company">{item.studentName} · {item.companyName}</span><h2>{item.jobTitle}</h2><p>{t('sentDate', { date: formatDate(item.createdAt, locale) })}{item.recruiterReviewedAt ? t('recruiterRespondedDate', { date: formatDate(item.recruiterReviewedAt, locale) }) : ''}</p>
            {item.recruiterReason && <p className="referral-note">{t('companyNotePrefix', { note: item.recruiterReason })}</p>}
            {item.applicationId && <span className="referral-note">{t('studentAcceptedReferralNote')}</span>}
          </div><div className="university-referral-actions"><StatusBadge value={item.status} />{item.status === 'pendingRecruiter' && <small>{t('shownToCompanyForReview')}</small>}{item.status === 'pendingStudent' && <small>{t('companySentInviteToStudent')}</small>}</div>
        </article>)}</div><Pagination page={referralPage} totalCount={referrals.data.totalCount} onChange={setReferralPage} /></> : <EmptyState title={t('noUniReferralsTitle')} body={t('noUniReferralsBody')} action={<Button variant="secondary" onClick={() => goTo('opportunities')}>{t('chooseStudentAndJob')}</Button>} />}
      </section>}

      {tab === 'opportunities' && <div className="university-opportunity-work">
        <section className="university-work">
          <div className="section-heading"><div><h2>{t('referStudentToCompanyTitle')}</h2><p>{t('referStudentToCompanyDesc')}</p></div></div>
          {jobs.data.items.length ? <>
            <Field label={t('jobToReferFor')}><SelectInput value={selectedJob} onChange={(event) => setSelectedJob(event.target.value)}><option value="">{t('choosePublishedJob')}</option>{jobs.data.items.map((job) => <option key={job.id} value={job.id}>{job.title} · {job.companyName}</option>)}</SelectInput></Field>
            {selectedJob && <div className="university-selected-job">{(() => { const job = jobs.data.items.find((item) => item.id === selectedJob); return job ? <><BriefcaseBusiness size={17} /><span><strong>{job.title}</strong><small>{job.companyName} · {job.location} · {t('closingAtLabel')} {formatDate(job.closingAt, locale)}</small></span></> : null })()}</div>}
            {students.data.items.length ? <div className="university-student-list university-referral-picker">{students.data.items.map((student) => <article className="university-student-row" key={student.profileId}>
              <StudentIdentity student={student} />
              <div className="university-student-permission">{student.canReceiveReferral ? <span className="permission-ready">{t('canBeReferred')}</span> : <span>{t('referralSharingDisabled')}</span>}</div>
              <Button variant="secondary" disabled={!selectedJob || !student.canReceiveReferral || referStudent.isPending} onClick={() => referStudent.mutate({ studentProfileId: student.profileId, jobId: selectedJob })}><Send size={15} /> {t('sendToCompany')}</Button>
            </article>)}</div> : <EmptyState title={t('noApprovedStudentsYetTitle')} body={t('noApprovedStudentsYetBody')} action={<Button variant="quiet" onClick={() => goTo('requests')}>{t('joinRequestsButton')}</Button>} />}
          </> : <EmptyState title={t('noPublishedJobsNowTitle')} body={t('noPublishedJobsNowBody')} />}
        </section>

        <section className="university-work">
          <div className="section-heading"><div><h2>{t('uniOpportunitiesForStudentsTitle')}</h2><p>{t('uniOpportunitiesForStudentsDesc')}</p></div></div>
          {jobs.data.items.length ? <div className="recommend-job-list">{jobs.data.items.map((job) => <article className="recommend-job-row" key={job.id}><div><span className="job-company">{job.companyName} · {job.categoryName}</span><h3>{job.title}</h3><p><MapPin size={15} />{job.location} · {job.type === 'internship' ? t('typeInternship') : t('typeJob')} · {formatMoney(job.minimumSalary, job.maximumSalary, job.currency, locale)}</p><small>{t('closingAtLabel')} {formatDate(job.closingAt, locale)}</small></div><Button variant={recommendedJobIds.has(job.id) ? 'quiet' : 'secondary'} disabled={recommendedJobIds.has(job.id) || recommendJob.isPending} onClick={() => recommendJob.mutate(job.id)}>{recommendedJobIds.has(job.id) ? t('recommendedForStudents') : <><Plus size={15} /> {t('generalRecommendation')}</>}</Button></article>)}</div> : <EmptyState title={t('noAvailableJobsNowTitle')} body={t('noAvailableJobsNowBody')} />}
          {recommendations.data.items.length > 0 && <div className="recommendation-history"><h3>{t('currentGeneralRecommendations')}</h3>{recommendations.data.items.map((item) => <div className="recommendation-history-row" key={item.id}><span>{item.jobTitle} · {item.companyName}</span><button type="button" className="text-link text-danger" disabled={removeRecommendation.isPending} onClick={() => removeRecommendation.mutate(item.id)}>{t('stopRecommendation')}</button></div>)}</div>}
        </section>
      </div>}
    </section>
    <p className="university-privacy"><Users size={16} /> {t('uniPrivacyNote')}</p>
  </main>
}

function StudentIdentity({ student }: { student: UniversityStudent }) {
  const { t } = useLanguage()
  return <div className="university-person"><div className="avatar-mark">{student.firstName.slice(0, 1)}{student.lastName.slice(0, 1)}</div><div className="university-person-copy"><h3>{student.firstName} {student.lastName}</h3><a href={`mailto:${student.email}`} dir="ltr">{student.email}</a><p className="university-student-number"><span>{t('studentNumberLabel')}</span> <b dir="auto">{student.universityStudentId ?? t('notRegistered')}</b></p>{!student.universityStudentId && <small className="university-missing-id">{t('askStudentForIdHint')}</small>}<p>{student.headline ?? t('headlineNotSet')} · {student.location ?? t('locationUnspecified')}</p>{student.skills.length > 0 && <div className="university-skill-list">{student.skills.slice(0, 5).map((skill) => <span key={skill}>{skill}</span>)}</div>}</div></div>
}

function Pagination({ page, totalCount, onChange }: { page: number; totalCount: number; onChange: (page: number) => void }) {
  const { t, direction } = useLanguage()
  const pageCount = Math.max(1, Math.ceil(totalCount / 20))
  if (pageCount <= 1) return null
  return <nav className="pagination-row" aria-label={t('paginationLabel')}><Button variant="quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}>{direction === 'rtl' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} {t('previous')}</Button><span>{t('pageOf', { page, total: pageCount })}</span><Button variant="quiet" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>{t('next')} {direction === 'rtl' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</Button></nav>
}
