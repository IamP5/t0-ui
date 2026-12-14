// K3 and K4 for stepper.
//
// K3 property: for every combination of step, orientation, linear, complete, invalid and disabled,
// each part of the second of three steps renders with its role, name, data-slot, state attributes
// and the classes of the nova style. Harm: a step that looks done and reads as open, a step out of
// reach that does not say so, or a content that shows beside another one.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a list of steps with no tab stop or two, a step that
// a linear flow should keep shut, or focus that falls to the page when a content goes out.
// K4 scope: a linear flow of three steps with a button inside the first content, and Back and Next
// after it, in jsdom. Not covered: complete, invalid and disabled steps and the methods (see
// stepper.spec.ts), and the transitions (see verification/motion/stepper.test.ts).
import { Button } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { ariaSnapshot, click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from './stepper';

const imports = [
  Button,
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VALUES = ['one', 'two', 'three'];
const flag = (on: boolean) => (on ? '' : null);

const stateAxes = {
  defaultValue: [undefined, 'two', 'three', 'done'],
  orientation: [undefined, 'vertical'],
  linear: [false, true],
  complete: [undefined, true, false],
  invalid: [false, true],
  disabled: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;

const step = (value: string, attributes: string) => `
  <li t0StepperItem id="item-${value}" value="${value}" ${attributes}>
    <button t0StepperTrigger>
      <span t0StepperIndicator></span><span t0StepperTitle>Step {{ '${value}' }}</span><span t0StepperDescription>, about it. </span>
    </button>
    <span t0StepperSeparator></span>
  </li>`;
const template = (root: string, second: string) => `
  <div t0Stepper aria-label="Flow" ${root}>
    <ol t0StepperList>${VALUES.map((value) => step(value, value === 'two' ? second : '')).join('')}</ol>
    <div t0StepperContents>
      ${[...VALUES, 'done'].map((value) => `<div t0StepperContent id="content-${value}" value="${value}">Content ${value}</div>`).join('')}
    </div>
  </div>`;

const INDICATOR =
  'rounded-full border-input dark:bg-input/30 text-xs group-focus-visible/stepper-trigger:border-ring group-focus-visible/stepper-trigger:ring-3 group-focus-visible/stepper-trigger:ring-ring/50 motion-effects size-(--stepper-marker) border data-complete:bg-primary data-complete:text-primary-foreground data-current:border-primary data-invalid:text-destructive';

const stateParts = ({ defaultValue, orientation = undefined, linear, complete, invalid, disabled }: StateInputs): PartContract[] => {
  const value = defaultValue ?? 'one';
  const way = orientation ?? 'horizontal';
  const current = value === 'two';
  // A step is behind the flow unless the app says otherwise, and an invalid one never is.
  const done = !invalid && (complete ?? (value === 'three' || value === 'done'));
  const reachable = !disabled && (!linear || value !== 'one');
  const state = {
    'data-orientation': way,
    'data-current': flag(current),
    'data-complete': flag(done),
    'data-invalid': flag(invalid),
    'data-disabled': flag(disabled),
    'data-upcoming': flag(!current && !done && !invalid),
  };
  const inItem = (part: string, slot: string, classes: string, attributes: PartContract['attributes'] = {}): PartContract => ({
    part,
    selector: `#item-two [t0${part}]`,
    slot,
    attributes: { ...state, ...attributes },
    classes: classes.split(' '),
  });
  return [
    {
      part: 'Stepper',
      selector: '[t0Stepper]',
      role: 'group',
      name: 'Flow',
      slot: 'stepper',
      attributes: { 'data-orientation': way, 'data-ended': flag(value === 'done') },
      classes: ['[--stepper-marker:--spacing(7)]', 'flex', 'w-full', ...(orientation ? [] : ['flex-col'])],
      absent: orientation ? ['flex-col'] : [],
    },
    { part: 'StepperList', selector: '[t0StepperList]', role: 'list', slot: 'stepper-list', attributes: { 'data-orientation': way }, classes: orientation ? ['flex', 'flex-col', 'shrink-0'] : ['flex', 'w-full'] },
    { part: 'StepperItem', selector: '#item-two', role: 'listitem', slot: 'stepper-item', attributes: state, classes: orientation ? ['relative'] : ['relative', 'flex-1'] },
    {
      ...inItem('StepperTrigger', 'stepper-trigger', 'group/stepper-trigger grid outline-none', {
        type: 'button',
        disabled: null,
        'aria-current': current ? 'step' : null,
        'aria-disabled': reachable ? null : 'true',
        tabindex: current ? '0' : '-1',
      }),
      role: 'button',
      name: new RegExp(`^Step two, about it\\. ?${done ? 'Completed' : invalid ? 'Needs attention' : ''}$`),
    },
    inItem('StepperIndicator', 'stepper-indicator', orientation ? `${INDICATOR} row-span-2` : INDICATOR, { 'aria-hidden': 'true' }),
    { part: 'StepperIndicator number', selector: '#item-two .motion-swap > :nth-child(1)', attributes: { 'data-swap': done || invalid ? 'out' : null } },
    { part: 'StepperIndicator mark', selector: '#item-two .motion-swap > :nth-child(2)', attributes: { 'data-swap': invalid ? null : 'out' } },
    { part: 'StepperIndicator check', selector: '#item-two .motion-swap > :nth-child(3)', attributes: { 'data-swap': done ? null : 'out' } },
    inItem('StepperTitle', 'stepper-title', 'text-sm font-medium hyphens-auto data-upcoming:text-muted-foreground'),
    inItem('StepperDescription', 'stepper-description', `text-sm text-muted-foreground data-invalid:text-destructive${orientation ? '' : ' @max-md/stepper-list:not-data-invalid:sr-only'}`),
    inItem('StepperSeparator', 'stepper-separator', `absolute bg-border ${orientation ? 'w-px' : 'h-px'}`, { 'aria-hidden': 'true' }),
    { part: 'StepperContents', selector: '[t0StepperContents]', slot: 'stepper-contents', classes: ['motion-morph', 'flow-root', '-my-1'] },
    {
      part: 'StepperContent',
      selector: '#content-two',
      ...(current ? { role: 'group', name: 'Step two' } : {}),
      slot: 'stepper-content',
      attributes: { hidden: flag(!current), tabindex: '-1', 'data-current': flag(current), 'data-activation-direction': null },
      classes: ['text-sm', 'flex-1', 'outline-none', 'motion-presence', 'motion-fade', 'motion-slide'],
    },
    { part: 'StepperContent shown', selector: '[t0StepperContent]:not([hidden])', attributes: { id: `content-${value}` } },
  ];
};

const lookAxes = { rootClass: [undefined, 'w-60 gap-2'], indicatorClass: [undefined, 'rounded-sm size-4'], contentClass: [undefined, 'text-lg'] } as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ rootClass, indicatorClass, contentClass }: LookInputs) =>
  template(attrs({ class: rootClass }), '')
    .replace(/t0StepperIndicator/g, `t0StepperIndicator ${attrs({ class: indicatorClass })}`)
    .replace(/t0StepperContent /g, `t0StepperContent ${attrs({ class: contentClass })} `);
const lookParts = ({ rootClass, indicatorClass, contentClass }: LookInputs): PartContract[] => [
  { part: 'Stepper', selector: '[t0Stepper]', classes: override('w-full gap-6', rootClass).split(' '), absent: rootClass ? ['w-full', 'gap-6'] : [] },
  {
    part: 'StepperIndicator',
    selector: '#item-two [t0StepperIndicator]',
    classes: override('rounded-full size-(--stepper-marker)', indicatorClass).split(' '),
    absent: indicatorClass ? ['rounded-full', 'size-(--stepper-marker)'] : [],
  },
  { part: 'StepperContent', selector: '#content-two', classes: override('text-sm', contentClass).split(' '), absent: contentClass ? ['text-sm'] : [] },
];

const stateRule = {
  component: 'stepper',
  axes: stateAxes,
  template: ({ defaultValue, orientation, linear, ...second }: StateInputs) => template(attrs({ defaultValue, orientation, linear }), attrs(second)),
  parts: stateParts,
};

describe('Stepper rules: K3', { timeout: scaled(60_000) }, () => {
  it('K3: every part holds its contract for every combination of step, orientation, linear, complete, invalid and disabled', async ({ task }) => {
    holds(task, await checkVariants({ ...stateRule, imports }));
  });

  it('K3: a user class wins on the root, the indicator and the content', async ({ task }) => {
    holds(task, await checkVariants({ component: 'stepper', axes: lookAxes, template: lookTemplate, parts: lookParts, imports }));
  });

  it('catches a broken swap: a StepperIndicator whose check always shows', async ({ task }) => {
    const Broken = forkPart(StepperIndicator, withTemplate((source) => source.replace(`[attr.data-swap]="state().complete ? null : 'out'"`, '')));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, StepperIndicator, Broken) });
    catches(task, result, /StepperIndicator check \[.*data-swap is null, expected "out"/);
  });

  it('catches a broken class binding: a StepperTitle that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(StepperTitle, withHost('[class]', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, StepperTitle, Broken) });
    catches(task, result, /StepperTitle \[.*lacks the class data-upcoming:text-muted-foreground/);
  });

  it('catches a broken name: a StepperTrigger that does not say that a step is complete', async ({ task }) => {
    const Broken = forkPart(StepperTrigger, withTemplate((source) => source.replace('{{ item.root.completeLabel() }}', '')));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, StepperTrigger, Broken) });
    catches(task, result, /StepperTrigger \[.*Completed/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0Stepper #s="t0Stepper" linear aria-label="Flow">
    <ol t0StepperList>${VALUES.map((value) => step(value, '')).join('')}</ol>
    <div t0StepperContents>
      <div t0StepperContent value="one"><button t0Button (click)="s.next()">Go</button></div>
      <div t0StepperContent value="two">Two</div>
      <div t0StepperContent value="three">Three</div>
    </div>
    <button t0Button (click)="s.previous()">Back</button>
    <button t0Button (click)="s.next()">Next</button>
  </div>`;

type Focus = 'page' | 'Before' | 'Go' | 'Back' | 'Next' | 'content' | 0 | 1 | 2;
interface State {
  readonly step: number;
  readonly focus: Focus;
}

const triggers = (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[t0StepperTrigger]')];
const named = (text: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((button) => button.textContent!.trim() === text);

const steps: readonly Step[] = [
  press('Tab'),
  press('Shift+Tab'),
  press('ArrowRight'),
  press('ArrowLeft'),
  press('Home'),
  press('End'),
  press('Enter'),
  ...VALUES.map((value, at) => click(`step ${at}`, (body) => triggers(body)[at])),
  click('Go', named('Go')),
  click('Back', named('Back')),
  click('Next', named('Next')),
];

// The reference model. The list is one tab stop, the step in focus or else the step on show. Arrow
// keys move focus and stop at the ends. A press goes to a step at or before the one on show.
const stops = ({ step: at, focus }: State): Focus[] => ['Before', typeof focus === 'number' ? focus : (at as Focus), ...(at === 0 ? (['Go'] as const) : []), 'Back', 'Next'];
const pressed = (state: State, focus: Focus): State => {
  const after = { ...state, focus };
  if (typeof focus === 'number') return { ...after, step: Math.min(focus, state.step) === focus ? focus : state.step };
  if (focus === 'Go') return { step: 1, focus: 'content' };
  if (focus === 'Back') return { ...after, step: Math.max(0, state.step - 1) };
  if (focus === 'Next') return { ...after, step: Math.min(2, state.step + 1) };
  return after;
};
const model: Model<State> = {
  initial: { step: 0, focus: 'Before' },
  next(state, name) {
    const { focus } = state;
    if (name === 'press Tab' || name === 'press Shift+Tab') {
      const order = stops(state);
      const by = name === 'press Tab' ? 1 : -1;
      if (focus === 'page') return { ...state, focus: by === 1 ? order[0]! : order.at(-1)! };
      // A content takes focus and is no tab stop. It is between the list and Back.
      if (focus === 'content') return { ...state, focus: by === 1 ? 'Back' : order[1]! };
      return { ...state, focus: order[order.indexOf(focus) + by] ?? 'page' };
    }
    if (name === 'press Enter') return pressed(state, focus);
    if (name.startsWith('press ')) {
      if (typeof focus !== 'number') return state;
      const to = { ArrowRight: focus + 1, ArrowLeft: focus - 1, Home: 0, End: 2 }[name.slice(6)]!;
      return { ...state, focus: Math.max(0, Math.min(2, to)) as Focus };
    }
    const target = name.replace('click ', '');
    return pressed(state, target.startsWith('step ') ? (Number(target.slice(5)) as Focus) : (target as Focus));
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement!;
    const at = triggers(body).indexOf(active as HTMLElement);
    const focus = at >= 0 ? at : active === body ? 'page' : active.matches('[t0StepperContent]') ? 'content' : active.textContent!.trim();
    return { step: triggers(body).findIndex((trigger) => trigger.getAttribute('aria-current') === 'step'), focus: focus as Focus };
  },
};

const oneStepShows: Invariant = {
  name: 'one content shows, the one of the current step, and the list has one tab stop',
  check: ({ body }) => {
    const shown = [...body.querySelectorAll('[t0StepperContent]')].flatMap((content, at) => (isHidden(content) ? [] : [at]));
    const current = triggers(body).flatMap((trigger, at) => (trigger.hasAttribute('aria-current') ? [at] : []));
    const tabbable = triggers(body).filter((trigger) => trigger.tabIndex === 0).length;
    if (shown.join() !== current.join() || shown.length !== 1) return `the current step is ${current.join()} and the content that shows is ${shown.join() || 'none'}`;
    return tabbable === 1 ? undefined : `${tabbable} steps are in the tab order`;
  },
};

// What a live region said last changes nothing that a step does, and it makes more states of each one.
const withoutSpeech = (body: HTMLElement) => ariaSnapshot(body).split('\n').filter((line) => !/^(status|alert)\b/.test(line)).join('\n');
const exploration = (parts: readonly unknown[]) => ({
  component: 'stepper',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps,
  observe: withoutSpeech,
  model,
  invariants: [...COMMON, oneStepShows],
});

describe('Stepper rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken keyboard: a StepperTrigger that takes the arrow keys away', async ({ task }) => {
    const Broken = forkPart(StepperTrigger, withHost('(keydown.arrowright)', '$event.preventDefault()'));
    catches(task, await explore(exploration(swap(imports, StepperTrigger, Broken))), /press ArrowRight/);
  });
});
