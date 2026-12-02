import { useState } from 'react'
import { Link, useNavigate, useSearchParams, useParams } from 'react-router'
<<<<<<< HEAD
import { useForm, type FieldErrors, type FieldValues } from 'react-hook-form'          
import { ArrowLeft, LockKeyhole, UserRound } from 'lucide-react'
import { credentialsSchema, seekerRegistrationSchema, recruiterRegistrationSchema } from '@/features/forms/schemas'
import { useAuth } from './useAuth'
import { homeFor } from '@/app/routes'
import { Button, Field, InlineError, SelectInput, TextInput, TextArea, Notice } from '@/components/ui'
=======
import { useForm, type FieldErrors, type FieldValues } from 'react-hook-form'
import { LockKeyhole, UserRound } from 'lucide-react'
import { credentialsSchema, registrationSchema, recruiterRegistrationSchema } from '@/features/forms/schemas'
import { useAuth } from './useAuth'
import { homeFor } from '@/app/routes'
import { Button, DirectionalArrow, Field, InlineError, TextInput, TextArea, Notice } from '@/components/ui'
import { useLanguage } from '@/i18n/useLanguage'
import { messages, type MessageKey } from '@/i18n/messages'
>>>>>>> 5394fcdb9ff4310be34c9a8584b9f3783ae944d2

type CredentialsForm = { email: string; password: string }
type SeekerForm = CredentialsForm & { firstName: string; lastName: string; gender: 'male' | 'female' }
type RecruiterForm = CredentialsForm & { firstName: string; lastName: string; companyName: string; companyLocation: string; industry: string; companyDescription: string; websiteUrl: string; contactPhone: string }


function setValidationErrors(
  issues: { path: PropertyKey[]; message: string; code?: string }[],
  setError: (name: never, error: { type: string; message: string }) => void,
  t: (key: MessageKey) => string,
) {
  for (const issue of issues) {
    const key = issue.path.join('.') as never
    const raw = issue.message
    const localized = raw in messages.ar
      ? t(raw as MessageKey)
      : issue.path[0] === 'email'
        ? t('invalidEmail')
        : t('required')
    setError(key, { type: 'validate', message: localized })
  }
}

function fieldError(errors: FieldErrors<FieldValues>, name: string): string | undefined {
  const item = errors[name]
  return item && typeof item.message === 'string' ? item.message : undefined
}

export function LoginPage() {
  const { signIn } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [serverError, setServerError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError, formState: { errors } } = useForm<CredentialsForm>()
  const returnTo = searchParams.get('returnTo')
  const submit = handleSubmit(async (form) => {
    setServerError(null)
    const parsed = credentialsSchema.safeParse(form)
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setError as never, t); return }
    setBusy(true)
    try {
      const user = await signIn(parsed.data.email, parsed.data.password)
      navigate(returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : homeFor(user.roles[0]), { replace: true })
    } catch (error) { setServerError(error) } finally { setBusy(false) }
  })
  return <main className="content-wrap auth-wrap"><section className="auth-panel"><div className="auth-symbol"><LockKeyhole size={22} /></div><h1>{t('welcomeBack')}</h1><p>{t('loginSubtitle')}</p><form className="stack-form" onSubmit={submit} noValidate>
    <Field label={t('email')} error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field>
    <Field label={t('password')} error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="current-password" dir="ltr" {...register('password')} /></Field>
    <InlineError error={serverError} /><Button type="submit" busy={busy}>{t('signIn')}</Button>
  </form><p className="auth-foot">{t('noAccount')} <Link to="/register/job-seeker">{t('createSeekerAccount')}</Link></p></section></main>
}

export function RegisterPage() {
  const { kind } = useParams()
  const { t } = useLanguage()
  return kind === 'recruiter' ? <RecruiterRegistration /> : kind === 'job-seeker' ? <SeekerRegistration /> : <main className="content-wrap auth-wrap"><div className="auth-panel"><h1>{t('unknownAccountType')}</h1><p>{t('chooseRegistrationMethod')}</p><Link className="button button-primary" to="/register/job-seeker">{t('jobSeeker')}</Link></div></main>
}

