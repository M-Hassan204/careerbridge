import { useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Check, LoaderCircle, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '@/api/client'
import { useLanguage } from '@/i18n/useLanguage'
import type { MessageKey } from '@/i18n/messages'

export function DirectionalArrow({ size = 16 }: { size?: number }) {
  const { direction } = useLanguage()
  return direction === 'rtl' ? <ArrowLeft size={size} aria-hidden="true" /> : <ArrowRight size={size} aria-hidden="true" />
}

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

export function Loading({ label }: { label?: string }) {
  const { t } = useLanguage()
  return <div className="state-block" role="status"><LoaderCircle className="spin" aria-hidden="true" /><span>{label ?? t('loadingData')}</span></div>
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useLanguage()
  const message = error instanceof ApiError ? error.message : t('requestFailedBody')
  return <div className="notice notice-error" role="alert"><AlertCircle aria-hidden="true" /><div><strong>{t('requestFailedTitle')}</strong><p>{message}</p>{onRetry && <button className="button button-quiet" onClick={onRetry}><RefreshCw size={16} /> {t('retry')}</button>}</div></div>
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

const statusLabelKeys: Record<string, MessageKey> = {
  submitted: 'statusSubmitted',
  underReview: 'statusUnderReview',
  accepted: 'statusAccepted',
  rejected: 'statusRejected',
  withdrawn: 'statusWithdrawn',
  draft: 'statusDraft',
  pendingReview: 'statusPendingReview',
  published: 'statusPublished',
  closed: 'statusClosed',
  Pending: 'statusPendingReview',
  Approved: 'statusApproved',
  Rejected: 'statusRejectedFem',
  notRequested: 'statusNotRequested',
  pending: 'statusPendingUni',
  approved: 'statusApprovedStudent',
  pendingRecruiter: 'statusPendingRecruiter',
  recruiterDeclined: 'statusRecruiterDeclined',
  pendingStudent: 'statusPendingStudent',
  studentDeclined: 'statusStudentDeclined',
  studentAccepted: 'statusStudentAccepted',
}

export function StatusBadge({ value }: { value: string }) {
  const { t } = useLanguage()
  const tone = ['accepted', 'published', 'Approved', 'approved', 'studentAccepted'].includes(value) ? 'good' : ['rejected', 'Rejected', 'closed', 'recruiterDeclined', 'studentDeclined'].includes(value) ? 'bad' : ['draft', 'withdrawn', 'notRequested'].includes(value) ? 'muted' : 'pending'
  const labelKey = statusLabelKeys[value]
  return <span className={`status-badge status-${tone}`}><span className="status-dot" />{labelKey ? t(labelKey) : value}</span>
}

export function InlineError({ error }: { error: unknown }) {
  const { t } = useLanguage()
  const [dismissed, setDismissed] = useState(false)
  if (!error || dismissed) return null
  const message = error instanceof Error ? error.message : t('inlineErrorFallback')
  return <div className="inline-error" role="alert"><span>{message}</span><button onClick={() => setDismissed(true)} aria-label={t('dismissMessage')}>×</button></div>
}

export function AsyncForm({ onSubmit, children, className }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: ReactNode; className?: string }) {
  return <form className={className} onSubmit={onSubmit} noValidate>{children}</form>
}

export function SectionHeading({ title, description, to, linkLabel }: { title: string; description?: string; to?: string; linkLabel?: string }) {
  return <div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{to && linkLabel && <Link className="text-link" to={to}>{linkLabel} <ArrowUpRight size={16} /></Link>}</div>
}

export function PageError({ title, detail }: { title: string; detail: string }) {
  const { t } = useLanguage()
  return <main className="content-wrap"><div className="empty-state"><AlertCircle className="error-mark" size={32} /><h1>{title}</h1><p>{detail}</p><Link className="button button-primary" to="/">{t('backToHome')}</Link></div></main>
}

export function PageNotFound() {
  const { t } = useLanguage()
  return <PageError title={t('pageNotFound')} detail={t('pageNotFoundDetail')} />
}
