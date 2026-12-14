export interface Post {
  readonly id: string;
  readonly title: string;
  readonly excerpt: string;
  readonly topic: string;
  /** A day such as `2026-11-24`. */
  readonly date: string;
  /** Minutes to read. */
  readonly minutes: number;
  readonly author: { readonly name: string; readonly initials: string };
  /** The address of a picture for the top of the card. A card looks right without one. */
  readonly image?: string;
}

const MAYA = { name: 'Maya Lindholm', initials: 'ML' };
const TOMAS = { name: 'Tomás Rocha', initials: 'TR' };
const PRIYA = { name: 'Priya Nair', initials: 'PN' };

/** Newest first. The first one is drawn large. */
export const POSTS: readonly Post[] = [
  {
    id: 'fewer-notifications',
    title: 'We sent half as many notifications, and people answered more of them',
    excerpt: 'For three months we counted every message the product sends and asked what it was for. Here is what we turned off, and what happened next.',
    topic: 'Product',
    date: '2026-11-24',
    minutes: 8,
    author: MAYA,
    image: '/placeholder.svg',
  },
  {
    id: 'search-index',
    title: 'A search index that fits in memory',
    excerpt: 'How a smaller alphabet and one sorted array replaced a cluster of six machines.',
    topic: 'Engineering',
    date: '2026-11-12',
    minutes: 11,
    author: TOMAS,
  },
  {
    id: 'empty-states',
    title: 'An empty page is the first page',
    excerpt: 'What a new customer sees before there is any data, and why we now design that first.',
    topic: 'Design',
    date: '2026-10-29',
    minutes: 5,
    author: PRIYA,
  },
  {
    id: 'shared-views',
    title: 'Shared views are here',
    excerpt: 'Save a filter, give it a name and send the link. Everyone sees the same list.',
    topic: 'Product',
    date: '2026-10-14',
    minutes: 3,
    author: MAYA,
  },
  {
    id: 'four-day-release',
    title: 'From a monthly release to a daily one',
    excerpt: 'The checks we wrote, the meetings we dropped, and the week it went wrong.',
    topic: 'Engineering',
    date: '2026-09-30',
    minutes: 9,
    author: TOMAS,
  },
  {
    id: 'color-contrast',
    title: 'Picking colors that everyone can read',
    excerpt: 'A contrast of 4.5 to 1 is a number. This is how we keep it in eight themes.',
    topic: 'Design',
    date: '2026-09-16',
    minutes: 6,
    author: PRIYA,
  },
  {
    id: 'support-week',
    title: 'Why every engineer answers support',
    excerpt: 'One week in eight, the person who wrote the feature also reads the mail about it.',
    topic: 'Company',
    date: '2026-09-02',
    minutes: 4,
    author: TOMAS,
  },
];
