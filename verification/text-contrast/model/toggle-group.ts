import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'toggle-group/toggle-group.ts';

// The group draws no surface and sets no text color, so its toggles sit on whatever the group sits on.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ToggleGroup', { children: [part(FILE, 'ToggleGroupItem')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a ToggleGroupItem names a text color that is not a theme token',
    file: FILE,
    find: "'shrink-0 group-data-[spacing=0]/toggle-group:rounded-none ",
    replace: "'shrink-0 text-brand group-data-[spacing=0]/toggle-group:rounded-none ",
    expect: 'OUT OF STEP',
  },
  {
    name: 'a pressed ToggleGroupItem draws its label in a faded muted color on the muted fill',
    file: FILE,
    find: "'shrink-0 group-data-[spacing=0]/toggle-group:rounded-none ",
    replace: "'shrink-0 aria-pressed:text-muted-foreground/60 group-data-[spacing=0]/toggle-group:rounded-none ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '6a656bc0b689', commit: '5692ab0' };
