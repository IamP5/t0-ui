// K3 and K4 for split-button.
//
// K3 property: for every combination of variant, size, disabled, the two names and the user class,
// the group, its action, the line and the chevron have their roles, names, data-slot, attributes and
// classes: both halves draw the variant, the action the size and the chevron the square of that size.
// Harm: a chevron with no name, a half that draws as another variant, or a pill of two heights.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the menu invariants hold in each. Harm: a menu a keyboard cannot open or leave, focus lost
// when it closes, or a label that does not follow the alternative chosen.
// K4 scope: one split button between two other buttons, whose menu chooses between two labels, in
// jsdom. Not covered: the sheet and the highlight, which split-button.spec.ts has, the menu itself,
// which dropdown-menu.verify.spec.ts explores, and the press of the pill and the turn of the chevron as
// they are drawn, which verification/motion/split-button.test.ts measures.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { MenuTrigger as MenuTriggerPrimitive } from '@ui-sdk/angular/menu';
import { buttonGroupVariants } from '@/components/ui/button-group/button-group';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { cn, override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { isHidden, MENU } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from './split-button';

const imports = [Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, SplitButton, SplitButtonAction, SplitButtonTrigger];
const PRESS = 'motion-press not-has-[>[data-slot=button]:active]:[--motion-press-scale:1] *:[--motion-press-scale:1]';
const SQUARE: Readonly<Record<ButtonSize, ButtonSize>> = {
  default: 'icon',
  xs: 'icon-xs',
  sm: 'icon-sm',
  lg: 'icon-lg',
  icon: 'icon',
  'icon-xs': 'icon-xs',
  'icon-sm': 'icon-sm',
  'icon-lg': 'icon-lg',
};

// ---- K3 ----------------------------------------------------------------------------------

const looks = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  userClass: [undefined, 'w-full'],
} as const;
const states = {
  label: [undefined, 'Squash and merge'],
  chevron: [undefined, 'Merge options'],
  disabled: [false, true],
} as const;
type Inputs = Partial<Combination<typeof looks> & Combination<typeof states>>;
const template = ({ variant, size, userClass, label, chevron, disabled }: Inputs) => `
  <div t0SplitButton aria-label="Merge" ${attrs({ variant, size, class: userClass })}>
    <button t0SplitButtonAction ${attrs({ label, disabled })}>${label ? '' : 'Merge'}</button>
    <ng-container t0Menu>
      <button t0SplitButtonTrigger ${attrs({ 'aria-label': chevron, disabled })}></button>
      <div t0MenuContent><div t0MenuItem value="draft">Draft</div></div>
    </ng-container>
  </div>`;
const parts = ({ variant = 'default', size = 'default', userClass, label, chevron, disabled = false }: Inputs): PartContract[] => [
  {
    part: 'SplitButton',
    selector: '[t0SplitButton]',
    role: 'group',
    name: 'Merge',
    slot: 'split-button',
    attributes: { 'data-orientation': 'horizontal' },
    classes: override(cn(buttonGroupVariants(), PRESS), userClass).split(' '),
  },
  {
    part: 'SplitButtonAction',
    selector: '[t0SplitButton] > [t0SplitButtonAction]',
    role: 'button',
    name: label ?? 'Merge',
    slot: 'button',
    attributes: { 'data-variant': variant, 'data-size': size, 'data-disabled': disabled ? '' : null, type: 'button' },
    classes: override(buttonVariants({ variant, size }), '').split(' '),
  },
  { part: 'SplitButton, the label', selector: '[t0SplitButtonAction] [t0ActionSwapItem]', count: label ? 1 : 0 },
  { part: 'SplitButton, the line', selector: '[t0SplitButton] > [data-slot="separator"]', attributes: { 'data-orientation': 'vertical' } },
  {
    part: 'SplitButtonTrigger',
    selector: '[t0SplitButton] > [t0SplitButtonTrigger]',
    role: 'button',
    name: chevron ?? 'More actions',
    slot: 'menu-trigger',
    attributes: {
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      'aria-label': chevron ?? 'More actions',
      'data-variant': variant,
      'data-size': SQUARE[size],
      'data-disabled': disabled ? '' : null,
    },
    classes: override(buttonVariants({ variant, size: SQUARE[size] }), '').split(' '),
  },
  { part: 'SplitButtonTrigger, the chevron', selector: '[t0SplitButtonTrigger] > svg.lucide-chevron-down', attributes: { 'aria-hidden': 'true' } },
];
const check = (parts_: readonly unknown[], axes: object) =>
  checkVariants({ component: 'split-button', axes: axes as typeof looks, imports: [...parts_], template, parts });