function SeekerRegistration() {
  const { registerSeeker } = useAuth()
  const { t } = useLanguage()
  const [error, setError] = useState<unknown>(null)
  const [created, setCreated] = useState(false)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<SeekerForm>()
  const submit = handleSubmit(async (form) => {
    setError(null)
<<<<<<< HEAD
    const parsed = seekerRegistrationSchema.safeParse(form)
    
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setFieldError as never); return }
    setBusy(true)
    try { await registerSeeker(parsed.data); setCreated(true) } catch (reason) { setError(reason) } finally { setBusy(false) }
  })
  if (created) return <RegistrationSuccess title="تم إنشاء حسابك" detail="أصبح بإمكانك تسجيل الدخول وبناء ملفك المهني." />
  return <main className="content-wrap auth-wrap"><section className="auth-panel auth-panel-wide"><div className="auth-symbol"><UserRound size={22} /></div><h1>ابدأ مسارك المهني</h1><p>أنشئ حسابًا للبحث عن الوظائف والتدريبات ومتابعة طلباتك.</p><form className="stack-form two-col-form" onSubmit={submit} noValidate>
    <Field label="الاسم الأول" error={fieldError(errors as FieldErrors<FieldValues>, 'firstName')}><TextInput autoComplete="given-name" {...register('firstName')} /></Field><Field label="اسم العائلة" error={fieldError(errors as FieldErrors<FieldValues>, 'lastName')}><TextInput autoComplete="family-name" {...register('lastName')} /></Field>
    <Field label="البريد الإلكتروني" error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field><Field label="كلمة المرور" hint="10 أحرف على الأقل، مع حرف كبير وصغير ورقم." error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="new-password" dir="ltr" {...register('password')} /></Field>
    <Field label="النوع" error={fieldError(errors as FieldErrors<FieldValues>, 'gender')}><SelectInput defaultValue="" {...register('gender')}><option value="">اختر النوع</option><option value="male">ذكر</option><option value="female">أنثى</option></SelectInput></Field>
    <div className="form-full"><InlineError error={error} /><Button type="submit" busy={busy}>إنشاء حساب</Button></div>
  </form><p className="auth-foot">لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link></p><div className="auth-switch">تمثل شركة؟ <Link to="/register/recruiter">أنشئ حساب جهة عمل</Link></div></section></main>
=======
    const parsed = registrationSchema.safeParse(form)
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setFieldError as never, t); return }
    setBusy(true)
    try { await registerSeeker(parsed.data); setCreated(true) } catch (reason) { setError(reason) } finally { setBusy(false) }
  })
  if (created) return <RegistrationSuccess title={t('seekerCreatedTitle')} detail={t('seekerCreatedDetail')} />
  return <main className="content-wrap auth-wrap"><section className="auth-panel auth-panel-wide"><div className="auth-symbol"><UserRound size={22} /></div><h1>{t('startCareerTitle')}</h1><p>{t('startCareerSubtitle')}</p><form className="stack-form two-col-form" onSubmit={submit} noValidate>
    <Field label={t('firstName')} error={fieldError(errors as FieldErrors<FieldValues>, 'firstName')}><TextInput autoComplete="given-name" {...register('firstName')} /></Field><Field label={t('lastName')} error={fieldError(errors as FieldErrors<FieldValues>, 'lastName')}><TextInput autoComplete="family-name" {...register('lastName')} /></Field>
    <Field label={t('email')} error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field><Field label={t('password')} hint={t('passwordHint')} error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="new-password" dir="ltr" {...register('password')} /></Field>
    <div className="form-full"><InlineError error={error} /><Button type="submit" busy={busy}>{t('signUp')}</Button></div>
  </form><p className="auth-foot">{t('alreadyHaveAccount')} <Link to="/login">{t('signIn')}</Link></p><div className="auth-switch">{t('representCompany')} <Link to="/register/recruiter">{t('createEmployerAccount')}</Link></div></section></main>
