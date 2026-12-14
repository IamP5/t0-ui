// K3 for usage-meter.
//
// Property: for every combination of value, min, max, low, high, optimum and user class, the Meter
// renders as a meter with its name, the range and the clamped value in ARIA, the level of that
// value, its classes and the user class on top. Its label, value, track and indicator have their
// slots and their classes, and the indicator is as wide as the value and has the level too.
// Harm: a bar that announces one value and draws another, a full allowance drawn in the color of an
// empty one, or a meter that assistive tech and agents cannot name.
//
// There is no K4: no part takes a press or a key.
// Not an axis: `format`, `locale` and `getValueLabel`, which usage-meter.spec.ts tries. `debug` only logs.
import { Meter as MeterPrimitive } from '@ui-sdk/angular/meter';
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from './usage-meter';

const CLASSES = {
  track: 'bg-muted h-1 rounded-full relative flex w-full items-center overflow-x-hidden',
  indicator:
    'bg-primary motion-morph h-full data-[level=critical]:bg-destructive data-[level=warning]:bg-[oklch(from_var(--destructive)_calc(l_+_0.05)_calc(c*0.7)_60)]',
  label: 'text-sm font-medium',
  value: 'text-muted-foreground ms-auto text-sm tabular-nums',
} as const;

const axes = {
  value: [0, 40, 100],
  min: [undefined, 25],
  max: [undefined, 50],
  low: [undefined, 30],
  high: [undefined, 45],
  optimum: [undefined, 0, 100],
  userClass: [undefined, 'gap-1'],
} as const;
type Inputs = Combination<typeof axes>;

/** The level of `<meter>` in the HTML standard, written from its text: which part holds the optimum, and how far the value is from it. */
const levelOf = (value: number, min: number, max: number, { low: givenLow, high: givenHigh, optimum: best }: Inputs) => {
  const low = givenLow ?? min;
  const high = givenHigh ?? max;
  const part = (at: number) => (at < low ? 0 : at > high ? 2 : 1);
  const now = Math.min(Math.max(value, min), max);
  const good = part(best ?? (min + max) / 2);
  // The edge of a part belongs to the good one.
  const at = good === 0 && now === low ? 0 : good === 2 && now === high ? 2 : part(now);
  return (['good', 'warning', 'critical'] as const)[Math.abs(at - good)]!;
};

const template = ({ userClass, ...inputs }: Inputs) =>
  `<div t0Meter ${attrs({ ...inputs, class: userClass })}>
     <span t0MeterLabel>Storage</span>
     <span t0MeterValue></span>
   </div>`;
const parts = (inputs: Inputs): PartContract[] => {
  const { value, userClass } = inputs;
  const min: number = inputs.min ?? 0;
  const max: number = inputs.max ?? 100;
  const now = Math.min(Math.max(value, min), max);
  const percent = ((now - min) / (max - min)) * 100;
  const level = levelOf(value, min, max, inputs);
  return [
    {
      part: 'Meter',
      selector: '[data-slot="meter"]',
      role: 'meter',
      name: 'Storage',
      slot: 'meter',
      attributes: {
        'data-level': level,
        'aria-valuemin': String(min),
        'aria-valuemax': String(max),
        'aria-valuenow': String(now),
        'aria-valuetext': `${percent}%`,
      },
      classes: ['flex', 'flex-wrap', userClass ?? 'gap-3'],
      absent: userClass ? ['gap-3'] : [],
    },
    { part: 'MeterLabel', selector: '[data-slot="meter"] > [data-slot="meter-label"]', slot: 'meter-label', classes: CLASSES.label.split(' ') },
    {
      part: 'MeterValue',
      selector: '[data-slot="meter"] > [data-slot="meter-value"]',
      slot: 'meter-value',
      attributes: { 'aria-hidden': 'true' },
      classes: CLASSES.value.split(' '),
    },
    { part: 'MeterTrack', selector: '[data-slot="meter"] > [data-slot="meter-track"]', slot: 'meter-track', classes: CLASSES.track.split(' ') },
    {
      part: 'MeterIndicator',
      selector: '[data-slot="meter-track"] > [data-slot="meter-indicator"]',
      slot: 'meter-indicator',
      attributes: { 'data-level': level, style: `inset-inline-start: 0px; width: ${percent}%;` },
      classes: CLASSES.indicator.split(' '),
    },
  ];
};

