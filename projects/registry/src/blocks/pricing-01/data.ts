export interface Plan {
  readonly name: string;
  readonly description: string;
  /** The price of one month in dollars, when the customer pays every month. */
  readonly monthly: number;
  /** The price of one month in dollars, when the customer pays once a year. */
  readonly yearly: number;
  readonly features: readonly string[];
  readonly action: string;
  /** The plan most customers take. Mark one. */
  readonly featured?: boolean;
}

export const PLANS: readonly Plan[] = [
  {
    name: 'Starter',
    description: 'For one person with one inbox.',
    monthly: 0,
    yearly: 0,
    features: ['1 user', '1 channel', '30 days of history'],
    action: 'Start for free',
  },
  {
    name: 'Team',
    description: 'For one support team.',
    monthly: 30,
    yearly: 24,
    features: ['Up to 20 users', 'All channels', 'Shared drafts', 'History without a limit'],
    action: 'Try Team',
    featured: true,
  },
  {
    name: 'Business',
    description: 'For several teams and brands.',
    monthly: 80,
    yearly: 64,
    features: ['Users without a limit', 'Single sign-on', 'Audit log', 'Support by phone'],
    action: 'Try Business',
  },
];
