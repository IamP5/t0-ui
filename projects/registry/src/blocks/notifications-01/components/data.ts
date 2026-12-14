export type NotificationPlace = 'inbox' | 'archive' | 'trash';

export interface NotificationItem {
  readonly id: string;
  /** The person or the service it comes from. */
  readonly from: string;
  /** A person has initials. A message of a service has an icon for how it went. */
  readonly initials?: string;
  readonly kind?: 'success' | 'warning';
  /** What happened, up to the thing it happened to. */
  readonly text: string;
  readonly subject: string;
  readonly href: string;
  readonly time: string;
  readonly unread: boolean;
  readonly place: NotificationPlace;
}

// This is sample data.
export const notifications: readonly NotificationItem[] = [
  { id: '1', from: 'Olivia Martin', initials: 'OM', text: 'commented on', subject: 'Q3 roadmap', href: '#', time: '2 min ago', unread: true, place: 'inbox' },
  { id: '2', from: 'Deployments', kind: 'warning', text: 'could not build', subject: 'acme-web', href: '#', time: '18 min ago', unread: true, place: 'inbox' },
  { id: '3', from: 'Jackson Lee', initials: 'JL', text: 'asked you to review', subject: 'Invoice export', href: '#', time: '1 h ago', unread: true, place: 'inbox' },
  { id: '4', from: 'Billing', kind: 'success', text: 'received the payment for', subject: 'March 2026', href: '#', time: '5 h ago', unread: false, place: 'inbox' },
  { id: '5', from: 'Sofia Davis', initials: 'SD', text: 'shared a file with you,', subject: 'Brand guidelines', href: '#', time: 'Yesterday', unread: false, place: 'inbox' },
  { id: '6', from: 'William Kim', initials: 'WK', text: 'invited you to', subject: 'Design weekly', href: '#', time: '3 days ago', unread: false, place: 'archive' },
];
