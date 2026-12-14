export const KINDS = ['Cabin', 'House', 'Loft', 'Boat'] as const;

export interface Stay {
  readonly name: string;
  readonly place: string;
  readonly kind: (typeof KINDS)[number];
  /** In dollars, for one night. */
  readonly price: number;
}

export const MAX_PRICE = 300;

export const STAYS: readonly Stay[] = [
  { name: 'Pine Cabin', place: 'Lake Tahoe', kind: 'Cabin', price: 145 },
  { name: 'Harbor Loft', place: 'Lisbon', kind: 'Loft', price: 120 },
  { name: 'Canal Boat', place: 'Amsterdam', kind: 'Boat', price: 165 },
  { name: 'Garden House', place: 'Kyoto', kind: 'House', price: 210 },
  { name: 'Ridge Cabin', place: 'Bergen', kind: 'Cabin', price: 95 },
  { name: 'Brick Loft', place: 'Chicago', kind: 'Loft', price: 180 },
  { name: 'Stone House', place: 'Tuscany', kind: 'House', price: 265 },
  { name: 'River Boat', place: 'Paris', kind: 'Boat', price: 190 },
  { name: 'Snow Cabin', place: 'Banff', kind: 'Cabin', price: 230 },
];
