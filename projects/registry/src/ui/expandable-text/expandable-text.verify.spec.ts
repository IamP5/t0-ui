// K3 and K4 for expandable-text.
//
// K3 property: for every combination of open, disabled, lines, labels, variant, size and user class,
// each part renders with its role, name, data-slot, the state attributes of that combination and
// every class of the nova style. The trigger says whether the text is open and has one label
// in reach. Harm: a trigger that says "Show more" for text that is open, or a
// screen reader that hears both labels.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a key that does not open the text, or a disabled text
// that opens.
// K4 scope: a closed text, a text that is open at first and a disabled one, between two buttons, in
// jsdom, which has no layout, so every trigger is shown. Not covered: text that fits, the heights, the
// fade and find in page (see verification/motion/expandable-text.test.ts).
import { Collapsible as CollapsiblePrimitive } from '@ui-sdk/angular/collapsible';
import { buttonVariants } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ExpandableText, ExpandableTextContent, ExpandableTextTrigger } from './expandable-text';

const imports = [ExpandableText, ExpandableTextContent, ExpandableTextTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'flex w-full min-w-0 flex-col items-start gap-1';
const CONTENT =
  'w-full min-w-0 mask-size-[100%_100%] mask-no-repeat transition-[mask-size] duration-motion-collapse ease-motion-collapse data-fade:mask-b-from-[calc(100%-1.5lh)] data-open:mask-size-[100%_calc(100%+1.5lh)]';
const flag = (on: boolean) => (on ? '' : null);

const axes = {
  defaultOpen: [false, true],
  disabled: [false, true],
  lines: [undefined, 5],
  labels: [false, true],
  look: [undefined, { variant: 'outline' }, { variant: 'secondary', size: 'sm' }],
  userClass: [undefined, 'gap-4 text-lg'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ defaultOpen, disabled, lines, labels, look, userClass }: Inputs) => `
  <div t0ExpandableText ${attrs({ defaultOpen, disabled, lines, class: userClass })}>
    <p t0ExpandableTextContent ${attrs({ class: userClass })}>The whole text.</p>
    <button t0ExpandableTextTrigger ${attrs({ ...look, ...(labels ? { more: 'Read on', less: 'Stop' } : {}), class: userClass })}></button>
  </div>`;
const parts = ({ defaultOpen: open, disabled, lines, labels, look, userClass }: Inputs): PartContract[] => {
  const [more, less] = labels ? ['Read on', 'Stop'] : ['Show more', 'Show less'];
  const size = look && 'size' in look ? look.size : 'default';
  return [
    {
      part: 'ExpandableText',
      selector: '[t0ExpandableText]',
      slot: 'collapsible',
      attributes: {
        style: `--expandable-text-lines: ${lines ?? 3};`,
        'data-open': flag(open),
        'data-closed': flag(!open),
      },
      classes: override(ROOT, userClass).split(' '),
      absent: userClass ? ['gap-1'] : [],
    },
    {
      part: 'ExpandableTextContent',
      selector: '[data-slot="expandable-text-content"]',
      slot: 'expandable-text-content',
      attributes: { 'data-open': flag(open), 'data-closed': flag(!open), 'data-fade': null },
      classes: override(CONTENT, userClass).split(' '),
    },
    {
      part: 'ExpandableTextTrigger',
      selector: '[data-slot="collapsible-trigger"]',
      role: 'button',
      name: open ? less : more,
      slot: 'collapsible-trigger',
      attributes: {
        type: 'button',
        hidden: null,
        'aria-expanded': String(open),
        'aria-disabled': disabled ? 'true' : null,
        'data-variant': look?.variant ?? null,
        'data-size': look ? size : null,
      },
      classes: override(look ? buttonVariants({ variant: look.variant, size }) : cn(buttonVariants({ variant: 'link', size: null }), 'gap-1'), userClass).split(' '),
      absent: userClass ? ['text-sm'] : [],
    },
  ];
};
const rule = { component: 'expandable-text', axes, template, parts };

describe('ExpandableText rules: K3', () => {
  it('K3: every part holds its contract for every combination of its inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken lines input: an ExpandableText that does not pass it to the styles', async ({ task }) => {
    const Broken = forkPart(ExpandableText, withHost('[style.--expandable-text-lines]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, ExpandableText, Broken) }), /ExpandableText \[.*style is /);
  });

  it('catches a broken label: an ExpandableTextTrigger whose two labels are both in reach', async ({ task }) => {
    const Broken = forkPart(ExpandableTextTrigger, withTemplate((template) => template!.replaceAll(/\[attr\.(inert|aria-hidden)\]="[^"]*"/g, '')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, ExpandableTextTrigger, Broken) }), /ExpandableTextTrigger \[.*Show more/);
  });

  it('catches a broken class binding: an ExpandableTextContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ExpandableTextContent, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, ExpandableTextContent, Broken) }), /lacks the class mask-no-repeat/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const TEXTS = ['first', 'second', 'third'] as const;
type Text = (typeof TEXTS)[number];
const fixture = `
  <button>Before</button>
  ${[['first', ''], ['second', 'defaultOpen'], ['third', 'disabled']]
    .map(
      ([name, attributes]) => `
  <div t0ExpandableText ${attributes}>
    <p t0ExpandableTextContent>The ${name} text.</p>
    <button t0ExpandableTextTrigger more="Open ${name}" less="Close ${name}" data-text="${name}"></button>
  </div>`,
    )
    .join('')}
  <button>After</button>`;
const trigger = (name: Text) => (body: HTMLElement) => body.querySelector(`[data-text="${name}"]`);

// The reference model, from the WAI-ARIA disclosure pattern. Enter, Space and a press on a trigger
// turn its text over. A disabled trigger takes focus, as every ui-sdk trigger does, and turns nothing.
interface State {
  readonly open: Readonly<Record<Text, boolean>>;
  readonly focus: string;
}
const STOPS = ['Before', 'first', 'second', 'third', 'After'];
const turn = (state: State, name: string): State =>
  name === 'first' || name === 'second' ? { open: { ...state.open, [name]: !state.open[name] }, focus: name } : state;
const model: Model<State> = {
  initial: { open: { first: false, second: true, third: false }, focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const by = step === 'press Tab' ? 1 : -1;
      const focus = state.focus === 'page' ? (by === 1 ? STOPS[0]! : STOPS.at(-1)!) : (STOPS[STOPS.indexOf(state.focus) + by] ?? 'page');
      return { ...state, focus };
    }
    if (step === 'press Enter' || step === 'press Space') return turn(state, state.focus);
    if (step === 'click third') return { ...state, focus: 'third' };
    return turn(state, step.replace('click ', ''));
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement!;
    const open = Object.fromEntries(
      TEXTS.map((name) => {
        const button = trigger(name)(body)!;
        const content = button.parentElement!.querySelector('[t0ExpandableTextContent]')!;
        const says = [button.getAttribute('aria-expanded') === 'true', content.hasAttribute('data-open'), button.querySelector('span > span:not([inert])')!.textContent!.startsWith('Close')];
        if (new Set(says).size > 1) throw new Error(`${name}: the trigger, the content and the label disagree: ${says.join()}`);
        return [name, says[0]!];
      }),
    ) as Record<Text, boolean>;
    return { open, focus: active === body ? 'page' : (active.getAttribute('data-text') ?? active.textContent!.trim()) };
  },
};
const exploration = (withParts: readonly unknown[]) => ({
  component: 'expandable-text',
  mount: () => mount(fixture, withParts),
  start: [press('Tab')],
  steps: [press('Tab'), press('Shift+Tab'), press('Enter'), press('Space'), ...TEXTS.map((name) => click(name, trigger(name)))],
  model,
  invariants: COMMON,
});

describe('ExpandableText rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken disabled input: an ExpandableText that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(ExpandableText, withoutInput(CollapsiblePrimitive, 'disabled'));
    catches(task, await explore(exploration(swap(imports, ExpandableText, Broken))), /reference model: the model expects/);
  });
});
