// K3 and K4 for card-stack.
//
// K3 property: for every combination of the cards that left, the size of the stack and a user class
// on the stack and on a card, each part renders with its role, name, data-slot, the state attributes
// of that combination and every class of the nova style, and every card but the top one is inert.
// Harm: a card that a person cannot see takes the Tab key, or a press meant for the top one.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: focus lost with the card that left, a key
// that dismisses a card nobody is on, or a stack with no way back.
// K4 scope: three cards, the second with a button in it, a button that starts over when none is
// left, and buttons outside for both directions and for undo, in jsdom, left to right. Not covered:
// the pointer, right to left and motion, which verification/motion/card-stack.test.ts covers in a
// browser, a key that repeats, and a stack the app owns, which card-stack.spec.ts covers.
import { override } from '@/lib/utils';
import { ariaSnapshot, click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { scaled } from '../../../testing/timeouts';
import { CardStack, CardStackItem } from './card-stack';

// jsdom does not know `inert`. The Tab of user-event skips what is not displayed.
const skipInert = document.createElement('style');
skipInert.textContent = '[inert] { display: none }';
beforeAll(() => document.head.append(skipInert));
afterAll(() => skipInert.remove());

const imports = [CardStack, CardStackItem];
const flag = (on: boolean) => (on ? '' : null);

// ---- K3 ----------------------------------------------------------------------------------

const ROOT =
  'group/card-stack relative isolate mx-[calc(var(--card-stack-bleed)*-1)] grid w-[calc(100%+var(--card-stack-bleed)*2)] grid-cols-1 justify-items-center overflow-x-clip px-(--card-stack-bleed) pb-[calc(var(--card-stack-peek)*2)] *:col-start-1 *:row-start-1 [--card-stack-bleed:--spacing(4)] [--card-stack-duration:var(--motion-duration-spatial)] [--card-stack-ease:var(--motion-ease-spatial)] [--card-stack-peek:--spacing(3)] [--card-stack-shrink:0.05] data-dragging:[--card-stack-duration:var(--motion-duration-effects)] data-dragging:[--card-stack-ease:var(--motion-ease-effects)]';
const ITEM =
  'motion-presence motion-fade motion-follow relative z-[calc(var(--card-stack-index)*-1)] grid w-full origin-bottom scale-[calc(1-var(--card-stack-depth)*var(--card-stack-shrink))] cursor-grab opacity-[min(3-var(--card-stack-depth),var(--card-stack-fade))] outline-none focus-visible:*:ring-2 focus-visible:*:ring-ring dark:focus-visible:*:ring-ring data-dismissed:not-data-settling:opacity-0 data-dragging:cursor-grabbing [--card-stack-depth:max(0,min(var(--card-stack-index),3)-var(--card-stack-pull,0)*var(--motion-movement)*0.4)] [--motion-duration:calc(var(--card-stack-duration)*var(--motion-movement))] data-dismissed:[--motion-duration:var(--motion-duration-moderate)] data-settling:[--motion-duration:0s] [--card-stack-fade:calc(2-tan(atan2(max(var(--motion-x,0px),var(--motion-x,0px)*-1),var(--card-stack-width,100vw)))*2)] [--motion-ease:var(--card-stack-ease)] [--motion-rotate:atan2(var(--motion-x,0px)*var(--motion-movement),900px)] [--motion-y:calc(var(--card-stack-depth)*var(--card-stack-peek))]';

const axes = {
  count: [1, 3],
  gone: [0, 1, 3],
  rootClass: [undefined, '[--card-stack-peek:--spacing(5)]'],
  itemClass: [undefined, 'cursor-default'],
} as const;
type Inputs = Combination<typeof axes>;
const NAMES = ['One', 'Two', 'Three'];
const SIDES = ['left', 'right', 'left'] as const;
const goneOf = ({ gone }: Inputs) => NAMES.slice(0, gone).map((value, at) => ({ value, direction: SIDES[at] }));
const template = (inputs: Inputs) =>
  `<div t0CardStack aria-label="Places" [defaultDismissed]='${JSON.stringify(goneOf(inputs))}' ${attrs({ class: inputs.rootClass })}>
    ${NAMES.slice(0, inputs.count)
      .map((name) => `<div t0CardStackItem value="${name}" aria-label="${name}" ${attrs({ class: inputs.itemClass })}><p>${name}</p></div>`)
      .join('')}
  </div>`;
const parts = (inputs: Inputs): PartContract[] => {
  const { count, gone, rootClass, itemClass } = inputs;
  return [
    {
      part: 'CardStack',
      selector: '[data-slot="card-stack"]',
      role: 'group',
      name: 'Places',
      slot: 'card-stack',
      attributes: { tabindex: '-1', 'data-empty': flag(gone >= count), 'data-dragging': null },
      classes: override(ROOT, rootClass).split(' '),
      absent: rootClass ? ['[--card-stack-peek:--spacing(3)]'] : [],
    },
    ...NAMES.slice(0, count).map((name, at): PartContract => {
      const top = at === gone;
      return {
        part: `CardStackItem ${name}`,
        selector: `[data-card-stack-item][data-value="${name}"]`,
        ...(top && { role: 'group', name }),
        attributes: {
          role: 'group',
          tabindex: '0',
          inert: flag(!top),
          'aria-hidden': top ? null : 'true',
          'data-dismissed': flag(at < gone),
          'data-direction': at < gone ? SIDES[at]! : null,
        },
        classes: override(ITEM, itemClass).split(' '),
        absent: itemClass ? ['cursor-grab'] : [],
      };
    }),
  ];
};
const rule = { component: 'card-stack', axes, template, parts };

describe('CardStack rules: K3', () => {
  it('K3: the stack and its cards hold their contract for every combination of inputs', { timeout: scaled(30_000) }, async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken stack: a CardStackItem that is not inert under the top one', { timeout: scaled(30_000) }, async ({ task }) => {
    const Broken = forkPart(CardStackItem, withHost('[attr.inert]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, CardStackItem, Broken) }), /CardStackItem (Two|Three).*inert is null, expected ""/);
  });

  it('catches a broken class binding: a CardStack that does not bind its classes to the host', { timeout: scaled(30_000) }, async ({ task }) => {
    const Broken = forkPart(CardStack, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, CardStack, Broken) }), /CardStack \[.*lacks the class overflow-x-clip/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button (click)="stack.swipe('left')">Skip</button>
  <div t0CardStack #stack="t0CardStack" aria-label="Places">
    @for (name of ['One', 'Two', 'Three']; track name) {
      <div t0CardStackItem [value]="name" [attr.aria-label]="name">
        <p>{{ name }}</p>
        @if (name === 'Two') { <button (click)="stack.swipe('right')">Inside</button> }
      </div>
    }
    @if (stack.empty()) { <button (click)="stack.reset()">Restart</button> }
  </div>
  <button (click)="stack.swipe('right')">Save</button>
  <button (click)="stack.undo()">Undo</button>`;

// The reference model. Tab goes over the top card, what is in it, and the buttons outside. Left and
// Right on the top card send it away, and the next card takes focus. With none left, the button in
// the stack takes it. Backspace on the card brings the last one back, and that one takes focus. A
// button outside moves the stack and keeps focus. An arrow key on a button in a card does nothing.
type Focus = 'page' | 'card' | 'Skip' | 'Inside' | 'Restart' | 'Save' | 'Undo';
interface State {
  readonly left: readonly ('left' | 'right')[];
  readonly focus: Focus;
}
const CARDS = 3;
const stops = (gone: number): readonly Focus[] => ['Skip', ...(gone === CARDS ? (['Restart'] as const) : gone === 1 ? (['card', 'Inside'] as const) : (['card'] as const)), 'Save', 'Undo'];
const inStack = (focus: Focus) => focus === 'card' || focus === 'Inside' || focus === 'Restart';
const moved = (left: State['left'], focus: Focus): State => ({ left, focus: inStack(focus) ? (left.length === CARDS ? 'Restart' : 'card') : focus });

const model: Model<State> = {
  initial: { left: [], focus: 'page' },
  next: (state, step) => {
    const { left, focus } = state;
    const all = stops(left.length);
    const at = all.indexOf(focus);
    const add = (side: 'left' | 'right', from: Focus) => (left.length === CARDS ? { left, focus: from } : moved([...left, side], from));
    const back = (from: Focus) => (left.length ? moved(left.slice(0, -1), from) : { left, focus: from });
    switch (step) {
      case 'press Tab':
        return { left, focus: all[at + 1] ?? 'page' };
      case 'press Shift+Tab':
        return { left, focus: at < 0 ? all.at(-1)! : (all[at - 1] ?? 'page') };
      case 'press ArrowLeft':
        return focus === 'card' ? add('left', focus) : state;
      case 'press ArrowRight':
        return focus === 'card' ? add('right', focus) : state;
      case 'press Backspace':
        return focus === 'card' ? back(focus) : state;
      case 'press Enter':
        if (focus === 'Skip') return add('left', focus);
        if (focus === 'Save' || focus === 'Inside') return add('right', focus);
        if (focus === 'Undo') return back(focus);
        return focus === 'Restart' ? moved([], focus) : state;
      case 'click Skip':
        return add('left', 'Skip');
      case 'click Inside':
        return add('right', 'Inside');
      case 'click Restart':
        return moved([], 'Restart');
      case 'click Undo':
        return back('Undo');
      default:
        return state;
    }
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement!;
    return {
      left: [...body.querySelectorAll('[data-dismissed]')].map((card) => card.getAttribute('data-direction') as 'left' | 'right'),
      focus: active === body ? 'page' : active.matches('[data-card-stack-item]') ? 'card' : (active.textContent!.trim() as Focus),
    };
  },
};

const oneCard: Invariant = {
  name: 'one card takes the keyboard and the pointer, and it is the first one that has not left',
  check: ({ body }) => {
    const cards = [...body.querySelectorAll('[data-card-stack-item]')];
    const live = cards.filter((card) => !card.hasAttribute('inert'));
    const first = cards.find((card) => !card.hasAttribute('data-dismissed'));
    return live[0] === first && live.length === (first ? 1 : 0) ? undefined : `${live.map((card) => card.getAttribute('aria-label')).join(', ') || 'no card'} is live`;
  },
};

const button = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
const steps: Step[] = [
  ...['Tab', 'Shift+Tab', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Enter'].map(press),
  ...['Skip', 'Inside', 'Restart', 'Undo'].map((name) => click(name, button(name))),
];
// What a live region said last changes nothing that a step does, and it makes three states of each one.
const withoutSpeech = (body: HTMLElement) => ariaSnapshot(body).split('\n').filter((line) => !/^(status|alert)\b/.test(line)).join('\n');
const exploration = (used: readonly unknown[]) => ({
  component: 'card-stack',
  mount: () => mount(fixture, used),
  steps,
  observe: withoutSpeech,
  invariants: [...COMMON, oneCard],
  model,
  bound: { depth: 24, states: 1000 },
});

describe('CardStack rules: K4', () => {
  it('K4: every state the keys and presses reach agrees with the model', { timeout: scaled(60_000) }, async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken key: a CardStackItem that the stack does not know by its value', { timeout: scaled(60_000) }, async ({ task }) => {
    const Broken = forkPart(CardStackItem, withHost('[attr.data-value]', undefined));
    catches(task, await explore(exploration(swap(imports, CardStackItem, Broken))), /the model expects \{"left":\["(left|right)"\],.*the page shows \{"left":\[\]/);
  });
});