describe('SplitButton rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: holds its contract for every combination of look', async ({ task }) => {
    holds(task, await check(imports, looks));
  });

  it('K3: holds its contract for every combination of state', async ({ task }) => {
    holds(task, await check(imports, { size: looks.size, ...states }));
  });

  it('catches a broken name: a chevron that does not bind its aria-label', async ({ task }) => {
    const Broken = forkPart(SplitButtonTrigger, withHost('[attr.aria-label]', undefined));
    catches(task, await check(swap(imports, SplitButtonTrigger, Broken), { size: looks.size, ...states }), /SplitButtonTrigger \[.*aria-label is null, expected "(More actions|Merge options)"/);
  });

  it('catches a broken size: a chevron that takes the size of the action', async ({ task }) => {
    const Broken = forkPart(SplitButtonTrigger, withHost('[attr.data-size]', 'root.size()'));
    catches(task, await check(swap(imports, SplitButtonTrigger, Broken), looks), /SplitButtonTrigger \[.*size=sm.*data-size is "sm", expected "icon-sm"/);
  });

  it('catches a broken disabled input: an action that does not forward it to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(SplitButtonAction, withoutInput(ButtonPrimitive, 'disabled'));
    catches(task, await check(swap(imports, SplitButtonAction, Broken), { size: looks.size, ...states }), /disabled=true.*data-disabled is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0SplitButton aria-label="Merge">
    <button t0SplitButtonAction [label]="method" (action)="0"></button>
    <ng-container t0Menu>
      <button t0SplitButtonTrigger aria-label="Merge options"></button>
      <div t0MenuContent>
        <div t0MenuRadioGroup [(value)]="method">
          <div t0MenuRadioItem value="Squash" closeOnSelect>Squash</div>
          <div t0MenuRadioItem value="Rebase" closeOnSelect>Rebase</div>
        </div>
      </div>
    </ng-container>
  </div>
  <button>After</button>`;

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const shownMenu = (body: HTMLElement) => {
  const menu = body.querySelector('[data-slot="menu-content"]');
  return menu && !isHidden(menu) ? menu : null;
};
const action = (body: HTMLElement) => body.querySelector('[t0SplitButtonAction]');
const trigger = (body: HTMLElement) => body.querySelector('[t0SplitButtonTrigger]');
const item = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('[role="menuitemradio"]')].find((element) => labelOf(element) === name);

// The reference model, from the WAI-ARIA menu button pattern and ui-sdk's menu docs. The action is a
// plain button. The chevron opens the menu with Enter, Space and ArrowDown on its first item, with
// ArrowUp on its last, and with a click on the menu itself. Arrows wrap. A radio item with
// closeOnSelect chooses its label, closes the menu and gives focus back to the chevron, as Escape and a
// press of the chevron do. Tab closes the menu and moves on from the chevron, Shift+Tab back to the
// action. A press elsewhere, the action included, closes it, and where focus lands then is the
// browser's: jsdom puts it on the page.
const PAGE = ['Before', 'action', 'trigger', 'After'] as const;
const ITEMS = ['Squash', 'Rebase'] as const;
type Item = (typeof ITEMS)[number];
type Focus = 'page' | 'menu' | (typeof PAGE)[number] | Item;
interface State {
  readonly open: boolean;
  readonly focus: Focus;
  readonly label: Item;
}
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  const at = (PAGE as readonly Focus[]).indexOf(focus);
  if (at === -1) return by === 1 ? PAGE[0] : PAGE.at(-1)!;
  return PAGE[at + by] ?? 'page';
};
const MOVES: Readonly<Record<string, (at: number) => number>> = {
  'press ArrowDown': (at) => (at + 1) % ITEMS.length,
  'press ArrowUp': (at) => (at === -1 ? ITEMS.length - 1 : (at - 1 + ITEMS.length) % ITEMS.length),
};

const model: Model<State> = {
  initial: { open: false, focus: 'page', label: 'Squash' },
  next(state, step) {
    const closed = (focus: Focus, label = state.label): State => ({ open: false, focus, label });
    const activates = step === 'press Enter' || step === 'press Space';
    if (step === 'click outside') return closed('page');
    if (step === 'click the action') return closed(state.open ? 'page' : 'action');
    if (!state.open) {
      if (step === 'click the chevron') return { ...state, open: true, focus: 'menu' };
      if (step === 'press Tab') return closed(tabOnPage(state.focus, 1));
      if (step === 'press Shift+Tab') return closed(tabOnPage(state.focus, -1));
      if (state.focus !== 'trigger') return state;
      if (activates || step === 'press ArrowDown') return { ...state, open: true, focus: ITEMS[0] };
      if (step === 'press ArrowUp') return { ...state, open: true, focus: ITEMS.at(-1)! };
      return state;
    }
    if (step === 'press Tab') return closed('After');
    if (step === 'press Shift+Tab') return closed('action');
    if (step === 'click the chevron' || step === 'press Escape') return closed('trigger');
    for (const name of ITEMS) if (step === `click ${name}`) return closed('trigger', name);
    if (activates && (ITEMS as readonly Focus[]).includes(state.focus)) return closed('trigger', state.focus as Item);
    const move = MOVES[step];
    if (move) return { ...state, focus: ITEMS[move((ITEMS as readonly Focus[]).indexOf(state.focus))]! };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus: Focus =
      !active || active === body
        ? 'page'
        : active === action(body)
          ? 'action'
          : active === trigger(body)
            ? 'trigger'
            : active.getAttribute('role') === 'menu'
              ? 'menu'
              : (labelOf(active) as Focus);
    return {
      open: !!shownMenu(body),
      focus,
      label: labelOf(action(body)!.querySelector('[t0ActionSwapItem]:not([inert])')!) as Item,
    };
  },
};

const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('ArrowDown'),
  press('ArrowUp'),
  click('the action', action),
  click('the chevron', trigger),
  ...ITEMS.map((name) => click(name, item(name))),
  clickOutside(),
];
const search = (parts_: readonly unknown[]) =>
  explore<State>({
    component: 'split-button',
    mount: () => mount(fixture, parts_, { method: 'Squash' }),
    steps,
    model,
    invariants: MENU,
  });

describe('SplitButton rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the menu invariants', async ({ task }) => {
    const result = await search(imports);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  it('catches a broken chevron: one that does not compose the ui-sdk MenuTrigger', async ({ task }) => {
    const Broken = forkPart(SplitButtonTrigger, withoutHostDirective(MenuTriggerPrimitive));
    catches(task, await search(swap(imports, SplitButtonTrigger, Broken)), /reference model: the model expects \{"open":true/);
  });

  it('catches a broken label: an action that keeps the label it had', async ({ task }) => {
    const Broken = forkPart(SplitButtonAction, withTemplate((text) => text.replace('[value]="value"', '[value]="labels()[0]!"')));
    catches(task, await search(swap(imports, SplitButtonAction, Broken)), /reference model: the model expects \{"open":false,"focus":"trigger","label":"Rebase"/);
  });
});
