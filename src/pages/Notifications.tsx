import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { IconBell, IconChevronLeft, IconChevronRight } from '../components/icons'
import { Note } from '../components/ui/Note'
import { cn, timeAgo } from '../lib/format'
import { describeNotification, type NotificationView } from '../lib/notifications'
import { useAuthStore } from '../stores/authStore'
import { useNotificationStore } from '../stores/notificationStore'

const TONE_DOT: Record<NotificationView['tone'], string> = {
  urgent: 'bg-brand',
  bad: 'bg-brand-dark',
  good: 'bg-green',
  info: 'bg-muted',
}

// The bell (api.md, GET /me/notifications): every message Red Drop sent this user, newest first,
// whether or not they connected Telegram. Opening the page marks them read.
export default function Notifications() {
  const navigate = useNavigate()
  const telegramLinked = useAuthStore((s) => s.user?.telegram?.linked)
  const items = useNotificationStore((s) => s.items)
  const loaded = useNotificationStore((s) => s.loaded)
  const fetch = useNotificationStore((s) => s.fetch)
  const markAllRead = useNotificationStore((s) => s.markAllRead)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch()
      .then(() => markAllRead())
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load your notifications.'))
  }, [fetch, markAllRead])

  return (
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col gap-[18px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Notifications</h1>
      </div>

      {error && <Note tone="bad">{error}</Note>}

      {telegramLinked === false && (
        <Note tone="info">
          Urgent alerts show here. To get them on your phone straight away,{' '}
          <Link to="/profile" className="font-semibold text-brand">
            connect Telegram
          </Link>
          .
        </Note>
      )}

      {!loaded && !error ? (
        <p className="py-10 text-center text-sm text-soft">Loading…</p>
      ) : loaded && items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-neutral-tint text-ink">
            <IconBell size={20} />
          </span>
          <p className="text-sm font-semibold">No notifications yet</p>
          <p className="text-xs text-soft">Alerts and updates about your requests and donations will show here.</p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
          {items.map((notification, index) => {
            const view = describeNotification(notification)
            const content = (
              <>
                <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', TONE_DOT[view.tone])} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={cn('text-sm', notification.read ? 'font-medium' : 'font-semibold')}>{view.title}</span>
                    <span className="shrink-0 text-[11px] text-soft">{timeAgo(notification.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-soft">{view.body}</p>
                  {!notification.read && <span className="sr-only">Unread.</span>}
                </div>
                {view.link && <IconChevronRight size={16} />}
              </>
            )
            const rowClass = cn(
              'flex items-start gap-3 px-4 py-3.5',
              index < items.length - 1 && 'border-b border-line',
              !notification.read && 'bg-brand-tint/40',
            )
            return (
              <li key={notification.id}>
                {view.link ? (
                  <Link to={view.link} className={rowClass}>
                    {content}
                  </Link>
                ) : (
                  <div className={rowClass}>{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
