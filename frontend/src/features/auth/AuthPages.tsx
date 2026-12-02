import { useState } from 'react'
import { Link, useNavigate, useSearchParams, useParams } from 'react-router'
import { useForm, type FieldErrors, type FieldValues } from 'react-hook-form'          
import { ArrowLeft, LockKeyhole, UserRound } from 'lucide-react'
import { credentialsSchema, seekerRegistrationSchema, recruiterRegistrationSchema } from '@/features/forms/schemas'
import { useAuth } from './useAuth'
import { homeFor } from '@/app/routes'
import { Button, Field, InlineError, SelectInput, TextInput, TextArea, Notice } from '@/components/ui'

type CredentialsForm = { email: string; password: string }
type SeekerForm = CredentialsForm & { firstName: string; lastName: string; gender: 'male' | 'female' }
type RecruiterForm = CredentialsForm & { firstName: string; lastName: string; companyName: string; companyLocation: string; industry: string; companyDescription: string; websiteUrl: string; contactPhone: string }


function setValidationErrors(issues: { path: PropertyKey[]; message: string }[], setError: (name: never, error: { type: string; message: string }) => void) {
  for (const issue of issues) {
    const key = issue.path.join('.') as never
    setError(key, { type: 'validate', message: issue.message })
  }
}

function fieldError(errors: FieldErrors<FieldValues>, name: string): string | undefined {
  const item = errors[name]
  return item && typeof item.message === 'string' ? item.message : undefined
}

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [serverError, setServerError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError, formState: { errors } } = useForm<CredentialsForm>()
  const returnTo = searchParams.get('returnTo')
  const submit = handleSubmit(async (form) => {
    setServerError(null)
    const parsed = credentialsSchema.safeParse(form)
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setError as never); return }
    setBusy(true)
    try {
      const user = await signIn(parsed.data.email, parsed.data.password)
      navigate(returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : homeFor(user.roles[0]), { replace: true })
    } catch (error) { setServerError(error) } finally { setBusy(false) }
  })
  return <main className="content-wrap auth-wrap"><section className="auth-panel"><div className="auth-symbol"><LockKeyhole size={22} /></div><h1>مرحبًا بعودتك</h1><p>سجّل الدخول لمتابعة مسارك المهني.</p><form className="stack-form" onSubmit={submit} noValidate>
    <Field label="البريد الإلكتروني" error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field>
    <Field label="كلمة المرور" error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="current-password" dir="ltr" {...register('password')} /></Field>
    <InlineError error={serverError} /><Button type="submit" busy={busy}>تسجيل الدخول</Button>
  </form><p className="auth-foot">ليس لديك حساب؟ <Link to="/register/job-seeker">إنشاء حساب باحث عن عمل</Link></p></section></main>
}

export function RegisterPage() {
  const { kind } = useParams()
  return kind === 'recruiter' ? <RecruiterRegistration /> : kind === 'job-seeker' ? <SeekerRegistration /> : <main className="content-wrap auth-wrap"><div className="auth-panel"><h1>نوع الحساب غير معروف</h1><p>اختر طريقة التسجيل المناسبة لك.</p><Link className="button button-primary" to="/register/job-seeker">باحث عن عمل</Link></div></main>
}

function SeekerRegistration() {
  const { registerSeeker } = useAuth()
  const [error, setError] = useState<unknown>(null)
  const [created, setCreated] = useState(false)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<SeekerForm>()
  const submit = handleSubmit(async (form) => {
    setError(null)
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
}

function RecruiterRegistration() {
  const { registerRecruiter } = useAuth()
  const [error, setError] = useState<unknown>(null)
  const [created, setCreated] = useState(false)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<RecruiterForm>()
  const submit = handleSubmit(async (form) => {
    setError(null)
    const parsed = recruiterRegistrationSchema.safeParse(form)
    if (!parsed.success) { setValidationErrors(parsed.error.issues, setFieldError as never); return }
    setBusy(true)
    try { await registerRecruiter(parsed.data); setCreated(true) } catch (reason) { setError(reason) } finally { setBusy(false) }
  })
  if (created) return <RegistrationSuccess title="وصل طلب إنشاء حساب الشركة" detail="يمكنك تسجيل الدخول وإكمال إعداد شركتك. ستظل الفرص خاصة حتى اعتماد الشركة." />
  return <main className="content-wrap auth-wrap"><section className="auth-panel auth-panel-wide"><div className="auth-symbol"><BuildingRegistrationIcon /></div><h1>سجّل جهة العمل</h1><p>تبدأ حسابات الشركات بحالة مراجعة. لن تظهر الفرص للعامة قبل اعتماد الشركة والفرصة.</p><form className="stack-form two-col-form" onSubmit={submit} noValidate>
    <Field label="الاسم الأول" error={fieldError(errors as FieldErrors<FieldValues>, 'firstName')}><TextInput autoComplete="given-name" {...register('firstName')} /></Field><Field label="اسم العائلة" error={fieldError(errors as FieldErrors<FieldValues>, 'lastName')}><TextInput autoComplete="family-name" {...register('lastName')} /></Field>
    <Field label="البريد الإلكتروني" error={fieldError(errors as FieldErrors<FieldValues>, 'email')}><TextInput type="email" autoComplete="email" dir="ltr" {...register('email')} /></Field><Field label="كلمة المرور" hint="10 أحرف على الأقل، مع حرف كبير وصغير ورقم." error={fieldError(errors as FieldErrors<FieldValues>, 'password')}><TextInput type="password" autoComplete="new-password" dir="ltr" {...register('password')} /></Field>
    <Field label="اسم الشركة" error={fieldError(errors as FieldErrors<FieldValues>, 'companyName')}><TextInput {...register('companyName')} /></Field><Field label="المجال" error={fieldError(errors as FieldErrors<FieldValues>, 'industry')}><TextInput {...register('industry')} placeholder="مثال: التكنولوجيا" /></Field>
    <Field label="الموقع" error={fieldError(errors as FieldErrors<FieldValues>, 'companyLocation')}><TextInput {...register('companyLocation')} placeholder="المدينة أو المنطقة" /></Field><Field label="الموقع الإلكتروني (اختياري)" error={fieldError(errors as FieldErrors<FieldValues>, 'websiteUrl')}><TextInput type="url" dir="ltr" {...register('websiteUrl')} /></Field><Field label="رقم التواصل (اختياري)" error={fieldError(errors as FieldErrors<FieldValues>, 'contactPhone')}><TextInput type="tel" autoComplete="tel" dir="ltr" placeholder="+20 100 000 0000" {...register('contactPhone')} /></Field>
    <div className="form-full"><Field label="نبذة عن الشركة" error={fieldError(errors as FieldErrors<FieldValues>, 'companyDescription')}><TextArea rows={4} {...register('companyDescription')} /></Field><InlineError error={error} /><Button type="submit" busy={busy}>إرسال طلب التسجيل</Button></div>
  </form><p className="auth-foot">لست جهة عمل؟ <Link to="/register/job-seeker">سجّل كباحث عن عمل</Link> · <Link to="/login">لديك حساب بالفعل</Link></p></section></main>
}

function RegistrationSuccess({ title, detail }: { title: string; detail: string }) {
  return <main className="content-wrap auth-wrap"><section className="auth-panel"><Notice>{title}</Notice><h1>{title}</h1><p>{detail}</p><Link className="button button-primary" to="/login">الانتقال لتسجيل الدخول <ArrowLeft size={16} /></Link></section></main>
}

function BuildingRegistrationIcon() { return <span aria-hidden="true">CB</span> }
