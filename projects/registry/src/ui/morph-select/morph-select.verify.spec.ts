// K3 and K4 for morph-select.
//
// K3 property: for every combination of `align`, a chosen value and a user class, closed and open, the
// list, its surface, the two copies of the trigger and the highlight have their role, name, data-slot,
// attributes and classes. Harm: a list with no name, a copy of the trigger that assistive tech reads as
// a second select, or a surface the menu color of the theme does not reach.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot reach an
// option, a disabled option gets chosen, focus lands in the copy of the trigger, or it is lost when
// the list closes.
// K4 scope: one single-value select with three options, the middle one disabled, between two
// buttons, in jsdom. Not covered: typing a character, `multiple` and `virtualFocus`, which
// morph-select.spec.ts covers, and the motion, the sheet and a press and drag, which
// verification/motion/morph-select.test.ts does.
import { SelectItem as SelectItemPrimitive } from '@ui-sdk/angular/select';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { MorphSelectContent } from './morph-select';

const imports = [MorphSelectContent, Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue];

const options = `
  <div t0SelectGroup>
    <div t0SelectGroupLabel>Fruits</div>
    <div t0SelectItem value="apple">Apple</div>
    <div t0SelectItem value="banana" disabled>Banana</div>
    <div t0SelectItem value="cherry">Cherry</div>
  </div>`;

// The K4 search replays every path from a fresh mount, so those tests get more than the default
// five seconds.
const SLOW = scaled(30_000);

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  open: [false, true],
  align: [undefined, 'start', 'center', 'end'],
  defaultValue: [undefined, 'cherry'],
  userClass: [undefined, 'w-72'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ open, align, defaultValue, userClass }: Inputs) => `
  <ng-container t0Select ${attrs({ defaultOpen: open, defaultValue })}>
    <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
    <div t0MorphSelectContent ${attrs({ align, class: userClass })}>${options}</div>
  </ng-container>`;
const parts = ({ open, align, userClass }: Inputs): PartContract[] => [
  {
    part: 'MorphSelectContent',
    selector: '[t0MorphSelectContent]',
    ...(open ? { role: 'listbox', name: 'Fruit' } : {}),
    slot: 'select-content',
    attributes: { align: null, ...(open ? { 'data-align': align ?? 'start' } : {}) },
    classes: ['group/morph-select', 'motion-presence', 'motion-fade', '[--motion-fade-from:var(--motion-movement)]', 'pointer-events-none', 'overflow-visible', 'bg-transparent', userClass ?? 'w-max'],
    absent: userClass ? ['w-max'] : [],
  },
  {
    part: 'the surface',
    selector: '[data-slot="select-content"] > [data-slot="morph-select-surface"]',
    classes: ['cn-menu-target', 'cn-menu-translucent', 'bg-popover', 'text-popover-foreground', 'rounded-lg', 'shadow-md', 'ring-1', 'overflow-clip', 'isolate'],
    absent: ['motion-presence', 'min-w-36'],
  },
  { part: 'the box of the trigger', selector: '[data-slot="morph-select-plate"]', attributes: { 'aria-hidden': 'true', inert: '' }, classes: ['-z-1', 'absolute', 'inset-0'] },
  { part: 'the row of the trigger', selector: '[data-slot="morph-select-lid"]', attributes: { 'aria-hidden': 'true', inert: '' }, classes: ['h-(--anchor-height)', 'shrink-0'] },
  {
    part: 'the list',
    selector: '[data-slot="morph-select-surface"] > [data-slot="morph-select-list"]',
    classes: ['pointer-events-auto', 'overflow-y-auto', 'max-h-(--morph-select-room)', 'overscroll-contain'],
  },
  {
    part: 'the highlight',
    selector: '[data-slot="morph-select-list"] > [data-slot="select-highlight-item"]',
    attributes: { 'aria-hidden': 'true' },
    classes: ['-z-1', 'bg-accent'],
  },
  { part: 'the options', selector: '[data-slot="morph-select-list"] [role="option"]', count: 3 },
];
const check = (list: readonly unknown[]) => checkVariants({ component: 'morph-select', axes, imports: list, template, parts });

