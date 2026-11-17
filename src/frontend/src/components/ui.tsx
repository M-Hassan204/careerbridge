import { useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, ArrowUpRight, Check, LoaderCircle, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '@/api/client'

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

export function Loading({ label = 'جارٍ تحميل البيانات…' }: { label?: string }) {
  return <div className="state-block" role="status"><LoaderCircle className="spin" aria-hidden="true" /><span>{label}</span></div>
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : 'تعذر الاتصال بالخدمة. تحقق من اتصالك ثم حاول مرة أخرى.'
  return <div className="notice notice-error" role="alert"><AlertCircle aria-hidden="true" /><div><strong>لم نتمكن من إكمال الطلب</strong><p>{message}</p>{onRetry && <button className="button button-quiet" onClick={onRetry}><RefreshCw size={16} /> إعادة المحاولة</button>}</div></div>
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-mark" aria-hidden="true"><ArrowUpRight size={20} /></div><h2>{title}</h2><p>{body}</p>{action}</div>
}

export function Notice({ children, kind = 'success' }: { children: ReactNode; kind?: 'success' | 'warning' | 'info' }) {
  return <div className={`notice notice-${kind}`} role="status"><Check aria-hidden="true" /><div>{children}</div></div>
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <small>{hint}</small>}{error && <small className="field-error" role="alert">{error}</small>}</label>
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className="form-control" {...props} />
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="form-control" {...props} />
}

export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className="form-select" {...props} />
}

export function Button({ children, busy, variant = 'primary', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; variant?: 'primary' | 'secondary' | 'quiet' | 'danger' }) {
  return <button className={`button button-${variant}`} disabled={props.disabled || busy} {...props}>{busy && <LoaderCircle className="spin" size={16} aria-hidden="true" />}{children}</button>
}

export function StatusBadge({ value }: { value: string }) {
  const labels: Record<string, string> = {
    submitted: 'تم التقديم', underReview: 'قيد المراجعة', accepted: 'مقبول', rejected: 'مرفوض', withdrawn: 'منسحب',
    draft: 'مسودة', pendingReview: 'بانتظار المراجعة', published: 'منشورة', closed: 'مغلقة', Pending: 'بانتظار المراجعة', Approved: 'معتمدة', Rejected: 'مرفوضة',
    notRequested: 'لم يُرسل طلب ربط', pending: 'بانتظار موافقة الجامعة', approved: 'طالب معتمد',
    pendingRecruiter: 'بانتظار رد الشركة', recruiterDeclined: 'لم تعتمد الشركة الترشيح',
    pendingStudent: 'بانتظار رد الطالب', studentDeclined: 'اعتذر الطالب', studentAccepted: 'قبل الدعوة',
  }
  const tone = ['accepted', 'published', 'Approved', 'approved', 'studentAccepted'].includes(value) ? 'good' : ['rejected', 'Rejected', 'closed', 'recruiterDeclined', 'studentDeclined'].includes(value) ? 'bad' : ['draft', 'withdrawn', 'notRequested'].includes(value) ? 'muted' : 'pending'
  return <span className={`status-badge status-${tone}`}><span className="status-dot" />{labels[value] ?? value}</span>
}

export function InlineError({ error }: { error: unknown }) {
  const [dismissed, setDismissed] = useState(false)
  if (!error || dismissed) return null
  const message = error instanceof Error ? error.message : 'تعذر إكمال الطلب.'
  return <div className="inline-error" role="alert"><span>{message}</span><button onClick={() => setDismissed(true)} aria-label="إخفاء الرسالة">×</button></div>
}

export function AsyncForm({ onSubmit, children, className }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: ReactNode; className?: string }) {
  return <form className={className} onSubmit={onSubmit} noValidate>{children}</form>
}

export function SectionHeading({ title, description, to, linkLabel }: { title: string; description?: string; to?: string; linkLabel?: string }) {
  return <div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{to && linkLabel && <Link className="text-link" to={to}>{linkLabel} <ArrowUpRight size={16} /></Link>}</div>
}

export function PageError({ title, detail }: { title: string; detail: string }) {
  return <main className="content-wrap"><div className="empty-state"><AlertCircle className="error-mark" size={32} /><h1>{title}</h1><p>{detail}</p><Link className="button button-primary" to="/">العودة للرئيسية</Link></div></main>
}

export function PageNotFound() { return <PageError title="الصفحة غير موجودة" detail="قد يكون الرابط غير صحيح أو أن الصفحة نُقلت." /> }
