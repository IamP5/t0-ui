import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'toggle-group/toggle-group.ts';

// The group draws no surface and sets no text color, so its toggles sit on whatever the group sits on.
// With an indicator the pressed toggle drops its own background and sits on the indicator.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'ToggleGroup', {
      children: [
        part(FILE, 'ToggleGroupItem', {
          under: [{ when: 'data-highlight-target', cls: 'ToggleGroupIndicator', member: 'classes' }],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a ToggleGroupItem names a text color that is not a theme token',
    file: FILE,
    find: 'group-data-[spacing=0]/toggle-group:rounded-none',
    replace: 'text-brand group-data-[spacing=0]/toggle-group:rounded-none',
    expect: 'OUT OF STEP',
  },
  {
    name: 'a pressed ToggleGroupItem draws its label in a faded muted color on the muted fill',
    file: FILE,
    find: 'group-data-[spacing=0]/toggle-group:rounded-none',
    replace: 'aria-pressed:text-muted-foreground/60 group-data-[spacing=0]/toggle-group:rounded-none',
    expect: 'NEW',
  },
  {
    name: 'the ToggleGroupIndicator is drawn in the color of the label on it',
    file: FILE,
    find: '"bg-muted group',
    replace: '"bg-foreground group',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '8351ebe8b6af', commit: '37aed24' };
