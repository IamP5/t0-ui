import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'slider/slider.ts';

// The bubble has its own background, so what is behind it does not matter.
export const roots: readonly Root[] = [{ ...part(FILE, 'Slider', { member: 'tooltipClasses' }), on: [PAGE] }];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Slider', member: 'trackClasses', why: 'the track holds only the indicator' },
  { file: FILE, cls: 'Slider', member: 'indicatorClasses', why: 'the indicator is a fill and holds nothing' },
  { file: FILE, cls: 'Slider', member: 'thumbClasses', why: 'the thumb holds its hidden range input and the bubble, which has its own background' },
  { file: FILE, cls: 'SliderHistogram', member: 'barClasses', why: 'a bar holds nothing' },
  { file: FILE, cls: 'SliderHistogram', member: 'litBarClasses', why: 'a bar holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of the bubble at 50% opacity',
    file: FILE,
    find: 'text-background',
    replace: 'text-background/50',
    expect: 'NEW',
  },
  {
    name: 'the track names a background that is not a theme token',
    file: FILE,
    find: 'bg-muted rounded-full',
    replace: 'bg-surface rounded-full',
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

export const confirmed: Confirmed = { fingerprint: 'f5fb7a3c86f8', commit: '78aae6a' };
