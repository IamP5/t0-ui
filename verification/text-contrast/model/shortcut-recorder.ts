import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'shortcut-recorder/shortcut-recorder.ts';

// ui-sdk sets the slot of the button from the name of its primitive.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'ShortcutRecorder', {
      slot: 'shortcut-recorder',
      children: [part(FILE, 'ShortcutRecorderKeys', { children: [part('kbd/kbd.ts', 'Kbd')] })],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of an empty ShortcutRecorder at 70% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/70',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '5e01f7ef0803', commit: 'e8ada096' };
