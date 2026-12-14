// K3 and K4 for reactions.
//
// K3 property: for every combination of value, `multiple`, orientation, disabled and user class on the
// group, and of pressed, disabled, user class, content and count in a reaction, the group renders as a
// named group and each reaction as a button named by its emoji and its count, with its data-slot, the
// pressed and disabled state the inputs describe, one tab stop, and every class of the nova style,
// those of the element around the emoji included. Harm: a reaction that reads or draws as not given, a
// count a screen reader does not hear, or an emoji that pops when the page opens.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// models `several` and `one`, and the invariants hold in each. Harm: an arrow key that reacts or does
// not move, a group with two tab stops, a disabled reaction that changes, two reactions of a person in
// a group that takes one, or an emoji that pops when a reaction is taken back.
// K4 scope: two fixtures in jsdom, each one uncontrolled group between two buttons, left to right. One
// has `multiple` and a disabled reaction. The other takes one. Not covered: a bound value, a refused
// change and a controller (see reactions.spec.ts), a column, `loop` off and right to left. The pop and
// the roll of the count are measured by verification/motion/reactions.test.ts.
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Reaction, ReactionCount, Reactions } from './reactions';

const imports = [Reaction, ReactionCount, Reactions];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

// ---- K3 ----------------------------------------------------------------------------------

const GROUP =
  'flex flex-wrap items-center gap-1.5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start';
const REACTION =
  'rounded-4xl border text-xs font-medium gap-1.5 border-border text-foreground hover:bg-muted/50 data-pressed:border-foreground/30 data-pressed:bg-secondary data-pressed:text-secondary-foreground data-pressed:hover:bg-secondary/80 h-7 px-2 ' +
  'inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap outline-none motion-press select-none focus-visible:border-ring data-pressed:focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0';
const EMOJI = "text-sm [&_svg:not([class*='size-'])]:size-3.5 inline-flex shrink-0 items-center leading-none text-inherit";

