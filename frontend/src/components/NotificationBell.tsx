import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { notificationsApi } from '@/api/notifications'
import { useAuth } from '@/features/auth/useAuth'
import { useLanguage } from '@/i18n/useLanguage'

export function NotificationBell() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const { data } = useQuery({
    queryKey: ['notifications', user?.id, 1, 5],
    queryFn: () => notificationsApi.list(1, 5),
    enabled: Boolean(user?.id),
    refetchInterval: 60_000,
  })
  const unreadCount = data?.unreadCount ?? 0
  return <Link className="notification-bell" to="/notifications" aria-label={unreadCount ? t('notificationsUnreadAria', { count: unreadCount }) : t('notificationsAria')}>
    <Bell size={19} aria-hidden="true" />
    {unreadCount > 0 && <span className="notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
  </Link>
}
