// K3 for text-reveal.
//
// Property: for every combination of variant, part and user class, the host renders with its
// data-slot, its variant and its classes, holds the whole text once for a screen reader, and draws
// each part hidden from it with the entrance of the variant and its place in the order.
// Harm when it breaks: a heading a screen reader spells letter by letter, a headline that plays at
// load, or one whose parts all enter at once.
//
// K1 does not apply: the component sets no color. K4 does not apply: it takes no key and no press.
// text-reveal.spec.ts covers `replay()`, and verification/motion/text-reveal.test.ts the motion.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { TextReveal, type TextRevealVariant } from './text-reveal';

const PIECE =
  'group-data-reveal/text-reveal:motion-enter motion-fade [--motion-duration:var(--motion-duration-slow)] [--motion-delay:calc(var(--motion-index)*min(var(--motion-stagger),var(--motion-stagger-max)/max(1,var(--text-reveal-last,1)))*var(--motion-movement))] group-data-[reveal=pending]/text-reveal:[animation-play-state:paused] print:opacity-100!';
const MOVE = { rise: 'motion-slide [--motion-slide-distance:0.5em] print:transform-none!', fade: '', blur: 'motion-blur [--motion-blur-from:0.15em] print:filter-none!' } as const;
// `Go to sea` has seven letters.
const COUNT = { word: 3, char: 7, line: 1 } as const;

const axes = {
  variant: [undefined, ...allOf<TextRevealVariant>()(['rise', 'fade', 'blur'])],
  by: [undefined, 'word', 'char', 'line'],
  userClass: [undefined, 'text-4xl text-balance'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ userClass, ...inputs }: Inputs) => `<h2 t0TextReveal text="Go to sea" ${attrs({ ...inputs, class: userClass })}></h2>`;
const parts = ({ variant = 'rise', by = 'word', userClass }: Inputs): PartContract[] => {
  const count = COUNT[by];
  return [
    {
      part: 'TextReveal',
      selector: 'h2',
      role: 'heading',
      name: 'Go to sea',
      slot: 'text-reveal',
      attributes: { 'data-variant': variant, 'data-reveal': null, 'aria-label': null },
      classes: override('group/text-reveal', userClass).split(' '),
    },
    { part: 'TextReveal', selector: 'h2 .sr-only', attributes: { 'aria-hidden': null }, classes: ['sr-only'] },
    ...Array.from(
      { length: count },
      (_, index): PartContract => ({
        part: `TextReveal piece ${index}`,
        selector: `h2 [aria-hidden="true"] [style="--motion-index: ${index};"]`,
        classes: [...PIECE.split(' '), ...MOVE[variant].split(' ').filter(Boolean), by === 'line' ? 'block' : 'inline-block'],
      }),
    ),
    { part: 'TextReveal', selector: `h2 [style="--motion-index: ${count};"]`, count: 0 },
  ];
};
const check = (part: unknown) => checkVariants({ component: 'text-reveal', axes, imports: [part], template, parts });

describe('TextReveal rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(TextReveal));
  });

  it('catches a broken template: a TextReveal that does not pass `by` on', async ({ task }) => {
    const Broken = forkPart(TextReveal, withTemplate((html) => html.replace('[by]="by()"', '')));
    catches(task, await check(Broken), /TextReveal piece 3 \[.*by=char/);
  });

  it('catches a broken template: a TextReveal whose parts have no entrance of their own', async ({ task }) => {
    const Broken = forkPart(TextReveal, withTemplate((html) => html.replace('[pieceClass]="pieceClasses()"', '')));
    catches(task, await check(Broken), /lacks the class group-data-reveal\/text-reveal:motion-enter/);
  });

  it('catches a broken class binding: a TextReveal whose parts cannot see that it is pending', async ({ task }) => {
    const Broken = forkPart(TextReveal, withHost('[class]', undefined));
    catches(task, await check(Broken), /lacks the class group\/text-reveal/);
  });
});
