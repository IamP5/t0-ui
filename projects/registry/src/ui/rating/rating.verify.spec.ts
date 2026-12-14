// K3 and K4 for rating.
//
// K3 property: for every combination of score, step, disabled, read-only, required, size and user
// class, the rating renders with its role, name, data-slot, the state attributes of that
// combination and the classes of the nova style, and each star is filled by its share of the score.
// The same holds for a rating in a valid and an invalid field. Harm: a star that draws another score
// than a screen reader reads, or a locked rating that still looks and acts like an open one.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not change the
// score, a rating with two tab stops, or stars that disagree with `aria-checked`.
// K4 scope: a rating of three stars that can be cleared, and one of two stars in halves that an app
// binds, each with a read-only one beside it, between two buttons, in jsdom, left to right. Not
// covered: `loop`, the preview of a pointer, forms and Signal Forms (see rating.spec.ts), and the
// motion (verification/motion/rating.test.ts).
import { Rating as RatingPrimitive } from '@ui-sdk/angular/rating';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Rating, type RatingSize } from './rating';

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'group/rating -mx-1 inline-flex max-w-fit items-center text-primary data-disabled:opacity-50';
const ICON: Readonly<Record<RatingSize, string>> = {
  sm: "[&_svg:not([class*='size-'])]:size-4",
  default: "[&_svg:not([class*='size-'])]:size-5",
  lg: "[&_svg:not([class*='size-'])]:size-6",
};
const ITEM = 'rounded-lg has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 [&_svg]:stroke-current [&_svg]:stroke-[8.3%] motion-press p-1 [&>[role=radio]]:outline-none';
const EMPTY = 'text-muted-foreground/60 [&_svg]:fill-none group-aria-invalid/rating:text-destructive';
const FILL = 'motion-wipe [--motion-wipe-amount:var(--rating-fill)] [&_svg]:fill-current';
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);
const nameOf = (score: number) => `${score} ${score === 1 ? 'star' : 'stars'}`;

const imports = [Rating];
const stateAxes = {
  score: [undefined, 2, 2.5],
  step: [undefined, 0.5],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const stateTemplate = ({ score, step, disabled, readOnly, required }: StateInputs) =>
  `<div t0Rating aria-label="Score" [max]="3" ${attrs({ disabled, readOnly, required })}
    ${score === undefined ? '' : `[defaultValue]="${score}"`} ${step === undefined ? '' : `[step]="${step}"`}></div>`;
const stateParts = ({ score, step, disabled, readOnly, required }: StateInputs): PartContract[] => [
  {
    part: 'Rating',
    selector: '[data-slot="rating"]',
    role: readOnly ? 'img' : 'radiogroup',
    slot: 'rating',
    attributes: {
      'data-disabled': flag(disabled),
      'data-readonly': flag(readOnly),
      'data-required': flag(required),
      'data-size': 'default',
      'aria-invalid': null,
    },
    classes: `${ROOT} ${ICON.default}`.split(' '),
  },
  ...[1, 2, 3].flatMap((star): PartContract[] => {
    const fill = Math.min(1, Math.max(0, (score ?? 0) - star + 1));
    const own = `[data-slot="rating-item"]:nth-of-type(${star})`;
    return [
      {
        part: `Rating star ${star}`,
        selector: own,
        attributes: {
          style: `position: relative; --rating-fill: ${fill};`,
          'data-filled': flag(fill === 1),
          'data-partial': flag(fill > 0 && fill < 1),
          inert: flag(readOnly),
        },
        classes: ITEM.split(' '),
      },
      { part: `Rating empty star ${star}`, selector: `${own} > [aria-hidden] > :first-child`, classes: EMPTY.split(' ') },
      { part: `Rating full star ${star}`, selector: `${own} > [aria-hidden] > :last-child`, classes: FILL.split(' ') },
    ];
  }),
  ...(step === undefined ? [1, 2, 3] : [0.5, 1, 1.5, 2, 2.5, 3]).map(
    (value): PartContract => ({
      part: `Rating radio ${value}`,
      selector: `[data-slot="rating-radio"][aria-label="${nameOf(value)}"]`,
      attributes: readOnly ? { 'aria-hidden': 'true', tabindex: '-1' } : { role: 'radio', 'aria-checked': String(value === score), 'aria-disabled': aria(disabled) },
    }),
  ),
];

const lookAxes = { size: [undefined, ...allOf<RatingSize>()(['default', 'sm', 'lg'])], userClass: [undefined, 'mx-0 text-destructive'] } as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ size, userClass }: LookInputs) => `<div t0Rating aria-label="Score" ${attrs({ size, class: userClass })}></div>`;
const lookParts = ({ size, userClass }: LookInputs): PartContract[] => [
  {
    part: 'Rating',
    selector: '[data-slot="rating"]',
    role: 'radiogroup',
    name: 'Score',
    attributes: { 'data-size': size ?? 'default' },
    classes: override(`${ROOT} ${ICON[size ?? 'default']}`, userClass).split(' '),
    absent: userClass ? ['-mx-1', 'text-primary'] : [],
  },
];

