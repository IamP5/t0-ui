import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root, type TemplateNoText } from '../model';

const FILE = 'timeline/timeline.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Timeline', {
      children: [
        part(FILE, 'TimelineItem', {
          children: [
            part(FILE, 'TimelineMarker'),
            part(FILE, 'TimelineTitle'),
            part(FILE, 'TimelineTime'),
            part(FILE, 'TimelineDescription'),
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'TimelineConnector', member: 'classes', why: 'a 1px line' },
];

export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'TimelineConnector', raw: 'bg-primary', why: 'the part of the 1px line that a complete event draws' },
];

// ui-sdk writes one of the three from the single `status` of an event, so two never hold together.
export const impossible: readonly (readonly string[])[] = [
  ['data-complete', 'data-current'],
  ['data-complete', 'data-upcoming'],
  ['data-current', 'data-upcoming'],
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the title of an upcoming event at 50% opacity',
    file: FILE,
    find: 'data-upcoming:text-muted-foreground',
    replace: 'data-upcoming:text-muted-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'the icon of a complete event takes the color of the page behind it',
    file: FILE,
    find: 'data-complete:text-primary-foreground',
    replace: 'data-complete:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the time names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground tabular-nums',
    replace: 'text-subtle tabular-nums',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'ef1b82dcd3fa', commit: '78aae6a' };