>>>>>>> 5394fcdb9ff4310be34c9a8584b9f3783ae944d2
}

function RecruiterRegistration() {
  const { registerRecruiter } = useAuth()
  const { t } = useLanguage()
  const [error, setError] = useState<unknown>(null)
  const [created, setCreated] = useState(false)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<RecruiterForm>()
  const submit = handleSubmit(async (form) => {
    setError(null)
    const parsed = recruiterRegistrationSchema.safeParse(form)
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setFieldError as never, t); return }
    setBusy(true)
    try { await registerRecruiter(parsed.data); setCreated(true) } catch (reason) { setError(reason) } finally { setBusy(false) }
  })
  if (created) return <RegistrationSuccess title={t('recruiterCreatedTitle')} detail={t('recruiterCreatedDetail')} />
  return <main className="content-wrap auth-wrap"><section className="auth-panel auth-panel-wide"><div className="auth-symbol"><BuildingRegistrationIcon /></div><h1>{t('registerEmployerTitle')}</h1><p>{t('registerEmployerSubtitle')}</p><form className="stack-form two-col-form" onSubmit={submit} noValidate>
    <Field label={t('firstName')} error={fieldError(errors as FieldErrors<FieldValues>, 'firstName')}><TextInput autoComplete="given-name" {...register('firstName')} /></Field><Field label={t('lastName')} error={fieldError(errors as FieldErrors<FieldValues>, 'lastName')}><TextInput autoComplete="family-name" {...register('lastName')} /></Field>
    <Field label={t('email')} error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field><Field label={t('password')} hint={t('passwordHint')} error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="new-password" dir="ltr" {...register('password')} /></Field>
    <Field label={t('companyName')} error={fieldError(errors as FieldErrors<FieldValues>, 'companyName')}><TextInput {...register('companyName')} /></Field><Field label={t('industry')} error={fieldError(errors as FieldErrors<FieldValues>, 'industry')}><TextInput {...register('industry')} placeholder={t('industryPlaceholder')} /></Field>
    <Field label={t('locationLabel')} error={fieldError(errors as FieldErrors<FieldValues>, 'companyLocation')}><TextInput {...register('companyLocation')} placeholder={t('companyLocationPlaceholder')} /></Field><Field label={t('websiteOptional')} error={fieldError(errors as FieldErrors<FieldValues>, 'websiteUrl')}><TextInput type="url" dir="ltr" {...register('websiteUrl')} /></Field><Field label={t('contactPhoneOptional')} error={fieldError(errors as FieldErrors<FieldValues>, 'contactPhone')}><TextInput type="tel" autoComplete="tel" dir="ltr" placeholder="+20 100 000 0000" {...register('contactPhone')} /></Field>
    <div className="form-full"><Field label={t('companyDescription')} error={fieldError(errors as FieldErrors<FieldValues>, 'companyDescription')}><TextArea rows={4} {...register('companyDescription')} /></Field><InlineError error={error} /><Button type="submit" busy={busy}>{t('submitRegistration')}</Button></div>
  </form><p className="auth-foot">{t('notEmployer')} <Link to="/register/job-seeker">{t('registerAsSeeker')}</Link> · <Link to="/login">{t('alreadyHaveAccount')}</Link></p></section></main>
}

function RegistrationSuccess({ title, detail }: { title: string; detail: string }) {
  const { t } = useLanguage()
  return <main className="content-wrap auth-wrap"><section className="auth-panel"><Notice>{title}</Notice><h1>{title}</h1><p>{detail}</p><Link className="button button-primary" to="/login">{t('goToSignIn')} <DirectionalArrow size={16} /></Link></section></main>
}

function BuildingRegistrationIcon() { return <span aria-hidden="true">CB</span> }