describe('MorphSelect rules: K3', () => {
  it('K3: the list, its surface and its copies of the trigger hold their contract', async ({ task }) => {
    holds(task, await check(imports));
  });

  it('catches a broken copy: one that assistive tech reads', async ({ task }) => {
    const Broken = forkPart(MorphSelectContent, withTemplate((text) => text.replaceAll('aria-hidden="true" ', '')));
    catches(task, await check(swap(imports, MorphSelectContent, Broken)), /the row of the trigger \[.*aria-hidden is null, expected "true"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Select placeholder="Select a fruit">
    <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
    <div t0MorphSelectContent>${options}</div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const list = (body: HTMLElement) => body.querySelector('[data-slot="select-content"]');
const isOpen = (body: HTMLElement) => {
  const content = list(body);
  return !!content && !isHidden(content);
};
const trigger = (body: HTMLElement) => body.querySelector('[data-slot="select-trigger"]');
const option = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[role="option"]')].find((element) => labelOf(element) === name);

const steps = [
  press('Enter'),
  press('Space'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  click('the trigger', trigger),
  click('Apple', option('Apple')),
  // A disabled option has `data-disabled:pointer-events-none`, so a pointer cannot press it. jsdom has
  // no CSS, so the step is left out while the option says it is disabled.
  click('Banana', (body) => {
    const banana = option('Banana')(body);
    return banana?.hasAttribute('data-disabled') ? null : banana;
  }),
  click('Cherry', option('Cherry')),
  clickOutside(),
];

// The reference model is that of select.verify.spec.ts, where each step has its reason. Closed, the
// trigger opens the list with Enter, Space, an arrow, Home, End or a click, and focus goes to an option.
// Open, the keys move over the enabled options. A choice and Escape put focus back on the trigger. Tab
// and a press outside close the list, and focus goes where they take it.
type Value = null | 'Apple' | 'Cherry';
type Focus = 'page' | 'Before' | 'Fruit' | 'After' | 'Apple' | 'Cherry';
interface State {
  readonly open: boolean;
  readonly value: Value;
  readonly focus: Focus;
}
const PAGE_ORDER: readonly Focus[] = ['Before', 'Fruit', 'After'];
const ENABLED: readonly ('Apple' | 'Cherry')[] = ['Apple', 'Cherry'];
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? PAGE_ORDER[0]! : PAGE_ORDER.at(-1)!;
  return PAGE_ORDER[PAGE_ORDER.indexOf(focus) + by] ?? 'page';
};
const opened = (value: Value, focus: Focus = value ?? ENABLED[0]!): State => ({ open: true, value, focus });
const closed = (value: Value, focus: Focus = 'Fruit'): State => ({ open: false, value, focus });
const move = (focus: Focus, by: 1 | -1): Focus =>
  ENABLED[(ENABLED.indexOf(focus as 'Apple') + by + ENABLED.length) % ENABLED.length]!;

const model: Model<State> = {
  initial: closed(null),
  next(state, step) {
    const { open, value, focus } = state;
    if (!open) {
      if (step === 'click the trigger') return opened(value);
      if (step === 'click outside') return closed(value, 'page');
      if (step === 'press Tab') return closed(value, tabOnPage(focus, 1));
      if (step === 'press Shift+Tab') return closed(value, tabOnPage(focus, -1));
      if (focus !== 'Fruit') return state;
      if (['press Enter', 'press Space', 'press ArrowDown', 'press ArrowUp'].includes(step)) return opened(value);
      if (step === 'press Home') return opened(value, ENABLED[0]);
      if (step === 'press End') return opened(value, ENABLED.at(-1));
      return state;
    }
    switch (step) {
      case 'press ArrowDown':
        return opened(value, move(focus, 1));
      case 'press ArrowUp':
        return opened(value, move(focus, -1));
      case 'press Home':
        return opened(value, ENABLED[0]);
      case 'press End':
        return opened(value, ENABLED.at(-1));
      case 'press Enter':
      case 'press Space':
        return closed(focus as Value);
      case 'click Apple':
        return closed('Apple');
      case 'click Cherry':
        return closed('Cherry');
      // A disabled option cannot be chosen, and pressing it does not close the list.
      case 'click Banana':
        return state;
      // Tab leaves the list: it closes, nothing is chosen, and focus moves on from the trigger.
      case 'press Tab':
        return closed(value, 'After');
      case 'press Shift+Tab':
        return closed(value, 'Before');
      // An outside press closes the list and leaves focus where the press landed.
      case 'click outside':
        return closed(value, 'page');
      default:
        return closed(value);
    }
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const shown = trigger(body)?.querySelector('[data-slot="select-value"]')?.textContent?.trim();
    return {
      open: isOpen(body),
      value: shown === 'Select a fruit' ? null : (shown as Value),
      focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
    };
  },
};

const openListHoldsFocus: Invariant = {
  name: 'an open list holds focus on an enabled option',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const active = body.ownerDocument.activeElement;
    return active?.getAttribute('role') === 'option' && !active.hasAttribute('aria-disabled')
      ? undefined
      : `the list is open and focus is on ${active ? labelOf(active) || active.tagName.toLowerCase() : 'nothing'}`;
  },
};

const oneOptionIsSelected: Invariant = {
  name: 'the option the trigger shows is the one selected option',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const shown = trigger(body)?.querySelector('[data-slot="select-value"]')?.textContent?.trim();
    const selected = [...body.querySelectorAll('[role="option"][aria-selected="true"]')].map(labelOf);
    const expected = shown === 'Select a fruit' ? [] : [shown];
    return JSON.stringify(selected) === JSON.stringify(expected)
      ? undefined
      : `the trigger shows "${shown}" and the selected options are [${selected.join(', ')}]`;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'morph-select',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openListHoldsFocus, oneOptionIsSelected],
});

describe('MorphSelect rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  }, SLOW);

  it('catches a broken disabled option: a SelectItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(SelectItem, withoutInput(SelectItemPrimitive, 'disabled'));
    const result = await explore(exploration(swap(imports, SelectItem, Broken)));
    catches(task, result, /reference model: the model expects [\s\S]*click Banana$/);
  }, SLOW);
});
