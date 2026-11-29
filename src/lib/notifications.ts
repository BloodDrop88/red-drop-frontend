import type { ApiNotification } from '../api/notifications'

// The bell's texts for each template in api.md (Templates). The bot has its own texts for Telegram; these are
// shorter, with a title to scan and a page to open. A template this website does not know yet still shows.
export interface NotificationView {
  title: string
  body: string
  link: string | null
  tone: 'urgent' | 'good' | 'bad' | 'info'
}

const URGENCY_LABEL: Record<string, string> = { critical: 'Critical', urgent: 'Urgent', normal: 'Blood needed' }
const CLOSED_REASON: Record<string, string> = {
  cancelled: 'was cancelled',
  expired: 'has expired',
  fulfilled: 'now has all the blood it needs',
}

type Params = Record<string, unknown>
const text = (p: Params, key: string) => (typeof p[key] === 'string' || typeof p[key] === 'number' ? String(p[key]) : '')
const requestLink = (p: Params) => (p.requestId ? `/requests/${text(p, 'requestId')}` : null)

const RENDERERS: Record<string, (p: Params) => NotificationView> = {
  request_alert: (p) => {
    const units = Number(p.units) || 1
    return {
      title: `${URGENCY_LABEL[text(p, 'urgency')] ?? 'Blood needed'}: ${text(p, 'bloodType')} needed`,
      body: `${text(p, 'hospital')}, ${text(p, 'distanceKm')} km from you. ${units} unit${units === 1 ? '' : 's'} needed.`,
      link: requestLink(p),
      tone: 'urgent',
    }
  },
  request_rejected: (p) => ({
    title: 'Request rejected',
    body: `Your ${text(p, 'bloodType')} request at ${text(p, 'hospital')} was rejected: ${text(p, 'reason')}`,
    link: requestLink(p),
    tone: 'bad',
  }),
  donor_coming: (p) => ({
    title: 'A donor is on the way',
    body: `${text(p, 'donorFirstName')} (${text(p, 'bloodType')}) is going to ${text(p, 'hospital')} to donate for your request.`,
    link: requestLink(p),
    tone: 'good',
  }),
  arrival_details: (p) => ({
    title: 'Thank you for responding',
    body: `Please go to ${text(p, 'hospital')}, ${text(p, 'address')}. Bring your ID.`,
    link: requestLink(p),
    tone: 'info',
  }),
  thank_you: (p) => ({
    title: 'Donation confirmed',
    body: `Thank you, ${text(p, 'firstName')}. Your donation at ${text(p, 'hospital')} was confirmed. You can donate again in 56 days.`,
    link: '/profile',
    tone: 'good',
  }),
  request_closed: (p) => ({
    title: 'No need to go',
    body: `The request at ${text(p, 'hospital')} ${CLOSED_REASON[text(p, 'reason')] ?? 'is closed'}. Thank you for responding.`,
    link: requestLink(p),
    tone: 'info',
  }),
  request_expired: (p) => ({
    title: 'Request expired',
    body: `Your ${text(p, 'bloodType')} request at ${text(p, 'hospital')} has expired. If you still need blood, send a new request.`,
    link: requestLink(p),
    tone: 'bad',
  }),
  stale_admin: (p) => ({
    title: 'Needs confirmation',
    body: `Nobody answered "Did you receive the blood?" for 24 hours on the ${text(p, 'bloodType')} request at ${text(p, 'hospital')}.`,
    link: requestLink(p),
    tone: 'bad',
  }),
  join_request: (p) => ({
    title: 'New join request',
    body: `${text(p, 'applicantFirstName')} (${text(p, 'title')}) asked to join ${text(p, 'organization')}.`,
    link: '/profile/organization',
    tone: 'info',
  }),
  join_request_unmanaged: (p) => ({
    title: 'Join request needs an admin',
    body: `${text(p, 'applicantFirstName')} (${text(p, 'title')}) asked to join ${text(p, 'organization')}, which has no admin yet.`,
    link: '/admin/orgs',
    tone: 'info',
  }),
  join_decided: (p) => ({
    title: p.approved ? 'Join request approved' : 'Join request declined',
    body: p.approved
      ? `You are now a member of ${text(p, 'organization')}. Requests you post go to donors right away.`
      : `Your request to join ${text(p, 'organization')} was declined.`,
    link: p.approved ? '/profile/organization' : '/profile',
    tone: p.approved ? 'good' : 'bad',
  }),
  org_registered: (p) => ({
    title: 'Organization to verify',
    body: `${text(p, 'organization')} registered and is waiting to be verified.`,
    link: '/admin/orgs',
    tone: 'info',
  }),
  org_decided: (p) => ({
    title: p.approved ? 'Organization verified' : 'Registration declined',
    body: p.approved
      ? `${text(p, 'organization')} is verified, and you are its admin.`
      : `The registration of ${text(p, 'organization')} was declined: ${text(p, 'reason')}`,
    link: p.approved ? '/profile/organization' : '/profile',
    tone: p.approved ? 'good' : 'bad',
  }),
  walkin_ineligible_donor: (p) => ({
    title: 'Not eligible today',
    body: `Staff at ${text(p, 'bloodBank')} marked you as not eligible today, so nothing was counted.`,
    link: '/activity?tab=responses',
    tone: 'info',
  }),
  role_changed: (p) => ({
    title: p.role === 'org_admin' ? 'You are now an admin' : 'You are now staff',
    body:
      p.role === 'org_admin'
        ? `You can now review join requests and members at ${text(p, 'organization')}.`
        : `You are now staff at ${text(p, 'organization')}. Its admins review join requests.`,
    link: '/profile/organization',
    tone: 'info',
  }),
}

export function describeNotification(notification: ApiNotification): NotificationView {
  const render = RENDERERS[notification.template]
  if (render) return render(notification.params ?? {})
  return { title: 'Update', body: 'Something changed in Red Drop.', link: null, tone: 'info' }
}
