// K3 for gauge.
//
// Property: for every combination of value, level bounds, shape, size and user class, the Gauge
// renders as a meter with its name, its value in ARIA, its level, shape and size, its classes and
// the user class on top. Its track and indicator draw the line of the shape, and the indicator is as
// long as the value and has the level. Its value has the text size of the gauge.
// Harm: a dial that announces one value and draws another, a critical reading in the color of a good
// one, or text that does not fit its gauge.
//
// There is no K4: no part takes a press or a key. The sweep is in verification/motion/gauge.test.ts.
// Not an axis: `format`, `locale` and `getValueLabel`, which usage-meter.spec.ts and gauge.spec.ts
// try. `debug` only logs.
import { Meter as MeterPrimitive } from '@ui-sdk/angular/meter';
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Gauge, GaugeIndicator, GaugeLabel, GaugeTrack, GaugeValue } from './gauge';

const LINE = 'stroke-6 [stroke-linecap:round]';
const CLASSES = {
  root: 'group/gauge relative block max-w-full shrink-0',
  middle:
    'absolute inset-x-0 top-0 flex aspect-square flex-col items-center justify-center gap-1 px-[15%] text-center group-data-[shape=half]/gauge:top-auto group-data-[shape=half]/gauge:bottom-0 group-data-[shape=half]/gauge:aspect-auto',
  track: 'stroke-muted',
  indicator:
    'motion-effects stroke-primary data-[level=critical]:stroke-destructive data-[level=warning]:stroke-[oklch(from_var(--destructive)_calc(l_+_0.05)_calc(c*0.7)_60)]',
  indicatorLine: `${LINE} motion-draw [--motion-draw-amount:var(--gauge-amount)] not-print:group-data-[reveal=pending]/gauge:[--motion-draw-amount:0]`,
  value:
    'motion-effects font-heading font-semibold text-foreground tabular-nums not-print:group-data-[reveal=pending]/gauge:opacity-0',
  label: 'text-xs text-balance text-muted-foreground',
} as const;
const SIZES = { sm: ['w-24', 'text-lg/none'], default: ['w-40', 'text-2xl/none'], lg: ['w-56', 'text-4xl/none'] } as const;
const BOXES = { arc: '0 0 100 88', half: '0 0 100 56', ring: '0 0 100 100' } as const;

const axes = {
  value: [0, 40, 100],
  max: [undefined, 50],
  bounds: [false, true],
  shape: [undefined, 'arc', 'half', 'ring'],
  size: [undefined, 'sm', 'default', 'lg'],
  userClass: [undefined, 'w-72'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ value, max, bounds, shape, size, userClass }: Inputs) =>
  `<div t0Gauge ${attrs({ value, max, shape, size, class: userClass, ...(bounds ? { low: 20, high: 60, optimum: 0 } : {}) })}>
     <span t0GaugeValue></span>
     <span t0GaugeLabel>Load</span>
   </div>`;
