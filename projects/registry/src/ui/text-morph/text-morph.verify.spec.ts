// K3 for text-morph.
//
// Property: for every combination of text and user class, the host renders with its data-slot and its
// classes, holds the text once for a screen reader in an element that is transparent only while the
// text changes, and has an empty layer over it that a screen reader does not read and a pointer does
// not hit.
// Harm when it breaks: a button whose name is read letter by letter, a label drawn twice, or letters
// that take the press from the button under them.
//
// K1 does not apply: the component sets no color. K4 does not apply: it takes no key and no press.
// text-morph.spec.ts covers what a change of the text does, and verification/motion/text-morph.test.ts
// the motion.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { TextMorph } from './text-morph';

const axes = {
  text: ['Follow', 'Not saved yet'],
  userClass: [undefined, 'block text-center'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ text, userClass }: Inputs) => `<h2 t0TextMorph ${attrs({ text, class: userClass })}></h2>`;
const ROOM = 'h2 > [t0AutoSize]';
const parts = ({ text, userClass }: Inputs): PartContract[] => {
  const part = 'TextMorph';
  return [
    {
      part,
      selector: 'h2',
      role: 'heading',
      name: text,
      slot: 'text-morph',
      attributes: { 'aria-label': null },
      classes: override('inline-block [text-decoration-line:inherit]', userClass).split(' '),
      absent: userClass ? ['inline-block'] : [],
    },
    { part, selector: ROOM, attributes: { axis: 'inline' }, classes: 'motion-morph relative inline-grid w-max whitespace-nowrap [text-decoration-line:inherit]'.split(' ') },
    { part, selector: `${ROOM} > :first-child`, attributes: { 'aria-hidden': null, 'data-morphing': null }, classes: 'w-max empty:before:inline-block data-morphing:opacity-0'.split(' ') },
    { part, selector: `${ROOM} > [aria-hidden="true"]:empty`, classes: 'pointer-events-none absolute inset-0 select-none [text-decoration-line:inherit]'.split(' ') },
  ];
};
const check = (part: unknown) => checkVariants({ component: 'text-morph', axes, imports: [part], template, parts });

describe('TextMorph rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(TextMorph));
  });

  it('catches a broken template: a TextMorph whose letters a screen reader reads', async ({ task }) => {
    const Broken = forkPart(TextMorph, withTemplate((html) => html.replace('aria-hidden="true" ', '')));
    catches(task, await check(Broken), /TextMorph \[.*0 elements match .*aria-hidden/);
  });

  it('catches a broken template: a TextMorph that draws its text under the letters', async ({ task }) => {
    const Broken = forkPart(TextMorph, withTemplate((html) => html.replace(' data-morphing:opacity-0', '')));
    catches(task, await check(Broken), /lacks the class data-morphing:opacity-0/);
  });

  it('catches a broken template: a TextMorph that breaks its text into lines', async ({ task }) => {
    const Broken = forkPart(TextMorph, withTemplate((html) => html.replace(' whitespace-nowrap', '')));
    catches(task, await check(Broken), /lacks the class whitespace-nowrap/);
  });

  it('catches a broken class binding: a TextMorph that drops the classes of the app', async ({ task }) => {
    const Broken = forkPart(TextMorph, withHost('[class]', "'inline-block [text-decoration-line:inherit]'"));
    catches(task, await check(Broken), /still has the class inline-block/);
  });
});
