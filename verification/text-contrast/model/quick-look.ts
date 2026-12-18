import { ANYWHERE, PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'quick-look/quick-look.ts';

// The panel draws the surface of a card. In it the title draws the text it inherits, and the close
// button lies on its own fill, also over a picture.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'QuickLookContent', {
      children: [
        part(FILE, 'QuickLookContent', {
          member: 'scrollerClasses',
          children: [part(FILE, 'QuickLookTitle'), part(FILE, 'QuickLookDescription')],
        }),
        part(FILE, 'QuickLookContent', { member: 'closeClasses' }),
      ],
    }),
    on: [PAGE],
  },
  { ...part(FILE, 'QuickLookTrigger'), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'QuickLookBackdrop', member: 'classes', why: 'the dim layer behind an opaque panel' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'QuickLookDescription text at 80% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/80',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'fc388daf7f7a', commit: '487e5ef' };
