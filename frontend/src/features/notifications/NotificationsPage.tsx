import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCheck, Bell } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { notificationsApi } from '@/api/notifications'
import { Button, DirectionalArrow, EmptyState, ErrorState, InlineError, Loading, PageTitle } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'
import { formatDate } from '@/lib/format'
import { useLanguage } from '@/i18n/useLanguage'

const pageSize = 20

export function NotificationsPage() {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const client = useQueryClient()
  const queryKey = ['notifications', user?.id] as const
  const query = useQuery({ queryKey: [...queryKey, page, pageSize], queryFn: () => notificationsApi.list(page, pageSize) })
  const markRead = useMutation({ mutationFn: notificationsApi.markRead, onSuccess: async () => { await client.invalidateQueries({ queryKey }) } })
  const markAllRead = useMutation({ mutationFn: notificationsApi.markAllRead, onSuccess: async () => { await client.invalidateQueries({ queryKey }) } })

  if (query.isPending) return <main className="content-wrap"><Loading /></main>
  if (query.isError) return <main className="content-wrap"><ErrorState error={query.error} onRetry={() => void query.refetch()} /></main>

  const data = query.data
  const pageCount = Math.max(1, Math.ceil(data.totalCount / data.pageSize))
  return <main className="content-wrap notifications-page">
    <PageTitle title={t('notificationsTitle')} description={t('notificationsDescription')}
      action={data.unreadCount > 0 ? <Button variant="secondary" busy={markAllRead.isPending} onClick={() => markAllRead.mutate()}><CheckCheck size={16} /> {t('markAllRead')}</Button> : undefined} />
    <InlineError error={markRead.error ?? markAllRead.error} />
    {data.totalCount ? <>
      <div className="notification-summary"><Bell size={17} /><span>{data.unreadCount ? t('unreadNotificationsCount', { count: data.unreadCount }) : t('allNotificationsRead')}</span></div>
      <div className="notification-list">{data.items.map((item) => <article className={item.readAt ? 'notification-row is-read' : 'notification-row is-unread'} key={item.id}>
        <span className="notification-state" aria-hidden="true">{item.readAt ? <Check size={15} /> : <i />}</span>
        <div className="notification-copy"><h2><Link to={item.path} onClick={(event) => {
          if (item.readAt) return
          event.preventDefault()
          markRead.mutate(item.id, { onSuccess: () => navigate(item.path) })
        }}>{item.title}</Link></h2><p>{item.message}</p><time dateTime={item.createdAt}>{formatDate(item.createdAt, locale)}</time></div>
        {!item.readAt && <button className="notification-read-action" type="button" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}>{t('markAsRead')}</button>}
      </article>)}</div>
      {pageCount > 1 && <nav className="pagination-row" aria-label={t('notificationsPaginationLabel')}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>{t('previous')}</Button><span>{t('pageOf', { page, total: pageCount })}</span><Button variant="secondary" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>{t('next')} <DirectionalArrow size={15} /></Button></nav>}
    </> : <EmptyState title={t('noNotificationsTitle')} body={t('noNotificationsBody')} />}
  </main>
}
