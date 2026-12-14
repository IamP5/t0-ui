export interface Column {
  readonly id: string;
  readonly name: string;
  readonly price: string;
}

/** Your product. Its column stays on a phone, beside the one the visitor picks. */
export const PRODUCT: Column = { id: 'acme', name: 'Acme', price: '$12 per seat' };

export const RIVALS: readonly Column[] = [
  { id: 'suite', name: 'Legacy suite', price: '$28 per seat' },
  { id: 'tools', name: 'Point tools', price: '$18 per seat' },
  { id: 'in-house', name: 'In-house', price: 'Your own time' },
];

export interface Feature {
  readonly id: string;
  readonly name: string;
  readonly hint?: string;
  readonly isNew?: boolean;
  /** By column id. True draws a check, false a dash, and a text says what the limit is. */
  readonly values: Readonly<Record<string, boolean | string>>;
}

export interface Section {
  readonly id: string;
  readonly title: string;
  readonly features: readonly Feature[];
}

export const SECTIONS: readonly Section[] = [
  {
    id: 'work',
    title: 'Everyday work',
    features: [
      { id: 'projects', name: 'Projects', values: { acme: 'Unlimited', suite: 'Up to 50', tools: 'Up to 10', 'in-house': 'Unlimited' } },
      { id: 'comments', name: 'Comments and mentions', values: { acme: true, suite: true, tools: true, 'in-house': true } },
      { id: 'live', name: 'Editing together', hint: 'Everyone sees a change as it is typed', values: { acme: true, suite: false, tools: true, 'in-house': false } },
      { id: 'offline', name: 'Offline mode', values: { acme: true, suite: 'Desktop only', tools: false, 'in-house': false } },
    ],
  },
  {
    id: 'automation',
    title: 'Automation',
    features: [
      { id: 'rules', name: 'Rules and triggers', values: { acme: true, suite: true, tools: 'Paid extra', 'in-house': true } },
      { id: 'summaries', name: 'Written summaries', isNew: true, values: { acme: true, suite: false, tools: false, 'in-house': false } },
      { id: 'api', name: 'Public API', values: { acme: true, suite: true, tools: true, 'in-house': true } },
      { id: 'webhooks', name: 'Webhooks', values: { acme: true, suite: true, tools: false, 'in-house': true } },
    ],
  },
  {
    id: 'security',
    title: 'Security and support',
    features: [
      { id: 'sso', name: 'Single sign-on', values: { acme: true, suite: 'Top plan only', tools: false, 'in-house': true } },
      { id: 'audit', name: 'Audit log', hint: 'Who changed what, for one year', values: { acme: true, suite: true, tools: false, 'in-house': false } },
      { id: 'backups', name: 'Daily backups', values: { acme: true, suite: true, tools: true, 'in-house': true } },
      { id: 'support', name: 'Support', values: { acme: 'Within 4 hours', suite: 'Within 2 days', tools: 'Email only', 'in-house': false } },
    ],
  },
];
