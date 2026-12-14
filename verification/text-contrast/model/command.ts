import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'command/command.ts';

// With a CommandHighlight the highlighted command drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'CommandHighlight', member: 'classes' }];
const item = part(FILE, 'CommandItem', { children: [part(FILE, 'CommandShortcut')], under });

// Command draws its own surface, `bg-popover`, wherever it sits, also inside CommandDialog, whose
// content has the same surface. The field sits on the tint of its input group, and a command sits
// in the list, in a group or straight in it.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Command', {
      children: [
        part(FILE, 'CommandInput', {
          member: 'groupClasses',
          children: [part(FILE, 'CommandInput', { member: 'classes' })],
        }),
        part(FILE, 'CommandEmpty'),
        part(FILE, 'CommandGroup', { children: [item] }),
        item,
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'CommandSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'CommandShortcut text at 50% opacity',
    file: FILE,
    find: 'text-muted-foreground group-data-selected/command-item:text-foreground',
    replace: 'text-muted-foreground/50 group-data-selected/command-item:text-foreground',
    expect: 'NEW',
  },
  {
    name: 'the heading of a CommandGroup at 60% opacity',
    file: FILE,
    find: '**:[[cmdk-group-heading]]:text-muted-foreground',
    replace: '**:[[cmdk-group-heading]]:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'CommandGroup names a text color that is not a theme token',
    file: FILE,
    find: 'text-foreground **:[[cmdk-group-heading]]:text-muted-foreground',
    replace: 'text-brand **:[[cmdk-group-heading]]:text-muted-foreground',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the CommandHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-muted ",
    replace: "'bg-foreground ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '4cb43a392f15', commit: '55511186' };
