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
    find: 'bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs',
    replace: 'bg-muted text-sm text-muted-foreground/60 group-data-[size=sm]/avatar:text-xs',
    expect: 'NEW',
  },
  {
    name: 'the AvatarGroupCount names a text color that is not a theme token',
    file: FILE,
    find: 'bg-muted text-sm text-muted-foreground ring-2',
    replace: 'bg-muted text-sm text-brand ring-2',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the AvatarBadge draws on the muted surface and keeps the primary foreground',
    file: FILE,
    find: 'rounded-full bg-primary text-primary-foreground bg-blend-color',
    replace: 'rounded-full bg-muted text-primary-foreground bg-blend-color',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2a30730911d7', commit: 'c48ed74' };
