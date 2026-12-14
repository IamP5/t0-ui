// K3 and K4 for signature-pad.
//
// K3 property: for every combination of value, disabled, read-only and user class, each part renders
// with its role, name, data-slot, the state attributes of that combination and every class of the
// nova style. Harm: a canvas that a screen reader cannot name, or a locked pad that looks open.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a Clear button that loses the focus when it empties
// the pad, or one that clears nothing from the keyboard.
// K4 scope: one pad between two buttons, in jsdom. Not covered: what the canvas draws and how a pen
// moves (see signature-pad.spec.ts and verification/motion/signature-pad.test.ts).
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear } from './signature-pad';

const imports = [SignaturePad, SignaturePadCanvas, SignaturePadClear];
// jsdom has no canvas and prints an error for each one asked for.
beforeEach(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterEach(() => vi.restoreAllMocks());

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'flex w-full min-w-0 flex-col gap-2 text-foreground [:where(&>button)]:self-end';
const CANVAS =
  'border-input dark:bg-input/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-lg border bg-transparent aria-invalid:ring-3 [--signature-pad-line:color-mix(in_oklab,var(--foreground)_20%,transparent)] block aspect-[5/2] w-full cursor-crosshair touch-none select-none [background-image:linear-gradient(var(--signature-pad-line),var(--signature-pad-line))] [background-position:50%_75%] [background-size:calc(100%-(--spacing(12)))_1px] bg-no-repeat data-disabled:pointer-events-none data-disabled:opacity-50 data-readonly:cursor-default data-readonly:touch-auto';
const flag = (on: boolean) => (on ? '' : null);

const axes = {
  defaultValue: [undefined, { width: 200, height: 80, strokes: [[{ x: 20, y: 30, width: 3 }]] }],
  disabled: [false, true],
  readOnly: [false, true],
  rootClass: [undefined, 'w-80 gap-4'],
  canvasClass: [undefined, 'aspect-square text-primary'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ defaultValue, disabled, readOnly, rootClass, canvasClass }: Inputs) =>
  `<div t0SignaturePad ${attrs({ disabled, readOnly, class: rootClass })} ${defaultValue ? `[defaultValue]='${JSON.stringify(defaultValue)}'` : ''}>
     <canvas t0SignaturePadCanvas ${attrs({ class: canvasClass })}></canvas><button t0SignaturePadClear>Clear</button>
   </div>`;
const parts = ({ defaultValue, disabled, readOnly, rootClass, canvasClass }: Inputs): PartContract[] => {
  const state = { 'data-filled': flag(!!defaultValue), 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly) };
  const locked = disabled || readOnly;
  return [
    { part: 'SignaturePad', selector: '[t0SignaturePad]', slot: 'signature-pad', attributes: state, classes: override(ROOT, rootClass).split(' '), absent: rootClass ? ['w-full', 'gap-2'] : [] },
    {
      part: 'SignaturePadCanvas',
      selector: 'canvas',
      role: 'img',
      name: 'Signature',
      slot: 'signature-pad-canvas',
      attributes: state,
      classes: override(CANVAS, canvasClass).split(' '),
      absent: canvasClass ? ['aspect-[5/2]'] : [],
    },
    {
      part: 'SignaturePadClear',
      selector: 'button',
      role: 'button',
      name: 'Clear',
      slot: 'button',
      // It can be focused while the pad is empty, and not while the pad is locked.
      attributes: { type: 'button', disabled: flag(locked), 'aria-disabled': !locked && !defaultValue ? 'true' : null },
      classes: ['hover:bg-muted'],
    },
  ];
};
const rule = { component: 'signature-pad', axes, template, parts };

describe('SignaturePad rules: K3', () => {
  it('K3: every part holds its contract for every combination of value, disabled, read-only and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken name: a SignaturePadCanvas that says nothing about what it is', async ({ task }) => {
    const Broken = forkPart(SignaturePadCanvas, withHost('aria-label', 'canvas'));
    const result = await checkVariants({ ...rule, imports: swap(imports, SignaturePadCanvas, Broken) });
    catches(task, result, /SignaturePadCanvas \[.*Signature/);
  });

  it('catches a broken class binding: a SignaturePad that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(SignaturePad, withHost('[class]', undefined));
    const result = await checkVariants({ ...rule, imports: swap(imports, SignaturePad, Broken) });
    catches(task, result, /SignaturePad \[.*lacks the class/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0SignaturePad><canvas t0SignaturePadCanvas></canvas><button t0SignaturePadClear>Clear</button></div>
  <button>After</button>`;

type Focus = 'page' | 'Before' | 'Clear' | 'After';
interface State {
  readonly filled: boolean;
  readonly focus: Focus;
}

const button = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find(({ textContent }) => textContent === name) ?? null;
const draw: Step = {
  name: 'draw',
  run: async (user, body) => {
    const target = body.querySelector('canvas')!;
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { x: 10, y: 10 } },
      { target, coords: { x: 40, y: 20 } },
      { keys: '[/MouseLeft]', target, coords: { x: 40, y: 20 } },
    ]);
  },
};
const steps: readonly Step[] = [press('Tab'), press('Shift+Tab'), press('Enter'), press('Space'), draw, click('Clear', button('Clear')), click('After', button('After'))];

// The reference model. A stroke fills the pad and takes the focus to the page, as a press on
// anything that has none. Clear empties it and keeps the focus.
const model: Model<State> = {
  initial: { filled: false, focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const order: Focus[] = ['Before', 'Clear', 'After'];
      const by = step === 'press Tab' ? 1 : -1;
      if (state.focus === 'page') return { ...state, focus: by === 1 ? 'Before' : 'After' };
      return { ...state, focus: order[order.indexOf(state.focus) + by] ?? 'page' };
    }
    if (step === 'draw') return { filled: true, focus: 'page' };
    if (step === 'click After') return { ...state, focus: 'After' };
    if (step === 'click Clear') return { filled: false, focus: 'Clear' };
    return state.focus === 'Clear' ? { ...state, filled: false } : state;
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    return {
      filled: body.querySelector('canvas')!.hasAttribute('data-filled'),
      focus: active === body ? 'page' : (active!.textContent as Focus),
    };
  },
};

const exploration = (parts: readonly unknown[]) => ({ component: 'signature-pad', mount: () => mount(fixture, parts), start: [press('Tab')], steps, model, invariants: COMMON });

describe('SignaturePad rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken focus: a SignaturePadClear that gives its focus away when it is pressed', async ({ task }) => {
    const Broken = forkPart(SignaturePadClear, withHost('(click)', '$event.currentTarget.blur()'));
    catches(task, await explore(exploration(swap(imports, SignaturePadClear, Broken))), /focus/);
  });
});
