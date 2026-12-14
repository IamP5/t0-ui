// K3 and K4 for hold-to-confirm.
//
// K3 property: for every combination of variant, size, disabled and user class on the button, and of
// variant and user class on the progress, at rest: the button that is held is a real button with its
// name, its state attributes and every class of a Button of that variant and size, the two buttons
// that replace it are `inert` and hidden in a named group, and the progress is hidden from a screen
// reader. Harm: a screen reader that reads "Confirm" beside a button nobody pressed, a disabled
// button that still takes a hold, or a fill that covers the label.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a press too short to mean it that deletes,
// a person who cannot hold a key and has no way to confirm, or focus lost to the page when the two
// buttons come or go.
// K4 scope: one button of the default duration between two others, in jsdom. Not covered: the width
// and the fill as they are drawn, a key that repeats, and right to left, which
// verification/motion/hold-to-confirm.test.ts measures; a button that is disabled while it asks, a
// dialog around it, and the floor of 400ms, which hold-to-confirm.spec.ts covers.
import { Button, buttonVariants } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { COMMON } from '../../../testing/invariants';
import { click, clickOutside, explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { HoldToConfirm, HoldToConfirmProgress } from './hold-to-confirm';

const imports = [HoldToConfirm, HoldToConfirmProgress, Button];
const flag = (on: boolean | undefined) => (on ? '' : null);

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  variant: [undefined, 'destructive', 'secondary', 'outline'],
  size: [undefined, 'xs', 'sm', 'default', 'lg'],
  disabled: [false, true],
  userClass: [undefined, 'w-full'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ variant, size, disabled, userClass }: Inputs) =>
  `<div t0HoldToConfirm ${attrs({ variant, size, disabled, class: userClass })}>Hold to delete</div>`;
const parts = ({ variant = 'destructive', size = 'default', disabled, userClass }: Inputs): PartContract[] => [
  {
    part: 'HoldToConfirm',
    selector: '[t0HoldToConfirm]',
    slot: 'hold-to-confirm',
    attributes: { 'data-variant': variant, 'data-size': size, 'data-armed': null },
    classes: override('inline-grid max-w-full shrink-0 grid-cols-1', userClass).split(' '),
  },
  {
    part: 'HoldToConfirm, the width',
    selector: '[t0HoldToConfirm] > .motion-morph',
    attributes: { 'data-instant': '' },
    classes:
      '-m-1 grid grid-cols-1 overflow-clip p-1 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]'.split(' '),
  },
  {
    part: 'HoldToConfirm, the two states',
    selector: '[t0HoldToConfirm] > .motion-morph > .motion-swap',
    classes: 'relative grid-cols-1 [&>[inert]]:absolute [&>[inert]]:inset-x-0'.split(' '),
  },
  {
    part: 'HoldToConfirm, the state at rest',
    selector: '.motion-swap > :first-child',
    attributes: { inert: null, 'aria-hidden': null },
    classes: ['flex', 'w-full'],
  },
  {
    part: 'HoldToConfirm, the button that is held',
    selector: '[t0Hold]',
    role: 'button',
    name: 'Hold to delete',
    attributes: {
      type: 'button',
      'data-variant': variant,
      'data-size': size,
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': flag(disabled),
      // `t0Hold` offers an agent nothing while it is disabled, so the button says it is left out.
      'data-agent-hidden': flag(disabled),
    },
    classes: cn(buttonVariants({ variant, size }), 'relative isolate shrink grow justify-center-safe overflow-hidden data-holding:text-foreground').split(' '),
    absent: ['shrink-0', 'justify-center'],
  },
  {
    part: 'HoldToConfirm, the state that asks',
    selector: '.motion-swap > fieldset',
    attributes: { 'aria-label': 'Are you sure?', inert: '', 'aria-hidden': 'true' },
    classes: ['flex', 'w-full', 'min-w-0', 'gap-2', 'data-stacked:flex-col'],
  },
  ...[
    ['Cancel', 'outline'] as const,
    ['Confirm', variant] as const,
  ].map(([text, look], at): PartContract => ({
    part: `HoldToConfirm, ${text}`,
    selector: `fieldset > button:nth-child(${at + 1})`,
    attributes: { 'data-variant': look, 'data-size': size },
    classes: override(buttonVariants({ variant: look, size }), 'min-w-0 shrink grow overflow-hidden').split(' '),
  })),
  ...['Cancel', 'Confirm'].map((text, at): PartContract => ({
    part: `HoldToConfirm, the text of ${text}`,
    selector: `fieldset > button:nth-child(${at + 1}) > span`,
    classes: ['min-w-0', 'truncate'],
  })),
];
const rule = { component: 'hold-to-confirm', axes, template, parts };

