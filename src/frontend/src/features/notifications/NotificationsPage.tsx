import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, CheckCheck, Bell } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { notificationsApi } from '@/api/notifications'
import { Button, EmptyState, ErrorState, InlineError, Loading, PageTitle } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'
import { formatDate } from '@/lib/format'

const pageSize = 20

export function NotificationsPage() {
  const { user } = useAuth()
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
    <PageTitle title="الإشعارات" description="تابع تحديثات طلباتك، وقرارات الجامعة والشركات من مكان واحد."
      action={data.unreadCount > 0 ? <Button variant="secondary" busy={markAllRead.isPending} onClick={() => markAllRead.mutate()}><CheckCheck size={16} /> قراءة الكل</Button> : undefined} />
    <InlineError error={markRead.error ?? markAllRead.error} />
    {data.totalCount ? <>
      <div className="notification-summary"><Bell size={17} /><span>{data.unreadCount ? `${data.unreadCount} إشعار غير مقروء` : 'كل الإشعارات مقروءة'}</span></div>
      <div className="notification-list">{data.items.map((item) => <article className={item.readAt ? 'notification-row is-read' : 'notification-row is-unread'} key={item.id}>
        <span className="notification-state" aria-hidden="true">{item.readAt ? <Check size={15} /> : <i />}</span>
        <div className="notification-copy"><h2><Link to={item.path} onClick={(event) => {
          if (item.readAt) return
          event.preventDefault()
          markRead.mutate(item.id, { onSuccess: () => navigate(item.path) })
        }}>{item.title}</Link></h2><p>{item.message}</p><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time></div>
        {!item.readAt && <button className="notification-read-action" type="button" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}>تمت قراءته</button>}
      </article>)}</div>
      {pageCount > 1 && <nav className="pagination-row" aria-label="صفحات الإشعارات"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>السابق</Button><span>صفحة {page} من {pageCount}</span><Button variant="secondary" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>التالي <ArrowLeft size={15} /></Button></nav>}
    </> : <EmptyState title="لا توجد إشعارات بعد" body="ستظهر هنا تحديثات طلبات التقديم، وقرارات الجامعة والشركات عند حدوثها." />}
  </main>
}