const groupAxes = {
  defaultValue: [undefined, 'a', 'b'],
  multiple: [false, true],
  orientation: [undefined, 'horizontal', 'vertical'],
  disabled: [false, true],
  userClass: [undefined, 'gap-6'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;
const groupTemplate = ({ defaultValue, multiple, orientation, disabled, userClass }: GroupInputs) =>
  `<div t0Reactions aria-label="Reactions" ${attrs({ multiple, orientation, disabled, class: userClass })}
     ${defaultValue ? `[defaultValue]="['${defaultValue}']"` : ''}>
    <button t0Reaction value="a">Alpha</button>
    <button t0Reaction value="b">Beta</button>
  </div>`;
const groupParts = ({ defaultValue, orientation = 'horizontal', disabled, userClass }: GroupInputs): PartContract[] => [
  {
    part: 'Reactions',
    selector: '[data-slot="toggle-group"]',
    role: 'group',
    name: 'Reactions',
    slot: 'toggle-group',
    attributes: { 'data-orientation': orientation, 'data-disabled': flag(disabled) },
    classes: override(GROUP, userClass).split(' '),
    absent: userClass ? ['gap-1.5'] : [],
  },
  ...(['a', 'b'] as const).map(
    (value): PartContract => ({
      part: `Reaction ${value}`,
      selector: `[data-slot="toggle"][value="${value}"]`,
      role: 'button',
      name: value === 'a' ? 'Alpha' : 'Beta',
      slot: 'toggle',
      attributes: {
        type: 'button',
        'aria-pressed': String(value === defaultValue),
        'data-pressed': flag(value === defaultValue),
        'aria-disabled': aria(disabled),
        'data-disabled': flag(disabled),
      },
      classes: REACTION.split(' '),
    }),
  ),
  { part: 'the one tab stop', selector: '[data-slot="toggle"][tabindex="0"]', count: 1 },
];

const reactionAxes = {
  pressed: [false, true],
  disabled: [false, true],
  count: [undefined, 0, 7, 1234],
  userClass: [undefined, 'h-10'],
} as const;
type ReactionInputs = Combination<typeof reactionAxes>;
const reactionTemplate = ({ pressed, disabled, count, userClass }: ReactionInputs) =>
  `<button t0Reaction ${attrs({ defaultPressed: pressed, disabled, class: userClass })}>
    <span role="img" aria-label="Heart">❤️</span>
    ${count === undefined ? '' : `<span t0ReactionCount [value]="${count}" ${attrs({ class: userClass })}></span>`}
  </button>`;
const reactionParts = ({ pressed, disabled, count, userClass }: ReactionInputs): PartContract[] => [
  {
    part: 'Reaction',
    selector: '[data-slot="toggle"]',
    role: 'button',
    name: count === undefined ? 'Heart' : `Heart ${count === 1234 ? '1.2K' : count}`,
    attributes: { 'aria-pressed': String(pressed), 'data-pressed': flag(pressed), disabled: flag(disabled), 'data-disabled': flag(disabled) },
    classes: override(REACTION, userClass).split(' '),
    absent: userClass ? ['h-7'] : [],
  },
  { part: 'the element around the emoji', selector: 'button > span:first-child', classes: EMOJI.split(' '), absent: ['motion-pop'] },
  ...(count === undefined
    ? []
    : [
        {
          part: 'ReactionCount',
          selector: 'button > [data-slot="reaction-count"]',
          slot: 'reaction-count',
          classes: override('inline-flex', userClass).split(' '),
        } satisfies PartContract,
      ]),
];

const groupRule = { component: 'reactions', axes: groupAxes, template: groupTemplate, parts: groupParts };
const reactionRule = { component: 'reactions', axes: reactionAxes, template: reactionTemplate, parts: reactionParts };

describe('Reactions rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: the group and its reactions hold their contract for every value, orientation and disabled state', async ({ task }) => {
    holds(task, await checkVariants({ ...groupRule, imports }));
  });

  it('K3: a reaction, its emoji and its count hold their contract for every state', async ({ task }) => {
    holds(task, await checkVariants({ ...reactionRule, imports }));
  });

  it('catches a broken value: a Reactions that does not forward `defaultValue`', async ({ task }) => {
    const Broken = forkPart(Reactions, withoutInput(ToggleGroupPrimitive, 'defaultValue'));
    const result = await checkVariants({ ...groupRule, imports: swap(imports, Reactions, Broken) });
    catches(task, result, /Reaction b \[.*aria-pressed is "false", expected "true"/);
  });

  it('catches a broken class binding: a Reaction that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Reaction, withHost('[class]', undefined));
    const result = await checkVariants({ ...reactionRule, imports: swap(imports, Reaction, Broken) });
    catches(task, result, /Reaction \[.*lacks the class motion-press/);
  });

  it('catches a broken pop: a Reaction whose emoji pops when the page opens', async ({ task }) => {
    const Broken = forkPart(Reaction, (config) => ({ ...config, template: config.template!.replace('"pops()"', '"state().pressed"') }));
    const result = await checkVariants({ ...reactionRule, imports: swap(imports, Reaction, Broken) });
    catches(task, result, /the element around the emoji \[.*pressed=true.*motion-pop/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The reference model, from the WAI-ARIA button pattern and ui-sdk's toggle page. The group is one
// tab stop: the reaction that had focus last, or the first. Left and Right move and wrap, Home and End
// go to the ends, and none of them reacts. Space, Enter and a press give a reaction and take it back.
// Where a person has one reaction, giving another takes the first back. A disabled reaction takes
// focus and never changes. The emoji of a reaction pops from when it is given until it is taken back.
const NAMES = ['Like', 'Love', 'Wow'] as const;
type Name = (typeof NAMES)[number];
interface State {
  readonly focus: 'page' | 'Before' | Name | 'After';
  readonly stop: Name;
  readonly on: readonly string[];
  readonly popped: readonly string[];
}
const fixture = (attributes: string, love: string) => `
  <button>Before</button>
  <div t0Reactions aria-label="Reactions" ${attributes}>
    <button t0Reaction value="Like">Like</button>
    <button t0Reaction value="Love" ${love}>Love</button>
    <button t0Reaction value="Wow">Wow</button>
  </div>
  <button>After</button>`;

const isName = (focus: string): focus is Name => (NAMES as readonly string[]).includes(focus);
const to = (state: State, focus: State['focus']): State => ({ ...state, focus, stop: isName(focus) ? focus : state.stop });
const tab = (state: State, by: 1 | -1): State => {
  const stops: State['focus'][] = ['Before', state.stop, 'After'];
  if (state.focus === 'page') return to(state, by === 1 ? 'Before' : 'After');
  return to(state, stops[(isName(state.focus) ? 1 : stops.indexOf(state.focus)) + by] ?? 'page');
};
const arrow = (state: State, by: 1 | -1): State =>
  isName(state.focus) ? to(state, NAMES[(NAMES.indexOf(state.focus) + by + NAMES.length) % NAMES.length]!) : state;
const textOf = (element: Element | null) => element?.textContent.trim() ?? '';
const named = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => textOf(element) === name);

const modelOf = (several: boolean, locked: Name | null, initial: readonly Name[]): Model<State> => {
  const toggle = (state: State, name: Name): State => {
    if (name === locked) return state;
    const given = !state.on.includes(name);
    const stays = (each: string) => (each === name ? given : several);
    return {
      ...state,
      on: NAMES.filter((each) => stays(each) && (each === name || state.on.includes(each))),
      popped: NAMES.filter((each) => stays(each) && (each === name || state.popped.includes(each))),
    };
  };
  return {
    initial: { focus: 'Before', stop: 'Like', on: initial, popped: [] },
    next(state, step) {
      if (step === 'press Tab') return tab(state, 1);
      if (step === 'press Shift+Tab') return tab(state, -1);
      if (step === 'press ArrowRight') return arrow(state, 1);
      if (step === 'press ArrowLeft') return arrow(state, -1);
      if (step === 'press Home' || step === 'press End') return isName(state.focus) ? to(state, step === 'press Home' ? 'Like' : 'Wow') : state;
      if (step === 'press Space' || step === 'press Enter') return isName(state.focus) ? toggle(state, state.focus) : state;
      if (step.startsWith('click ')) {
        const name = step.slice(6) as Name;
        return toggle(to(state, name), name);
      }
      return state;
    },
    view(body) {
      const active = body.ownerDocument.activeElement;
      return {
        focus: (!active || active === body ? 'page' : textOf(active)) as State['focus'],
        stop: textOf(body.querySelector('[role="group"] [tabindex="0"]')) as Name,
        on: [...body.querySelectorAll('[aria-pressed="true"]')].map(textOf),
        popped: [...body.querySelectorAll('.motion-pop')].map(textOf),
      };
    },
  };
};
const steps = [
  ...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Enter'].map(press),
  click('Like', named('Like')),
  click('Wow', named('Wow')),
];
const several = (parts: readonly unknown[]) => ({
  component: 'reactions',
  mount: () => mount(fixture(`multiple [defaultValue]="['Love']"`, 'disabled'), parts),
  start: [press('Tab')],
  steps,
  model: modelOf(true, 'Love', ['Love']),
  invariants: COMMON,
});
const one = (parts: readonly unknown[]) => ({
  component: 'reactions',
  mount: () => mount(fixture('', ''), parts),
  start: [press('Tab')],
  steps,
  model: modelOf(false, null, []),
  invariants: COMMON,
});

describe('Reactions rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: several reactions: every reachable state agrees with the model, and a disabled one never changes', async ({ task }) => {
    holds(task, await explore(several(imports)));
  });

  it('K4: one reaction: every reachable state agrees with the model, and no two are given', async ({ task }) => {
    holds(task, await explore(one(imports)));
  });

  it('catches a broken multiple: a Reactions that does not forward `multiple`', async ({ task }) => {
    const Broken = forkPart(Reactions, withoutInput(ToggleGroupPrimitive, 'multiple'));
    const result = await explore(several(swap(imports, Reactions, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"on":\["Like","Love"\]/);
  });

  it('catches a broken disabled reaction: a Reaction that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(Reaction, withoutInput(TogglePrimitive, 'disabled'));
    const result = await explore(several(swap(imports, Reaction, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Love"[^}]*"on":\[[^\]]*"Love"/);
  });
});