// The Track and the Indicator take a class only outside t0Meter, which draws its own, so this
// fixture puts them in the ui-sdk root.
const partAxes = {
  label: [undefined, 'text-base'],
  valueText: [undefined, 'text-foreground'],
  track: [undefined, 'h-2'],
  indicator: [undefined, 'bg-chart-2'],
} as const;
type PartInputs = Combination<typeof partAxes>;
const partTemplate = ({ label, valueText, track, indicator }: PartInputs) =>
  `<div uiMeter [value]="40">
     <span t0MeterLabel ${attrs({ class: label })}>Storage</span>
     <span t0MeterValue ${attrs({ class: valueText })}></span>
     <div t0MeterTrack ${attrs({ class: track })}><div t0MeterIndicator ${attrs({ class: indicator })}></div></div>
   </div>`;
const withClass = (base: string, replaced: string, userClass: string | undefined) => ({
  classes: [...base.split(' ').filter((token) => token !== replaced), userClass ?? replaced],
  absent: userClass ? [replaced] : [],
});
const partParts = ({ label, valueText, track, indicator }: PartInputs): PartContract[] => [
  { part: 'MeterLabel', selector: '[data-slot="meter-label"]', slot: 'meter-label', ...withClass(CLASSES.label, 'text-sm', label) },
  { part: 'MeterValue', selector: '[data-slot="meter-value"]', slot: 'meter-value', ...withClass(CLASSES.value, 'text-muted-foreground', valueText) },
  { part: 'MeterTrack', selector: '[data-slot="meter-track"]', slot: 'meter-track', ...withClass(CLASSES.track, 'h-1', track) },
  {
    part: 'MeterIndicator',
    selector: '[data-slot="meter-indicator"]',
    slot: 'meter-indicator',
    attributes: { 'data-level': null },
    // A background of the app's own is for every level, so the colors of the levels go too.
    classes: override(CLASSES.indicator, indicator).split(' '),
    absent: indicator ? CLASSES.indicator.split(' ').filter((token) => token.includes('bg-')) : [],
  },
];

const all = [Meter, MeterLabel, MeterValue];
const loose = [MeterPrimitive, MeterLabel, MeterValue, MeterTrack, MeterIndicator];
const rule = { component: 'usage-meter', axes, template, parts };
const partRule = { component: 'usage-meter', axes: partAxes, template: partTemplate, parts: partParts };

describe('Meter rules', () => {
  it('K3: holds its contract for every combination of value, range, level bounds and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports: all }));
  });

  it('K3: each part takes a user class over its own, and has no level outside t0Meter', async ({ task }) => {
    holds(task, await checkVariants({ ...partRule, imports: loose }));
  });

  it('catches a broken range: a Meter that does not forward `max` to the ui-sdk Meter', async ({ task }) => {
    const Broken = forkPart(Meter, withoutInput(MeterPrimitive, 'max'));
    const result = await checkVariants({ ...rule, imports: swap(all, Meter, Broken) });
    catches(task, result, /max=50, .*aria-valuemax is "100", expected "50"/);
  });

  it('catches a broken level: a Meter that does not write its level', async ({ task }) => {
    const Broken = forkPart(Meter, withHost('[attr.data-level]', undefined));
    const result = await checkVariants({ ...rule, imports: swap(all, Meter, Broken) });
    catches(task, result, /Meter \[.*data-level is null, expected "warning"/);
  });

  it('catches a broken class binding: a MeterIndicator that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(MeterIndicator, withHost('[class]', undefined));
    const result = await checkVariants({ ...partRule, imports: swap(loose, MeterIndicator, Broken) });
    catches(task, result, /MeterIndicator \[.*lacks the class motion-morph/);
  });
});
