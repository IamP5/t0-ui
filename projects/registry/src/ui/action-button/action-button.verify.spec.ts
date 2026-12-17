// K3 and K4 for action-button.
//
// K3 property: for every combination of variant, size, disabled, arrow, name and user class, at rest:
// the button is a real button with its name, its state attributes and every class of a Button of that
// variant and size, the label is on show, the arrow is there only when asked for, and the spinner and
// the check wait hidden, the spinner still. Harm: an action that runs while it is disabled, a variant
// that draws as another, or a spinner that turns behind the label.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a second press that runs the action twice, a result that
// never shows, or focus that leaves the button while it works.
// K4 scope: one button between two others, in jsdom, whose action takes one second and whose success
// stays (`resetAfter="0"`). Not covered: the reset after a time and a rejected promise, which
// action-button.spec.ts has, and the width and the arrow as they are drawn, which
// verification/motion/action-button.test.ts measures.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, wait, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ActionButton } from './action-button';

// ---- K3 ----------------------------------------------------------------------------------

const looks = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  userClass: [undefined, 'rounded-full'],
} as const;
const states = {
  disabled: [false, true],
  arrow: [false, true],
  label: [undefined, 'Save the draft'],
} as const;
const axes = { ...looks, ...states } as const;
type Inputs = Partial<Combination<typeof axes>>;
const template = ({ variant, size, userClass, disabled, arrow, label }: Inputs) =>
  `<button t0ActionButton ${attrs({ variant, size, class: userClass, disabled, arrow, 'aria-label': label })}>Save it</button>`;
const parts = ({ variant = 'default', size = 'default', userClass, disabled = false, arrow = false, label }: Inputs): PartContract[] => [
  {
    part: 'ActionButton',
    selector: '[t0ActionButton]',
    role: 'button',
    name: label ?? 'Save it',
    slot: 'button',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      'data-status': 'idle',
      'data-disabled': disabled ? '' : null,
      'aria-label': label ?? null,
      disabled: disabled ? '' : null,
      type: 'button',
    },
    classes: override(buttonVariants({ variant, size }), userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  },
  { part: 'ActionButton, the swap', selector: '[t0ActionButton] > [t0ActionSwap]', attributes: { 'data-value': 'idle' } },
  { part: 'ActionButton, the arrow', selector: '[data-value="idle"]:not([inert]) > svg.lucide-arrow-right', count: arrow ? 1 : 0 },
  {
    part: 'ActionButton, the spinner',
    selector: '[data-value="pending"][inert] > [data-slot="spinner"]',
    attributes: { 'aria-hidden': 'true', 'data-paused': '', 'data-icon': 'inline-end' },
  },
  { part: 'ActionButton, the check', selector: '[data-value="success"][inert] path.motion-draw', attributes: { 'data-closed': '', pathLength: '1' } },
];
const check = (part: unknown, axes: object) =>
  checkVariants({ component: 'action-button', axes: axes as typeof looks, imports: [part], template, parts });

describe('ActionButton rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: holds its contract for every combination of look', async ({ task }) => {
    holds(task, await check(ActionButton, looks));
  });

  it('K3: holds its contract for every combination of state', async ({ task }) => {
    holds(task, await check(ActionButton, { size: looks.size, ...states }));
  });

  it('catches a broken disabled input: one that does not forward it to the ui-sdk Button', async ({ task }) => {
    catches(task, await check(forkPart(ActionButton, withoutInput(ButtonPrimitive, 'disabled')), { size: looks.size, ...states }), /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken arrow: one that is never drawn', async ({ task }) => {
    const Broken = forkPart(ActionButton, withTemplate((text) => text.replace('@if (arrow())', '@if (false)')));
    catches(task, await check(Broken, { size: looks.size, ...states }), /the arrow \[.*arrow=true.*expected 1/);
  });

  it('catches a broken status: one that does not write data-status', async ({ task }) => {
    catches(task, await check(forkPart(ActionButton, withHost('[attr.data-status]', undefined)), looks), /data-status is null, expected "idle"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <button t0ActionButton resetAfter="0" (action)="$event.waitUntil(work())">Save it</button>
  <button>After</button>`;
const properties = { work: () => new Promise((resolve) => setTimeout(resolve, 1000)) };
const actionButton = (body: HTMLElement) => body.querySelector('[t0ActionButton]');

type Focus = 'page' | 'Before' | 'action' | 'After';
type Status = 'idle' | 'pending' | 'success';
interface State {
  readonly status: Status;
  /** The face that is read. */
  readonly label: 'Save it' | 'Saving' | 'Saved';
  readonly focus: Focus;
}
const LABELS: Readonly<Record<Status, State['label']>> = { idle: 'Save it', pending: 'Saving', success: 'Saved' };
const ORDER: readonly Focus[] = ['Before', 'action', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0]! : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};
const at = (status: Status, focus: Focus): State => ({ status, label: LABELS[status], focus });
/** A press while it works does nothing. Otherwise it starts the work. */
const run = (state: State): State => (state.status === 'pending' ? { ...state, focus: 'action' } : at('pending', 'action'));

const model: Model<State> = {
  initial: at('idle', 'page'),
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'action' ? run(state) : state;
    if (step === 'click the action button') return run(state);
    // Each step takes 50ms, and eight of them stay under the second the work takes.
    if (step === 'wait 1000ms' && state.status === 'pending') return at('success', state.focus);
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const button = actionButton(body)!;
    return {
      status: button.getAttribute('data-status') as Status,
      label: button.querySelector('[t0ActionSwapItem]:not([inert])')?.textContent?.trim() as State['label'],
      focus: !active || active === body ? 'page' : active === button ? 'action' : (active.textContent?.trim() as Focus),
    };
  },
};
const search = (part: unknown) =>
  explore<State>({
    component: 'action-button',
    mount: () => mount(fixture, [part], properties),
    steps: [press('Tab'), press('Shift+Tab'), press('Enter'), press('Space'), click('the action button', actionButton), wait(1000)],
    model,
    invariants: COMMON,
  });

describe('ActionButton rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every state a press and the time of the work can reach agrees with the model', async ({ task }) => {
    const result = await search(ActionButton);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  it('catches a broken success: one that goes back to the label when the work is done', async ({ task }) => {
    const Broken = forkPart(ActionButton, withTemplate((text) => text.replace('[value]="status()"', `[value]="status() === 'success' ? 'idle' : status()"`)));
    catches(task, await search(Broken), /reference model: the model expects \{"status":"success","label":"Saved"/);
  });

  it('catches a broken status: one that does not write data-status', async ({ task }) => {
    catches(task, await search(forkPart(ActionButton, withHost('[attr.data-status]', undefined))), /reference model: the model expects \{"status":"idle"/);
  });
});
