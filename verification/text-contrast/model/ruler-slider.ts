import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'ruler-slider/ruler-slider.ts';

export const roots: readonly Root[] = [
  // The numbers of the ruler. The track under them has no color of its own, so they are on that of the container.
  { ...part(FILE, 'RulerSliderTrack', { member: 'labelClasses' }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'RulerSliderIndicator', member: 'classes', why: 'the mark is a line, and the range input in it says the value' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the numbers of the ruler are fainter than the muted text',
    file: FILE,
    find: 'whitespace-nowrap text-muted-foreground',
    replace: 'whitespace-nowrap text-muted-foreground/50',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '0119a05b9cc1', commit: '826afece' };
