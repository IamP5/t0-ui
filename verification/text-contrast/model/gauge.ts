import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'gauge/gauge.ts';

// The middle of a gauge has no surface of its own, so its text is on that of the container. The track
// and the indicator set the stroke of a line and hold no text.
export const roots: readonly Root[] = [
  { ...part(FILE, 'Gauge', { children: [part(FILE, 'GaugeValue'), part(FILE, 'GaugeLabel')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the GaugeLabel draws its text in the muted color at 60% opacity',
    file: FILE,
    find: 'text-xs text-balance text-muted-foreground',
    replace: 'text-xs text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the GaugeValue names a text color that is not a theme token',
    file: FILE,
    find: 'font-semibold text-foreground',
    replace: 'font-semibold text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '7bba93be4dd3', commit: 'f9e24875' };