const progressAxes = {
  button: ['destructive', 'secondary', 'outline'],
  variant: [undefined, 'fill', 'ring'],
  userClass: [undefined, 'group-data-holding/button:bg-primary/25'],
} as const;
type ProgressInputs = Combination<typeof progressAxes>;
const FILL = 'absolute inset-y-0 start-0 end-[calc((1-var(--motion-progress,0))*100%)] -z-10 motion-effects';
const fillColor = (button: string) =>
  button === 'destructive' ? 'group-data-holding/button:bg-destructive/35' : 'group-data-holding/button:bg-foreground/15';
const progressTemplate = ({ button, variant, userClass }: ProgressInputs) =>
  `<div t0HoldToConfirm variant="${button}"><span t0HoldToConfirmProgress ${attrs({ variant, class: userClass })}></span> Hold to delete</div>`;
const progressParts = ({ button, variant = 'fill', userClass }: ProgressInputs): PartContract[] => [
  {
    part: 'HoldToConfirmProgress',
    selector: '[t0Hold] > [t0HoldToConfirmProgress]',
    slot: 'hold-to-confirm-progress',
    attributes: { 'data-variant': variant, 'aria-hidden': 'true' },
    classes: [
      ...(variant === 'ring'
        ? ['inline-grid', 'shrink-0']
        : [...FILL.split(' '), ...(userClass ? [] : [fillColor(button)])]),
      ...(userClass ? [userClass] : []),
    ],
    absent: variant === 'ring' ? [...FILL.split(' '), fillColor(button)] : ['inline-grid', ...(userClass ? [fillColor(button)] : [])],
  },
  { part: 'HoldToConfirm, the button that is held', selector: '[t0Hold]', role: 'button', name: 'Hold to delete' },
  ...(variant === 'ring'
    ? [
        { part: 'HoldToConfirmProgress, the track', selector: '[t0HoldToConfirmProgress] circle:first-child', classes: ['opacity-25'] },
        {
          part: 'HoldToConfirmProgress, the arc',
          selector: '[t0HoldToConfirmProgress] circle:last-child',
          attributes: { pathLength: '1', 'data-instant': '' },
          classes: ['motion-draw', '[--motion-draw-amount:var(--motion-progress,0)]'],
        },
      ]
    : []),
];
const progressRule = { component: 'hold-to-confirm', axes: progressAxes, template: progressTemplate, parts: progressParts };

