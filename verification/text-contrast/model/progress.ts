import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'progress/progress.ts';

// Progress sets no color of its own. Its label inherits the container's text and its value is
// muted, both on the container's surface, beside the track and not on it.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Progress', { children: [part(FILE, 'ProgressLabel'), part(FILE, 'ProgressValue')] }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ProgressTrack', member: 'classes', why: 'the track holds only the indicator' },
  { file: FILE, cls: 'ProgressIndicator', member: 'classes', why: 'the indicator is a fill and holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the ProgressValue draws its text in the muted color at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the ProgressLabel names a text color that is not a theme token',
    file: FILE,
    find: "'text-sm font-medium'",
    replace: "'text-sm font-medium text-brand'",
    expect: 'OUT OF STEP',
  },
  {
    name: 'the indicator loses its color, so its noText entry excuses nothing',
    file: FILE,
    find: 'bg-primary h-full transition-all',
    replace: 'transition-all h-full',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '8335355fcba6', commit: 'c69aa1a' };