const fieldAxes = { invalid: [false, true] } as const;
type InField = Combination<typeof fieldAxes>;
const fieldTemplate = ({ invalid }: InField) => `<div t0Field ${attrs({ invalid })}><label t0FieldLabel>Stay</label><div t0Rating></div></div>`;
const fieldParts = ({ invalid }: InField): PartContract[] => [
  { part: 'Rating', selector: '[data-slot="rating"]', role: 'radiogroup', name: 'Stay', attributes: { 'aria-invalid': aria(invalid) } },
];

const state = (parts: readonly unknown[]) => checkVariants({ component: 'rating', axes: stateAxes, imports: parts, template: stateTemplate, parts: stateParts });
const look = (parts: readonly unknown[]) => checkVariants({ component: 'rating', axes: lookAxes, imports: parts, template: lookTemplate, parts: lookParts });

describe('Rating rules: K3', () => {
  it('K3: the rating and its stars hold their contract for every combination of state inputs', async ({ task }) => {
    holds(task, await state(imports));
  });

  it('K3: the rating draws its size, and a user class wins', async ({ task }) => {
    holds(task, await look(imports));
  });

  it('K3: the rating is named by its field and reads as invalid inside an invalid one', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'rating', axes: fieldAxes, imports: [Rating, Field, FieldLabel], template: fieldTemplate, parts: fieldParts }),
    );
  });

  it('catches a broken read-only input: a Rating that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(Rating, withoutInput(RatingPrimitive, 'readOnly'));
    catches(task, await state([Broken]), /readOnly=true, .*data-readonly is null, expected ""/);
  });

  it('catches a broken star: one that does not draw its share of the score', async ({ task }) => {
    const Broken = forkPart(Rating, withTemplate((template) => template.replace('[class]="fillClasses"', '[class]="emptyClasses"')));
    catches(task, await state([Broken]), /Rating full star 1 \[.*lacks the class motion-wipe/);
  });

  it('catches a broken class binding: a Rating that does not bind its classes to the host', async ({ task }) => {
    catches(task, await look([forkPart(Rating, withHost('[class]', undefined))]), /Rating \[.*lacks the class/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const around = (rating: string) => `
  <button>Before</button>
  ${rating}
  <div t0Rating readOnly [value]="1.5" [max]="2"></div>
  <button>After</button>`;

const radio = (score: number) => (body: HTMLElement) => body.querySelector<HTMLElement>(`[role="radiogroup"] [aria-label="${nameOf(score)}"]`) ?? undefined;
const keys = ['Tab', 'Shift+Tab', 'Space', 'Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].map((key) => press(key));

// The reference model, from the WAI-ARIA radio group pattern and ui-sdk's rating page. A rating is one
// tab stop: its picked score, or its lowest one when nothing is picked. An arrow key moves to the
// next or previous score, picks it, and stops at the ends. Space and a press pick a score, and clear
// the picked one when the rating is deselectable. Enter does nothing. A read-only rating takes no
// focus. `page` is focus outside every control.
type Focus = 'page' | 'Before' | number | 'After';
interface State {
  readonly score: number | null;
  readonly focus: Focus;
}
interface Rules {
  readonly initial: number | null;
  readonly step: number;
  readonly max: number;
  readonly deselectable: boolean;
}
const pickedOf = (body: HTMLElement) => {
  const label = body.querySelector('[role="radiogroup"] [aria-checked="true"]')?.getAttribute('aria-label');
  return label ? parseFloat(label) : null;
};
const focusOf = (body: HTMLElement): Focus => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return active.closest('[role="radiogroup"]') ? parseFloat(active.getAttribute('aria-label')!) : (active.textContent!.trim() as Focus);
};
function modelOf({ initial, step: by, max, deselectable }: Rules): Model<State> {
  const pick = (state: State, score: number): State => ({ score: deselectable && state.score === score ? null : score, focus: score });
  const move = (state: State, way: 1 | -1): State => {
    if (typeof state.focus !== 'number') return state;
    const to = state.focus + way * by;
    return to < by || to > max ? state : { score: to, focus: to };
  };
  const tab = (state: State, way: 1 | -1): Focus => {
    const stops: Focus[] = ['Before', state.score ?? by, 'After'];
    if (state.focus === 'page') return way === 1 ? 'Before' : 'After';
    return stops[(typeof state.focus === 'number' ? 1 : stops.indexOf(state.focus)) + way] ?? 'page';
  };
  return {
    initial: { score: initial, focus: 'Before' },
    next(state, step) {
      if (step === 'press Tab') return { ...state, focus: tab(state, 1) };
      if (step === 'press Shift+Tab') return { ...state, focus: tab(state, -1) };
      if (step === 'press ArrowRight' || step === 'press ArrowDown') return move(state, 1);
      if (step === 'press ArrowLeft' || step === 'press ArrowUp') return move(state, -1);
      if (step === 'press Enter') return state;
      if (step === 'press Space') return typeof state.focus === 'number' ? pick(state, state.focus) : state;
      return pick(state, Number(step.replace('click ', '')));
    },
    view: (body) => ({ score: pickedOf(body), focus: focusOf(body) }),
  };
}

const starsMatchScore: Invariant = {
  name: 'the stars are filled as far as the checked score, unless a pointer previews another one, and the app holds the score it binds',
  check: ({ body }) => {
    const rating = body.querySelector('[role="radiogroup"]')!;
    const picked = pickedOf(body);
    const fill = [...rating.querySelectorAll<HTMLElement>('[data-slot="rating-item"]')].reduce((sum, item) => sum + Number(item.style.getPropertyValue('--rating-fill')), 0);
    if (!rating.querySelector('[data-highlighted]') && fill !== (picked ?? 0)) return `${fill} stars are filled and ${picked} is checked`;
    const held = body.querySelector('output')?.textContent?.trim();
    return held === undefined || held === String(picked) ? undefined : `the app holds ${held} and ${picked} is checked`;
  },
};
const invariants = [...COMMON, starsMatchScore];
const start = [press('Tab')];
const clearable = (parts: readonly unknown[]) => ({
  component: 'rating',
  mount: () => mount(around('<div t0Rating aria-label="Score" [max]="3" deselectable></div>'), parts),
  start,
  steps: [...keys, click('2', radio(2))],
  model: modelOf({ initial: null, step: 1, max: 3, deselectable: true }),
  invariants,
});
const bound = (parts: readonly unknown[]) => ({
  component: 'rating',
  mount: () => mount(around('<div t0Rating aria-label="Score" [max]="2" [step]="0.5" [(value)]="score"></div><output>{{ score }}</output>'), parts, { score: 1 }),
  start,
  steps: [...keys, click('1.5', radio(1.5))],
  model: modelOf({ initial: 1, step: 0.5, max: 2, deselectable: false }),
  invariants,
});

describe('Rating rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(clearable(imports)));
  });

  it('K4: the arrow keys move the half stars an app binds, and the rating follows it', async ({ task }) => {
    holds(task, await explore(bound(imports)));
  });

  it('catches a broken value input: a Rating that does not forward `value`', async ({ task }) => {
    const Broken = forkPart(Rating, withoutInput(RatingPrimitive, 'value'));
    catches(task, await explore(bound([Broken])), /reference model: the model expects \{"score":1,.*the page shows \{"score":null/);
  });

  it('catches a broken deselectable input: a Rating whose picked star can not be cleared', async ({ task }) => {
    const Broken = forkPart(Rating, withoutInput(RatingPrimitive, 'deselectable'));
    catches(task, await explore(clearable([Broken])), /reference model: the model expects \{"score":null/);
  });
});
