import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'usage-meter/usage-meter.ts';

// The label inherits the text of the container and the value is muted, both beside the track and not on it.
export const roots: readonly Root[] = [
  { ...part(FILE, 'Meter', { children: [part(FILE, 'MeterLabel'), part(FILE, 'MeterValue')] }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MeterTrack', member: 'classes', why: 'the track holds only the indicator' },
  { file: FILE, cls: 'MeterIndicator', member: 'classes', why: 'the indicator is a fill and holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the MeterValue draws its text in the muted color at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the MeterLabel names a text color that is not a theme token',
    file: FILE,
    find: "'text-sm font-medium'",
    replace: "'text-sm font-medium text-brand'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '9870ce213563', commit: '104b929' };
