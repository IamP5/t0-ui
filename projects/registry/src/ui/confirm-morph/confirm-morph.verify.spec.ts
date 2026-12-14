// K3 and K4 for confirm-morph.
//
// K3 property: for every combination of the inputs below, at rest and while it asks: the root, the two
// cells, the group, the question and the three buttons have their names, state attributes and classes,
// and the cell that is out is `inert` and hidden from a screen reader. Harm: a screen reader that
// reads "Yes" beside a button nobody pressed, or a question that names nothing.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a single press or a double click that deletes, or
// focus lost to the page when the buttons come or go.
// K4 scope: one confirm morph between two other buttons, in jsdom. Not covered: the width as it is
// drawn, a key that repeats and right to left, which verification/motion/confirm-morph.test.ts
// measures; the timeout, a refused change and a dialog around it, which confirm-morph.spec.ts covers.
import { buttonGroupVariants } from '@/components/ui/button-group/button-group';
import { buttonVariants } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, clickOutside, explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from './confirm-morph';

const imports = [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  asks: [false, true],
  variant: [undefined, 'default', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
  size: [undefined, 'xs', 'sm', 'default', 'lg'],
  disabled: [false, true],
  userClass: [undefined, 'w-full'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ asks, variant, size, disabled, userClass }: Inputs) => {
  const look = attrs({ variant, size, disabled, class: userClass });
  return `
    <div t0ConfirmMorph ${attrs({ defaultConfirming: asks, class: userClass })}>
      <button t0ConfirmMorphTrigger ${look}>Delete</button>
      <div t0ConfirmMorphActions ${attrs({ class: userClass })}>
        <span t0ConfirmMorphQuestion ${attrs({ class: userClass })}>Sure?</span>
        <button t0ConfirmMorphConfirm ${look}>Yes</button>
        <button t0ConfirmMorphCancel ${look}>No</button>
      </div>
    </div>`;
};
const out = (is: boolean) => ({ inert: is ? '' : null, 'aria-hidden': is ? 'true' : null });
const CELL = 'grid w-full grid-cols-1 [--motion-blur-from:0px] [--motion-swap-scale:1]'.split(' ');
const parts = ({ asks, variant, size, disabled, userClass }: Inputs): PartContract[] => {
  const button = (part: string, name: string, shown: boolean, fallback: 'outline' | 'destructive'): PartContract => ({
    part: `ConfirmMorph${part}`,
    selector: `[t0ConfirmMorph${part}]`,
    slot: 'button',
    ...(shown ? { role: 'button', name } : {}),
    attributes: {
      type: 'button',
      'data-variant': variant ?? fallback,
      'data-size': size ?? 'default',
      'data-disabled': disabled ? '' : null,
      disabled: disabled ? '' : null,
    },
    classes: override(buttonVariants({ variant: variant ?? fallback, size }), userClass).split(' '),
  });
  return [
    {
      part: 'ConfirmMorph',
      selector: '[t0ConfirmMorph]',
      slot: 'confirm-morph',
      attributes: { 'data-confirming': asks ? '' : null },
      classes: override('inline-grid max-w-full shrink-0 grid-cols-1', userClass).split(' '),
    },
    {
      part: 'ConfirmMorph, the width',
      selector: '[t0ConfirmMorph] > .motion-morph',
      attributes: { 'data-instant': '' },
      classes: '-m-1 grid grid-cols-1 overflow-clip p-1 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]'.split(' '),
    },
    {
      part: 'ConfirmMorph, the two states',
      selector: '[t0ConfirmMorph] > .motion-morph > .motion-swap',
      classes: 'relative grid-cols-1 [&>[inert]]:absolute [&>[inert]]:inset-x-0'.split(' '),
    },
    { part: 'ConfirmMorph, the state at rest', selector: '.motion-swap > :first-child', attributes: out(asks), classes: CELL },
    { part: 'ConfirmMorph, the state that asks', selector: '.motion-swap > :last-child', attributes: out(!asks), classes: CELL },
    button('Trigger', 'Delete', !asks, 'outline'),
    {
      part: 'ConfirmMorphActions',
      selector: '[t0ConfirmMorphActions]',
      slot: 'confirm-morph-actions',
      ...(asks ? { role: 'group', name: 'Sure?' } : {}),
      attributes: { role: 'group' },
      classes: [...override(buttonGroupVariants(), userClass).split(' '), 'max-w-full', 'min-w-full'],
    },
    {
      part: 'ConfirmMorphQuestion',
      selector: '[t0ConfirmMorphQuestion]',
      slot: 'confirm-morph-question',
      classes: ['flex', 'items-center', 'bg-muted', 'min-w-0', 'grow', 'group-has-[>[data-size=xs]]/button-group:text-xs', ...(userClass ? [userClass] : [])],
    },
    { part: 'ConfirmMorphQuestion, its text', selector: '[t0ConfirmMorphQuestion] > span', classes: ['overflow-hidden', 'whitespace-nowrap', 'in-data-instant:text-ellipsis'] },
    button('Confirm', 'Yes', asks, 'destructive'),
    button('Cancel', 'No', asks, 'outline'),
  ];
};
const check = (list: readonly unknown[]) => checkVariants({ component: 'confirm-morph', axes, imports: list, template, parts });

describe('ConfirmMorph rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: every part holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(imports));
  });

  it('catches a broken state: one whose answers take focus at rest', async ({ task }) => {
    const Broken = forkPart(ConfirmMorph, withTemplate((text) => text.replace(`[attr.inert]="state().confirming ? null : ''"`, '')));
    catches(task, await check(swap(imports, ConfirmMorph, Broken)), /the state that asks \[.*inert is null, expected ""/);
  });

  it('catches a broken group: one that the question does not name', async ({ task }) => {
    const Broken = forkPart(ConfirmMorphActions, withHost('[attr.aria-labelledby]', undefined));
    catches(task, await check(swap(imports, ConfirmMorphActions, Broken)), /ConfirmMorphActions \[asks=true, .*accessible name is not Sure\?/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0ConfirmMorph (confirm)="last = 'confirm'" (confirmingChange)="last = $event ? 'asks' : 'rests'">
    <button t0ConfirmMorphTrigger>Delete</button>
    <div t0ConfirmMorphActions>
      <span t0ConfirmMorphQuestion>Sure?</span>
      <button t0ConfirmMorphConfirm>Yes</button>
      <button t0ConfirmMorphCancel>No</button>
    </div>
  </div>
  <button>After</button>
  <output>{{ last }}</output>`;

type Focus = 'page' | 'Before' | 'Delete' | 'Yes' | 'No' | 'After';
interface State {
  readonly asks: boolean;
  readonly last: 'nothing' | 'asks' | 'rests' | 'confirm';
  readonly focus: Focus;
}

const named = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
/** A press that comes later than a double click could. */
const late = (name: string): Step => {
  const step = click(name, named(name));
  return {
    ...step,
    run: async (user, body) => {
      await wait(500).run(user, body);
      await step.run(user, body);
    },
  };
};
const steps: readonly Step[] = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  late('Delete'),
  late('Yes'),
  late('No'),
  {
    name: 'double click Delete',
    enabled: (body) => !named('Delete')(body)?.closest('[inert]'),
    run: async (user, body) => {
      await late('Delete').run(user, body);
      await wait(100).run(user, body);
      await click('Yes', named('Yes')).run(user, body);
    },
  },
  clickOutside(),
];

// The reference model. At rest there is one tab stop between the two other buttons, and a press of it
// asks and puts focus on No. While it asks there are two. Yes confirms. Each answer and Escape go back
// to rest with focus on the trigger. Focus that moves to another control and a press on the page go
// back to rest too, and focus stays where it went.
const order = ({ asks }: State): Focus[] => ['Before', ...(asks ? (['Yes', 'No'] as const) : (['Delete'] as const)), 'After'];
const inside = (focus: Focus) => focus === 'Yes' || focus === 'No';
const tab = (state: State, by: 1 | -1): State => {
  const stops = order(state);
  const focus = state.focus === 'page' ? (by === 1 ? stops[0]! : stops.at(-1)!) : (stops[stops.indexOf(state.focus) + by] ?? 'page');
  return state.asks && !inside(focus) ? { asks: false, last: 'rests', focus } : { ...state, focus };
};
const ask = (focus: Focus = 'No'): State => ({ asks: true, last: 'asks', focus });
const settle = (last: 'confirm' | 'rests'): State => ({ asks: false, last, focus: 'Delete' });

const model: Model<State> = {
  initial: { asks: false, last: 'nothing', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return tab(state, 1);
    if (step === 'press Shift+Tab') return tab(state, -1);
    if (step === 'press Enter' || step === 'press Space') {
      if (state.focus === 'Delete') return ask();
      return inside(state.focus) ? settle(state.focus === 'Yes' ? 'confirm' : 'rests') : state;
    }
    if (step === 'press Escape') return state.asks ? settle('rests') : state;
    if (step === 'click Delete') return ask();
    if (step === 'double click Delete') return ask('Yes');
    if (step === 'click Yes') return settle('confirm');
    if (step === 'click No') return settle('rests');
    return state.asks ? { asks: false, last: 'rests', focus: 'page' } : { ...state, focus: 'page' };
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    return {
      asks: body.querySelector('[t0ConfirmMorph]')!.hasAttribute('data-confirming'),
      last: body.querySelector('output')!.textContent as State['last'],
      focus: (!active || active === body ? 'page' : active.textContent?.trim()) as Focus,
    };
  },
};
const search = (list: readonly unknown[]) =>
  explore<State>({
    component: 'confirm-morph',
    mount: () => mount(fixture, list, { last: 'nothing' }),
    start: [press('Tab')],
    steps,
    invariants: COMMON,
    model,
  });

describe('ConfirmMorph rules: K4', { timeout: scaled(120_000) }, () => {
  // jsdom lets focus into an `inert` element. The stylesheet hides the state that is out, so this does too.
  const style = document.createElement('style');
  style.textContent = '[inert] { visibility: hidden }';
  beforeAll(() => document.head.append(style));
  afterAll(() => style.remove());

  it('K4: every state a key and a press can reach agrees with the model', async ({ task }) => {
    const result = await search(imports);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  it('catches a broken state: one that hides no state from the keyboard', async ({ task }) => {
    const Broken = forkPart(ConfirmMorph, withTemplate((text) => text.replaceAll('[attr.inert]', '[attr.data-out]')));
    catches(task, await search(swap(imports, ConfirmMorph, Broken)), /reference model/);
  });
});
