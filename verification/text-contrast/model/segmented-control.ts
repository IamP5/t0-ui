import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'segmented-control/segmented-control.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'SegmentedControl', {
      children: [
        // The indicator sits behind the checked item, so the item is on the track in every other
        // state. `followHover` puts it behind the item under the pointer, whose text is then the
        // same text-foreground a checked item has.
        part(FILE, 'SegmentedControlItem', {
          under: [{ when: 'data-checked', cls: 'SegmentedControlIndicator', member: 'classes' }],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of an item on the track at 40% opacity',
    file: FILE,
    find: 'whitespace-nowrap text-foreground/60',
    replace: 'whitespace-nowrap text-foreground/40',
    expect: 'NEW',
  },
  {
    name: 'the text of the checked item takes the color of the indicator behind it',
    file: FILE,
    find: 'focus-visible:outline-ring data-checked:text-foreground',
    replace: 'focus-visible:outline-ring data-checked:text-background',
    expect: 'NEW',
  },
  {
    name: 'the indicator names a background that is not a theme token',
    file: FILE,
    find: "'bg-background",
    replace: "'bg-surface",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '72e2035c54b3', commit: '37aed24' };
