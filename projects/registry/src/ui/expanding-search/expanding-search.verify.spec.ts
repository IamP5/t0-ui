// K3 and K4 for expanding-search.
//
// K3 property: for every combination of open, disabled and user class, each part renders with its
// role, name, data-slot, the state attributes of that combination and every class of the nova style.
// The input is inert exactly while the search is closed, and the button exactly while it is open.
// Harm: an input a keyboard reaches while nobody can see it, or an icon that is read twice.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a search that closes over text somebody typed, text
// that is kept where nobody sees it, or focus that falls to the page when a part goes out.
// K4 scope: one search between two buttons, in jsdom. Typing is one step that replaces the text. Not
// covered: an app that owns `open`, forms and canceled changes (see expanding-search.spec.ts), and
// the real `inert`, the width and a press that lasts (see verification/motion/expanding-search.test.ts).
import { buttonVariants } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger } from './expanding-search';

const imports = [ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'border-input dark:bg-input/30 has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:border-ring has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/20 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:border-destructive dark:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/40 has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/50 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/80 h-8 rounded-lg border transition-colors in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50 has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:ring-3 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-3 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5 data-closed:has-[button:focus-visible]:border-ring data-closed:has-[button:focus-visible]:ring-3 data-closed:has-[button:focus-visible]:ring-ring/50 flex w-fit max-w-full min-w-0 items-center duration-motion-effects ease-motion-effects outline-none has-[[aria-expanded=false][data-disabled]]:opacity-50';
const INPUT = override(inputClasses, 'rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent w-56 ps-0 [&::-webkit-search-cancel-button]:hidden');
const TRIGGER = override(buttonVariants({ variant: 'ghost', size: 'icon' }), '-m-px inert:text-muted-foreground focus-visible:border-transparent focus-visible:ring-0 data-disabled:opacity-100');
const flag = (on: boolean) => (on ? '' : null);

const axes = {
  defaultOpen: [false, true],
  disabled: [false, true],
  rootClass: [undefined, 'w-60 ms-auto'],
  triggerClass: [undefined, 'size-12'],
  inputClass: [undefined, 'w-screen text-lg'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ defaultOpen, disabled, rootClass, triggerClass, inputClass }: Inputs) => `
  <div t0ExpandingSearch aria-label="Search" ${attrs({ defaultOpen, class: rootClass })}>
    <button t0ExpandingSearchTrigger ${attrs({ disabled, class: triggerClass })}></button>
    <input t0ExpandingSearchInput ${attrs({ class: inputClass })} />
  </div>`;
const parts = ({ defaultOpen: open, disabled, rootClass, triggerClass, inputClass }: Inputs): PartContract[] => [
  {
    part: 'ExpandingSearch',
    selector: '[t0ExpandingSearch]',
    role: 'search',
    name: 'Search',
    slot: 'expanding-search',
    attributes: { 'data-open': flag(open), 'data-closed': flag(!open) },
    classes: override(ROOT, rootClass).split(' '),
    absent: rootClass ? ['w-fit'] : [],
  },
  {
    part: 'ExpandingSearch grid',
    selector: '[t0ExpandingSearch] > .motion-morph',
    classes: ['justify-start', open ? 'grid-cols-[auto_1fr]' : 'grid-cols-[auto_0fr]'],
    absent: [open ? 'grid-cols-[auto_0fr]' : 'grid-cols-[auto_1fr]'],
  },
  {
    part: 'ExpandingSearch field',
    selector: '[t0ExpandingSearch] > .motion-morph > :last-child',
    attributes: { inert: flag(!open), 'aria-hidden': open ? null : 'true' },
  },
  {
    part: 'ExpandingSearchTrigger',
    selector: '[t0ExpandingSearchTrigger]',
    ...(open ? {} : { role: 'button', name: 'Search' }),
    slot: 'button',
    attributes: {
      type: 'button',
      inert: flag(open),
      'aria-hidden': open ? 'true' : null,
      'aria-expanded': open ? null : 'false',
      disabled: flag(disabled),
      'data-disabled': flag(disabled),
    },
    classes: override(TRIGGER, triggerClass).split(' '),
    absent: triggerClass ? ['size-8'] : [],
  },
  {
    part: 'ExpandingSearchInput',
    selector: '[t0ExpandingSearchInput]',
    ...(open ? { role: 'textbox', name: 'Search' } : {}),
    slot: 'input',
    classes: override(INPUT, inputClass).split(' '),
    absent: inputClass ? ['w-56'] : [],
  },
];
const rule = { component: 'expanding-search', axes, template, parts };

describe('ExpandingSearch rules: K3', () => {
  it('K3: every part holds its contract for every combination of open, disabled and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken swap: an ExpandingSearch whose input is never inert', async ({ task }) => {
    const Broken = forkPart(ExpandingSearch, withTemplate((template) => template!.replace(`[attr.inert]="state().open ? null : ''"`, '')));
    const result = await checkVariants({ ...rule, imports: swap(imports, ExpandingSearch, Broken) });
    catches(task, result, /ExpandingSearch field \[.*defaultOpen=false, .*inert is null, expected ""/);
  });

  it('catches a broken class binding: an ExpandingSearchTrigger that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ExpandingSearchTrigger, withHost('[class]', undefined));
    const result = await checkVariants({ ...rule, imports: swap(imports, ExpandingSearchTrigger, Broken) });
    catches(task, result, /ExpandingSearchTrigger \[.*lacks the class -m-px/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const TYPED = 'b';
const fixture = `
  <button>Before</button>
  <div t0ExpandingSearch aria-label="Search">
    <button t0ExpandingSearchTrigger></button>
    <input t0ExpandingSearchInput />
  </div>
  <button>After</button>`;

type Focus = 'page' | 'Before' | 'icon' | 'input' | 'After';
interface State {
  readonly open: boolean;
  readonly text: string;
  readonly focus: Focus;
}

const searchOf = (body: HTMLElement) => body.querySelector('[t0ExpandingSearch]')!;
const iconOf = (body: HTMLElement) => body.querySelector('[t0ExpandingSearchTrigger]');
const inputOf = (body: HTMLElement) => body.querySelector('input')!;
const button = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find(({ textContent }) => textContent === name) ?? null;

/** Replaces the text, so the search ends: each key would be a new state. */
const type: Step = {
  name: 'type',
  enabled: (body) => body.ownerDocument.activeElement === inputOf(body),
  run: async (user, body) => {
    inputOf(body).select();
    await user.keyboard(TYPED);
  },
};
const empty: Step = { name: 'empty', enabled: type.enabled!, run: (user, body) => user.clear(inputOf(body)) };
/** jsdom tabs into an inert part, which a browser passes over. */
const tab = (key: 'Tab' | 'Shift+Tab'): Step => ({
  name: `press ${key}`,
  run: async (user, body) => {
    do await user.tab({ shift: key === 'Shift+Tab' });
    while (body.ownerDocument.activeElement!.closest('[inert]'));
  },
});
const steps: readonly Step[] = [tab('Tab'), tab('Shift+Tab'), press('Enter'), press('Escape'), type, empty, click('icon', iconOf), click('After', button('After'))];

// The reference model. The button opens the search and gives focus to the input. Escape in the input
// closes the search, empties it and returns focus. Focus that leaves an empty search closes it too.
const moveTo = (state: State, focus: Focus): State => ({ ...state, open: state.open && !(state.focus === 'input' && focus !== 'input' && !state.text), focus });
const model: Model<State> = {
  initial: { open: false, text: '', focus: 'Before' },
  next(state, step) {
    const opened: State = { ...state, open: true, focus: 'input' };
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const order: Focus[] = ['Before', state.open ? 'input' : 'icon', 'After'];
      const by = step === 'press Tab' ? 1 : -1;
      if (state.focus === 'page') return moveTo(state, by === 1 ? 'Before' : 'After');
      return moveTo(state, order[order.indexOf(state.focus) + by] ?? 'page');
    }
    if (step === 'press Enter') return state.focus === 'icon' ? opened : state;
    if (step === 'press Escape') return state.focus === 'input' ? { open: false, text: '', focus: 'icon' } : state;
    if (step === 'type') return { ...state, text: TYPED };
    if (step === 'empty') return { ...state, text: '' };
    if (step === 'click After') return moveTo(state, 'After');
    return opened;
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const focus = active === iconOf(body) ? 'icon' : active === inputOf(body) ? 'input' : active === body ? 'page' : (active!.textContent as Focus);
    return { open: searchOf(body).hasAttribute('data-open'), text: inputOf(body).value, focus };
  },
};

const onePartInReach: Invariant = {
  name: 'the button is in reach while the search is closed, and the input while it is open',
  check: ({ body }) => {
    const open = searchOf(body).hasAttribute('data-open');
    for (const [part, element, reached] of [['button', iconOf(body)!, !open], ['input', inputOf(body), open]] as const) {
      if (isHidden(element) === reached) return `the search is ${open ? 'open' : 'closed'} and its ${part} is ${reached ? 'hidden' : 'in reach'}`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'expanding-search',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps,
  model,
  invariants: [...COMMON, onePartInReach],
});

describe('ExpandingSearch rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken close: an ExpandingSearch that does not hear focus leave', async ({ task }) => {
    const Broken = forkPart(ExpandingSearch, withHost('(focusout)', undefined));
    catches(task, await explore(exploration(swap(imports, ExpandingSearch, Broken))), /open/);
  });
});
