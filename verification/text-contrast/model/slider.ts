import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'slider/slider.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Slider', member: 'trackClasses', why: 'the track holds only the indicator' },
  { file: FILE, cls: 'Slider', member: 'indicatorClasses', why: 'the indicator is a fill and holds nothing' },
  { file: FILE, cls: 'Slider', member: 'thumbClasses', why: 'the thumb holds only its hidden range input' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the track names a background that is not a theme token',
    file: FILE,
    find: 'rounded-full bg-muted select-none',
    replace: 'rounded-full bg-surface select-none',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the indicator loses its color, so its noText entry excuses nothing',
    file: FILE,
    find: "'bg-primary select-none ",
    replace: "'select-none ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '3ccc6478268a', commit: 'c48ed74' };
