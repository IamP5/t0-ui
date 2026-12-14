// K3 for progress.
//
// Property: for every combination of value, min, max and user class, the Progress renders as a
// progressbar with its name, data-slot="progress", the range and the clamped value in ARIA, one
// status attribute, the classes shadcn's progress.tsx gives it and the user class on top. Its
// label, value, track and indicator carry the same status, their slots and their classes, and the
// indicator is as wide as the value.
// Harm: a bar that announces one value and draws another, a finished or stalled task a consumer
// cannot style, or a bar that assistive tech and agents cannot name.
//
// Not an axis: `format`, `locale` and `getValueLabel` take objects, functions and any locale, so
// they are not finite. progress.spec.ts tries each. `debug` only logs.
import { Progress as ProgressPrimitive } from '@ui-sdk/angular/progress';
import { attrs, forkPart, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from './progress';

// The classes of shadcn's progress.tsx: each part's own list, then its `.cn-*` rule in
// style-nova.css. The indicator has `motion-morph` in place of `transition-all`. `.cn-progress-root` has no rule there.
const SHADCN = {
  root: 'flex flex-wrap gap-3',
  track: 'relative flex w-full items-center overflow-x-hidden ' + 'bg-muted h-1 rounded-full',
  indicator: 'h-full motion-morph ' + 'bg-primary',
  label: 'text-sm font-medium',
  value: 'text-muted-foreground ms-auto text-sm tabular-nums',
} as const;

const flag = (on: boolean) => (on ? '' : null);

// With min 25 and max 50, the value 40 sits at 40%, 20%, 80% and 60% of the four ranges, and 0 and
// 100 fall outside two of them, so the clamp is in the product.
const axes = {
  value: [undefined, null, 0, 40, 100],
  min: [undefined, 25],
  max: [undefined, 50],
  userClass: [undefined, 'gap-1'],
} as const;
type Inputs = Combination<typeof axes>;

/** What the ui-sdk Progress page says each part shows for a value in a range. */
const reading = ({ value, min = 0, max = 100 }: { value?: number | null; min?: number; max?: number }) => {
  if (value == null) return { now: null, percent: null, status: { 'data-indeterminate': '', 'data-progressing': null, 'data-complete': null } };
  const now = Math.min(Math.max(value, min), max);
  const done = value >= max;
  return {
    now,
    percent: ((now - min) / (max - min)) * 100,
    status: { 'data-indeterminate': null, 'data-progressing': flag(!done), 'data-complete': flag(done) },
  };
};

const template = ({ value, min, max, userClass }: Inputs) =>
  `<div t0Progress ${attrs({ value, min, max, class: userClass })}>
     <span t0ProgressLabel>Upload</span>
     <span t0ProgressValue></span>
   </div>`;

const parts = (inputs: Inputs): PartContract[] => {
  const { now, percent, status } = reading(inputs);
  const { min = 0, max = 100, userClass } = inputs;
  return [
    {
      part: 'Progress',
      selector: '[data-slot="progress"]',
      role: 'progressbar',
      name: 'Upload',
      slot: 'progress',
      attributes: {
        ...status,
        'aria-valuemin': String(min),
        'aria-valuemax': String(max),
        'aria-valuenow': now === null ? null : String(now),
        'aria-valuetext': percent === null ? null : `${percent}%`,
        style: percent === null ? null : `--progress-value: ${percent}%;`,
      },
      classes: ['flex', 'flex-wrap', userClass ?? 'gap-3'],
      absent: userClass ? ['gap-3'] : [],
    },
    { part: 'ProgressLabel', selector: '[data-slot="progress"] > [data-slot="progress-label"]', slot: 'progress-label', attributes: status, classes: SHADCN.label.split(' ') },
    {
      part: 'ProgressValue',
      selector: '[data-slot="progress"] > [data-slot="progress-value"]',
      slot: 'progress-value',
      // The root already reads the value, so the visible copy is hidden from screen readers.
      attributes: { ...status, 'aria-hidden': 'true' },
      classes: SHADCN.value.split(' '),
    },
    { part: 'ProgressTrack', selector: '[data-slot="progress"] > [data-slot="progress-track"]', slot: 'progress-track', attributes: status, classes: SHADCN.track.split(' ') },
    {
      part: 'ProgressIndicator',
      selector: '[data-slot="progress-track"] > [data-slot="progress-indicator"]',
      slot: 'progress-indicator',
      attributes: { ...status, style: percent === null ? null : `inset-inline-start: 0px; width: ${percent}%;` },
      classes: SHADCN.indicator.split(' '),
    },
  ];
};

// The parts an app places itself take a class each. The Track and the Indicator do so only outside
// t0Progress, which draws its own, so this fixture puts them in the ui-sdk root.
const partAxes = {
  value: [undefined, 40, 100],
  label: [undefined, 'text-base'],
  valueText: [undefined, 'text-foreground'],
  track: [undefined, 'h-2'],
  indicator: [undefined, 'bg-destructive'],
} as const;
type PartInputs = Combination<typeof partAxes>;

const partTemplate = ({ value, label, valueText, track, indicator }: PartInputs) =>
  `<div uiProgress ${attrs({ value })}>
     <span t0ProgressLabel ${attrs({ class: label })}>Upload</span>
     <span t0ProgressValue ${attrs({ class: valueText })}></span>
     <div t0ProgressTrack ${attrs({ class: track })}><div t0ProgressIndicator ${attrs({ class: indicator })}></div></div>
   </div>`;

const withClass = (base: string, replaced: string, userClass: string | undefined) => ({
  classes: [...base.split(' ').filter((token) => token !== replaced), userClass ?? replaced],
  absent: userClass ? [replaced] : [],
});

const partParts = ({ value, label, valueText, track, indicator }: PartInputs): PartContract[] => {
  const { status } = reading({ value });
  return [
    { part: 'ProgressLabel', selector: '[data-slot="progress-label"]', slot: 'progress-label', attributes: status, ...withClass(SHADCN.label, 'text-sm', label) },
    { part: 'ProgressValue', selector: '[data-slot="progress-value"]', slot: 'progress-value', attributes: status, ...withClass(SHADCN.value, 'text-muted-foreground', valueText) },
    { part: 'ProgressTrack', selector: '[data-slot="progress-track"]', slot: 'progress-track', attributes: status, ...withClass(SHADCN.track, 'h-1', track) },
    { part: 'ProgressIndicator', selector: '[data-slot="progress-indicator"]', slot: 'progress-indicator', attributes: status, ...withClass(SHADCN.indicator, 'bg-primary', indicator) },
  ];
};

const all = [Progress, ProgressLabel, ProgressValue];
const loose = [ProgressPrimitive, ProgressLabel, ProgressValue, ProgressTrack, ProgressIndicator];

describe('Progress rules', () => {
  it('K3: holds its contract for every combination of value, range and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'progress', axes, imports: all, template, parts }));
  });

  it('K3: each part an app places takes a user class over its own, in every status', async ({ task }) => {
    holds(task, await checkVariants({ component: 'progress', axes: partAxes, imports: loose, template: partTemplate, parts: partParts }));
  });

  it('catches a broken value input: a Progress that does not forward `value` to the ui-sdk Progress', async ({ task }) => {
    const Broken = forkPart(Progress, withoutInput(ProgressPrimitive, 'value'));
    const result = await checkVariants({ component: 'progress', axes, imports: [Broken, ProgressLabel, ProgressValue], template, parts });
    catches(task, result, /Progress \[value=0, .*data-indeterminate is "", expected null/);
  });

  it('catches a broken range: a Progress that does not forward `max` to the ui-sdk Progress', async ({ task }) => {
    const Broken = forkPart(Progress, withoutInput(ProgressPrimitive, 'max'));
    const result = await checkVariants({ component: 'progress', axes, imports: [Broken, ProgressLabel, ProgressValue], template, parts });
    catches(task, result, /max=50, .*aria-valuemax is "100", expected "50"/);
  });

  it('catches a broken indicator: a Progress whose track holds no ProgressIndicator', async ({ task }) => {
    const Broken = forkPart(
      Progress,
      withTemplate((source) => source.replace('<div t0ProgressIndicator></div>', '')),
    );
    const result = await checkVariants({ component: 'progress', axes, imports: [Broken, ProgressLabel, ProgressValue], template, parts });
    catches(task, result, /ProgressIndicator \[/);
  });

  it('catches a broken class binding: a ProgressTrack that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ProgressTrack, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'progress',
      axes: partAxes,
      imports: [ProgressPrimitive, ProgressLabel, ProgressValue, Broken, ProgressIndicator],
      template: partTemplate,
      parts: partParts,
    });
    catches(task, result, /ProgressTrack \[.*lacks the class bg-muted/);
  });
});
