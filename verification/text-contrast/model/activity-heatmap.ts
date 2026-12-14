import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root, type TemplateNoText } from '../model';

const FILE = 'activity-heatmap/activity-heatmap.ts';

// The months, the weekdays and the legend are muted. The days hold no text, and their color is
// `--heatmap-color`, which the app can set. The text of the tooltip is that of tooltip.ts.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ActivityHeatmap', { member: 'labelClasses' }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [{ file: FILE, cls: 'ActivityHeatmap', member: 'swatchClasses', why: 'a day of the legend, a square that holds no text' }];
export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'ActivityHeatmap', raw: 'bg-(--heatmap-color)/8', why: 'a day, a square that holds no text' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the months, the weekdays and the legend at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the labels name a text color that is not a theme token',
    file: FILE,
    find: 'whitespace-nowrap text-muted-foreground',
    replace: 'whitespace-nowrap text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '35b7156dc519', commit: 'f9e24875' };
