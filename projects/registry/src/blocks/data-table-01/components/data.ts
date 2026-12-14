export const STATUSES = ['Pending', 'Paid', 'Shipped'] as const;
export type Status = (typeof STATUSES)[number];

export interface Order {
  readonly id: string;
  readonly customer: string;
  readonly status: Status;
  /** The day, as `2026-05-28`. */
  readonly placed: string;
  readonly items: number;
  readonly total: number;
}

export const orders: readonly Order[] = [
  { id: '3210', customer: 'Olivia Martin', status: 'Pending', placed: '2026-05-28', items: 3, total: 184 },
  { id: '3209', customer: 'Jackson Lee', status: 'Paid', placed: '2026-05-28', items: 1, total: 39 },
  { id: '3208', customer: 'Isabella Nguyen', status: 'Shipped', placed: '2026-05-27', items: 6, total: 912.5 },
  { id: '3207', customer: 'William Kim', status: 'Paid', placed: '2026-05-26', items: 2, total: 99 },
  { id: '3206', customer: 'Sofia Davis', status: 'Shipped', placed: '2026-05-26', items: 4, total: 348.75 },
  { id: '3205', customer: 'Liam Johnson', status: 'Pending', placed: '2026-05-25', items: 1, total: 250 },
  { id: '3204', customer: 'Emma Brown', status: 'Shipped', placed: '2026-05-24', items: 12, total: 1499 },
  { id: '3203', customer: 'Noah Williams', status: 'Paid', placed: '2026-05-23', items: 2, total: 150 },
  { id: '3202', customer: 'Ava Garcia', status: 'Shipped', placed: '2026-05-22', items: 5, total: 450.2 },
  { id: '3201', customer: 'Lucas Müller', status: 'Pending', placed: '2026-05-21', items: 1, total: 64.9 },
  { id: '3200', customer: 'Mia Rossi', status: 'Shipped', placed: '2026-05-20', items: 3, total: 275 },
  { id: '3199', customer: 'Ethan Clark', status: 'Paid', placed: '2026-05-19', items: 8, total: 1120 },
  { id: '3198', customer: 'Amelia Scott', status: 'Shipped', placed: '2026-05-18', items: 2, total: 86.4 },
  { id: '3197', customer: 'Hugo Dubois', status: 'Pending', placed: '2026-05-17', items: 7, total: 639 },
  { id: '3196', customer: 'Zoe Adams', status: 'Shipped', placed: '2026-05-16', items: 1, total: 18.5 },
  { id: '3195', customer: 'Daniel Costa', status: 'Paid', placed: '2026-05-15', items: 3, total: 207.3 },
  { id: '3194', customer: 'Chloe Turner', status: 'Shipped', placed: '2026-05-14', items: 10, total: 1340 },
  { id: '3193', customer: 'Yuki Tanaka', status: 'Shipped', placed: '2026-05-13', items: 2, total: 118 },
  { id: '3192', customer: 'Leah Cohen', status: 'Paid', placed: '2026-05-12', items: 4, total: 392 },
  { id: '3191', customer: 'Omar Haddad', status: 'Shipped', placed: '2026-05-11', items: 1, total: 45 },
  { id: '3190', customer: 'Nina Petrov', status: 'Shipped', placed: '2026-05-10', items: 6, total: 724.6 },
  { id: '3189', customer: 'Samuel Wright', status: 'Shipped', placed: '2026-05-09', items: 2, total: 131 },
];
