import { ANYWHERE, PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'mention-input/mention-input.ts';

// With a TriggerMenuHighlight the highlighted row drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'TriggerMenuHighlight', member: 'classes' }];

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'TriggerMenuContent', {
      slot: 'trigger-menu-content',
      children: [
        part(FILE, 'TriggerMenuGroupLabel'),
        part(FILE, 'TriggerMenuItem', { under }),
        part(FILE, 'TriggerMenuEmpty'),
        part(FILE, 'TriggerMenuLoading'),
      ],
    }),
    on: [PAGE],
  },
  // ui-sdk puts the hint over the text of the field, so it is read on the surface of the field.
  { ...part('textarea/textarea.ts', 'Textarea', { children: [part(FILE, 'TriggerMenuHint')] }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [{ file: FILE, cls: 'TriggerMenuSeparator', member: 'classes', why: 'a 1px line' }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of a highlighted TriggerMenuItem takes the color of its accent background',
    file: FILE,
    find: 'data-highlighted:bg-accent data-highlighted:text-accent-foreground ',
    replace: 'data-highlighted:bg-accent data-highlighted:text-accent ',
    expect: 'NEW',
  },
  {
    name: 'the TriggerMenuHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-accent ",
    replace: "'bg-accent-foreground ",
    expect: 'NEW',
  },
  {
    name: 'the TriggerMenuHint at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground text-base',
    replace: 'text-muted-foreground/60 text-base',
    expect: 'NEW',
  },
  {
    name: 'the TriggerMenuGroupLabel names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground px-1.5',
    replace: 'text-brand px-1.5',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '064a142f69f3', commit: '7c45a467' };