const parts = ({ value, max: givenMax, bounds, shape = 'arc', size = 'default', userClass }: Inputs): PartContract[] => {
  const max: number = givenMax ?? 100;
  const now = Math.min(value, max);
  // `high` is above a `max` of 50, so nothing is critical there.
  const level = !bounds || now <= 20 ? 'good' : now <= 60 ? 'warning' : 'critical';
  const [width, text] = SIZES[size];
  return [
    {
      part: 'Gauge',
      selector: '[data-slot="meter"]',
      role: 'meter',
      name: 'Load',
      slot: 'meter',
      attributes: {
        'data-level': level,
        'data-shape': shape,
        'data-size': size,
        'data-reveal': null,
        'aria-valuemax': String(max),
        'aria-valuenow': String(now),
        'aria-valuetext': `${(now / max) * 100}%`,
      },
      classes: override(`${CLASSES.root} ${width}`, userClass).split(' '),
      absent: userClass ? [width] : [],
    },
    { part: 'Gauge dial', selector: '[data-slot="meter"] > svg', attributes: { viewBox: BOXES[shape], 'aria-hidden': 'true', fill: 'none' }, classes: ['block', 'w-full'] },
    { part: 'Gauge middle', selector: '[data-slot="meter"] > div', classes: CLASSES.middle.split(' ') },
    { part: 'GaugeTrack', selector: 'svg > [data-slot="gauge-track"]', slot: 'gauge-track', classes: [CLASSES.track] },
    { part: 'GaugeTrack line', selector: '[data-slot="gauge-track"] > path', classes: LINE.split(' ') },
    {
      part: 'GaugeIndicator',
      selector: 'svg > [data-slot="gauge-indicator"]',
      slot: 'gauge-indicator',
      attributes: { 'data-level': level },
      classes: CLASSES.indicator.split(' '),
    },
    {
      part: 'GaugeIndicator line',
      selector: '[data-slot="gauge-indicator"] > path',
      attributes: { pathLength: '1', style: `--gauge-amount: ${now / max};` },
      classes: CLASSES.indicatorLine.split(' '),
    },
    {
      part: 'GaugeValue',
      selector: '[data-slot="meter"] > div > [data-slot="meter-value"]',
      slot: 'meter-value',
      attributes: { 'aria-hidden': 'true' },
      classes: [...CLASSES.value.split(' '), text],
    },
    { part: 'GaugeLabel', selector: '[data-slot="meter"] > div > [data-slot="meter-label"]', slot: 'meter-label', classes: CLASSES.label.split(' ') },
  ];
};

const classAxes = { valueText: [undefined, 'text-xl'], label: [undefined, 'text-sm'] } as const;
type ClassInputs = Combination<typeof classAxes>;
const classTemplate = ({ valueText, label }: ClassInputs) =>
  `<div t0Gauge [value]="40"><span t0GaugeValue ${attrs({ class: valueText })}></span><span t0GaugeLabel ${attrs({ class: label })}>Load</span></div>`;
const classParts = ({ valueText, label }: ClassInputs): PartContract[] => [
  { part: 'GaugeValue', selector: '[data-slot="meter-value"]', classes: ['font-semibold', valueText ?? 'text-2xl/none'], absent: valueText ? ['text-2xl/none'] : [] },
  { part: 'GaugeLabel', selector: '[data-slot="meter-label"]', classes: ['text-muted-foreground', label ?? 'text-xs'], absent: label ? ['text-xs'] : [] },
];

const imports = [Gauge, GaugeLabel, GaugeValue];
const rule = { component: 'gauge', axes, template, parts };
/** The Gauge with another part in its own template. */
const gaugeWith = (Part: typeof GaugeTrack | typeof GaugeIndicator, Broken: unknown) =>
  forkPart(Gauge, (config) => ({ ...config, imports: swap([GaugeIndicator, GaugeTrack], Part, Broken) as never }));

describe('Gauge rules', () => {
  it('K3: holds its contract for every combination of value, bounds, shape, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('K3: the value and the label take a user class over their own', async ({ task }) => {
    holds(task, await checkVariants({ component: 'gauge', axes: classAxes, imports, template: classTemplate, parts: classParts }));
  });

  it('catches a broken range: a Gauge that does not forward `max` to the ui-sdk Meter', async ({ task }) => {
    const Broken = forkPart(Gauge, withoutInput(MeterPrimitive, 'max'));
    const result = await checkVariants({ ...rule, imports: swap(imports, Gauge, Broken) });
    catches(task, result, /max=50, .*aria-valuemax is "100", expected "50"/);
  });

  it('catches a broken line: a GaugeIndicator that does not follow the value', async ({ task }) => {
    const Broken = forkPart(
      GaugeIndicator,
      withTemplate((source) => source.replace('[style.--gauge-amount]="amount()"', '')),
    );
    const result = await checkVariants({ ...rule, imports: swap(imports, Gauge, gaugeWith(GaugeIndicator, Broken)) });
    catches(task, result, /GaugeIndicator line \[/);
  });

  it('catches a broken class binding: a GaugeTrack that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(GaugeTrack, withHost('[class]', undefined));
    const result = await checkVariants({ ...rule, imports: swap(imports, Gauge, gaugeWith(GaugeTrack, Broken)) });
    catches(task, result, /GaugeTrack \[.*lacks the class stroke-muted/);
  });
});
