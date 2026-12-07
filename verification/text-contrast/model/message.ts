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
    find: 'text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end',
    replace:
      'text-muted-foreground/50 group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end',
    expect: 'NEW',
  },
  {
    name: 'the MessageHeader names a text color that is not a theme token',
    file: FILE,
    find: "text-muted-foreground group-has-data-[variant=ghost]/message:px-0',",
    replace: "text-brand group-has-data-[variant=ghost]/message:px-0',",
    expect: 'OUT OF STEP',
  },
  {
    name: 'the MessageAvatar draws its initials in --muted-foreground at 60% opacity on its muted surface',
    file: FILE,
    find: 'rounded-full bg-muted ',
    replace: 'rounded-full bg-muted text-muted-foreground/60 ',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f6ccc45cc4b3', commit: 'c48ed74' };
