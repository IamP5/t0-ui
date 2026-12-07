import {
  ANYWHERE,
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Root,
} from '../model';

const FILE = 'chart/chart.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'ChartContainer', {
      children: [
        // The element around the drawing. Unovis' axis ticks, axis labels, plot line labels and the
        // label under a donut's or a radial bar's number take `currentColor` from this class.
        part(FILE, 'ChartContainer', { member: 'plotClasses' }),
        part(FILE, 'ChartLegendContent'),
      ],
    }),
    on: ANYWHERE,
  },
  {
    // Unovis sets the tooltip's text to --foreground, and the content draws its own bg-background,
    // so the tooltip reads as it would on the page wherever the chart is.
    ...part(FILE, 'ChartTooltipContent', {
      children: [
        part(FILE, 'ChartTooltipContent', {
          member: 'rowClasses',
          children: [
            part(FILE, 'ChartTooltipContent', { member: 'nameClasses' }),
            part(FILE, 'ChartTooltipContent', { member: 'valueClasses' }),
          ],
        }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'ChartTooltipContent',
    member: 'indicatorClasses',
    why: 'the swatch of a series, a dot or a line with no text in it',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the series name in the tooltip at 50% opacity',
    file: FILE,
    find: "nameClasses = 'text-muted-foreground';",
    replace: "nameClasses = 'text-muted-foreground/50';",
    expect: 'NEW',
  },
  {
    name: 'the axis text of the plot at 40% opacity',
    file: FILE,
    find: "'flex min-h-0 flex-1 text-muted-foreground ",
    replace: "'flex min-h-0 flex-1 text-muted-foreground/40 ",
    expect: 'NEW',
  },
  {
    name: 'the tooltip surface in the color of its muted text',
    file: FILE,
    find: 'border-border/50 bg-background px-2.5',
    replace: 'border-border/50 bg-muted-foreground px-2.5',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2c6a14553a8e', commit: '28abef0' };