describe('HoldToConfirm rules: K3', () => {
  it('K3: the button and the two that replace it hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('K3: the progress holds its contract in every button', async ({ task }) => {
    holds(task, await checkVariants({ ...progressRule, imports }));
  });

  it('catches a broken button: one whose two other buttons take focus at rest', async ({ task }) => {
    const Broken = forkPart(HoldToConfirm, withTemplate((text) => text.replace(`[attr.inert]="armed() ? null : ''"`, '')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, HoldToConfirm, Broken) }), /the state that asks \[.*inert is null, expected ""/);
  });

  it('catches a broken button: one that is held although it is disabled', async ({ task }) => {
    const Broken = forkPart(HoldToConfirm, withTemplate((text) => text.replace('[holdDisabled]="disabled()"', '')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, HoldToConfirm, Broken) }), /disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken progress: one that a screen reader reads', async ({ task }) => {
    const Broken = forkPart(HoldToConfirmProgress, withHost('aria-hidden', undefined));
    catches(
      task,
      await checkVariants({ ...progressRule, imports: swap(imports, HoldToConfirmProgress, Broken) }),
      /HoldToConfirmProgress \[.*aria-hidden is null, expected "true"/,
    );
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0HoldToConfirm (confirm)="last = 'confirm'" (cancel)="last = 'cancel'">Hold</div>
  <button>After</button>
  <output>{{ last }}</output>`;

type Focus = 'page' | 'Before' | 'Hold' | 'Cancel' | 'Confirm' | 'After';
interface State {
  readonly armed: boolean;
  readonly last: 'nothing' | 'confirm' | 'cancel';
  readonly focus: Focus;
}

const named = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
/** A press that comes later than a double click could. */
const answer = (name: string): Step => {
  const step = click(name, named(name));
  return {
    ...step,
    run: async (user, body) => {
      await wait(500).run(user, body);
      await step.run(user, body);
    },
  };
};
const atRest = (body: HTMLElement) => !named('Hold')(body)?.closest('[inert]');
const steps: readonly Step[] = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  click('Hold', named('Hold')),
  answer('Cancel'),
  answer('Confirm'),
  {
    name: 'double click Hold',
    enabled: atRest,
    run: async (user, body) => {
      await click('Hold', named('Hold')).run(user, body);
      await wait(100).run(user, body);
      await click('Confirm', named('Confirm')).run(user, body);
    },
  },
  {
    name: 'hold the pointer down on Hold',
    enabled: atRest,
    run: async (user, body) => {
      await user.pointer({ target: named('Hold')(body)!, keys: '[MouseLeft>]' });
      await wait(1000).run(user, body);
      await user.pointer({ keys: '[/MouseLeft]' });
    },
  },
  {
    name: 'hold Enter down on Hold',
    enabled: (body) => body.ownerDocument.activeElement === named('Hold')(body),
    run: async (user, body) => {
      await user.keyboard('{Enter>}');
      await wait(1000).run(user, body);
      await user.keyboard('{/Enter}');
    },
  },
  clickOutside(),
];

// The reference model. At rest there is one tab stop between the two other buttons. Any press of it
// that is not held to the end asks, and puts focus on Cancel. While it asks there are two tab stops.
// Each answer, and Escape, goes back to rest with focus on the one button. Focus that moves to
// another control and a press on the page go back to rest too, and focus stays where it went. A
// press held to the end confirms and asks nothing.
const order = ({ armed }: State): Focus[] => ['Before', ...(armed ? (['Cancel', 'Confirm'] as const) : (['Hold'] as const)), 'After'];
const inside = (focus: Focus) => focus === 'Cancel' || focus === 'Confirm';
const tab = (state: State, by: 1 | -1): State => {
  const stops = order(state);
  const focus = state.focus === 'page' ? (by === 1 ? stops[0]! : stops.at(-1)!) : (stops[stops.indexOf(state.focus) + by] ?? 'page');
  return state.armed && !inside(focus) ? { armed: false, last: 'cancel', focus } : { ...state, focus };
};
const ask = (state: State, focus: Focus = 'Cancel'): State => ({ ...state, armed: true, focus });
const settle = (last: 'confirm' | 'cancel'): State => ({ armed: false, last, focus: 'Hold' });

const model: Model<State> = {
  initial: { armed: false, last: 'nothing', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return tab(state, 1);
    if (step === 'press Shift+Tab') return tab(state, -1);
    if (step === 'press Enter' || step === 'press Space') {
      if (state.focus === 'Hold') return ask(state);
      return inside(state.focus) ? settle(state.focus === 'Confirm' ? 'confirm' : 'cancel') : state;
    }
    if (step === 'press Escape') return state.armed ? settle('cancel') : state;
    if (step === 'click Hold') return ask(state);
    if (step === 'double click Hold') return ask(state, 'Confirm');
    if (step === 'click Cancel') return settle('cancel');
    if (step === 'click outside') return state.armed ? { armed: false, last: 'cancel', focus: 'page' } : { ...state, focus: 'page' };
    return settle('confirm');
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    return {
      armed: body.querySelector('[t0HoldToConfirm]')!.hasAttribute('data-armed'),
      last: body.querySelector('output')!.textContent as State['last'],
      focus: (!active || active === body ? 'page' : active.textContent?.trim()) as Focus,
    };
  },
};

const search = (list: readonly unknown[]) =>
  explore<State>({
    component: 'hold-to-confirm',
    mount: () => mount(fixture, list, { last: 'nothing' }),
    start: [press('Tab')],
    steps,
    invariants: COMMON,
    model,
  });

describe('HoldToConfirm rules: K4', () => {
  // jsdom lets focus into an `inert` element. The stylesheet hides the state that is out, so this does too.
  const style = document.createElement('style');
  style.textContent = '[inert] { visibility: hidden }';
  beforeAll(() => document.head.append(style));
  afterAll(() => style.remove());

  it('K4: every state a key, a press and a hold can reach agrees with the model', async ({ task }) => {
    const result = await search(imports);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  const breaks: readonly (readonly [what: string, from: string, to: string, message: RegExp])[] = [
    ['one that a short press confirms', '(click)="ask()"', '(click)="accept()"', /reference model: .*"last":"confirm"/],
    ['one that a double click confirms', 'isSecondClick($event) || accept()', 'accept()', /reference model[^]*double click Hold/],
    ['one that goes on asking after focus has left it', '(focusout)="leave($event)"', '', /reference model[^]*press (Shift\+)?Tab/],
    ['one that does nothing when it is held', '(holdComplete)="accept()"', '', /reference model[^]*hold /],
  ];
  it.for(breaks)('catches a broken button: %s', async ([, from, to, message], { task }) => {
    const Broken = forkPart(HoldToConfirm, withTemplate((text) => text.replace(from, to)));
    catches(task, await search(swap(imports, HoldToConfirm, Broken)), message);
  });
});
