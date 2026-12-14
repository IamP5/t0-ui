import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'message/message.ts';

// The avatar's `bg-muted` is under the initials an app writes in it. A footer can hold a button,
// such as "Retry".
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Message', {
      children: [
        part(FILE, 'MessageAvatar'),
        part(FILE, 'MessageContent', {
          children: [part(FILE, 'MessageHeader'), part(FILE, 'MessageFooter', { children: [BUTTON] })],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the MessageFooter text at 50% opacity',
    file: FILE,
    find: 'text-muted-foreground px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
    replace:
      'text-muted-foreground/50 px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
    expect: 'NEW',
  },
  {
    name: 'the MessageHeader names a text color that is not a theme token',
    file: FILE,
    find: "'text-xs font-medium text-muted-foreground px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center'",
    replace: "'text-xs font-medium text-brand px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center'",
    expect: 'OUT OF STEP',
  },
  {
    name: 'the MessageAvatar draws its initials in --muted-foreground at 60% opacity on its muted surface',
    file: FILE,
    find: 'group-has-data-[slot=message-footer]/message:-translate-y-8',
    replace: 'text-muted-foreground/60 group-has-data-[slot=message-footer]/message:-translate-y-8',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '546c694c9f0e', commit: '55511186' };
