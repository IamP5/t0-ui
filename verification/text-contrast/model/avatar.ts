import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'avatar/avatar.ts';

// The fallback and the count each draw their own muted surface under their text. The badge draws
// the primary surface and holds an icon at most, which is measured as text all the same.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Avatar', { children: [part(FILE, 'AvatarFallback'), part(FILE, 'AvatarBadge')] }),
    on: ANYWHERE,
  },
  { ...part(FILE, 'AvatarGroupCount'), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the AvatarFallback draws its initials in the muted color at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground rounded-full',
    replace: 'text-muted-foreground/60 rounded-full',
    expect: 'NEW',
  },
  {
    name: 'the AvatarGroupCount names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground size-8',
    replace: 'text-brand size-8',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the AvatarBadge draws on the muted surface and keeps the primary foreground',
    file: FILE,
    find: 'bg-primary',
    replace: 'bg-muted',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2a30730911d7', commit: 'c48ed74' };
