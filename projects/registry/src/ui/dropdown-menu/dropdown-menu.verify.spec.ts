// K3 and K4 for dropdown-menu.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a destructive item that draws as a plain one, an
// inset row that does not line up, a checkbox item that does not say it is checked.
//
// K3 also holds the marks of a MenuHighlight: the row with the focus is `data-highlight-target`, its menu
// is `data-highlight`, and a menu without a highlight has neither. Harm: a focused row with no background,
// or with two. Where the highlight is drawn is in `verification/motion/dropdown-menu.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot open the
// menu or its submenu, runs a disabled item, or loses focus when a menu closes.
// K4 scope: one menu with a plain item, a checkbox item, a submenu of one item and a disabled
// item, in jsdom. Not covered: radio items (K3 checks their checked state), typeahead, hover and
// its delay, `modal` other than the default, a controlled `open`, the sheet presentation, and a
// press on the trigger or a parent item while the submenu is open. That last press is left out
// because ui-sdk gets it wrong: see `the known focus loss` at the end of this file.
import {
  MenuItem as MenuItemPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
} from '@ui-sdk/angular/menu';
import { settle } from '@ui-sdk/core/testing';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { HighlightItem } from '@/lib/highlight';
import { override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model, type Step } from '../../../testing/explore';
import { aKeyThatClosesAMenuReturnsFocus, focusStaysInTheOpenMenu, isHidden, MENU } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  type MenuItemVariant,
} from './dropdown-menu';

const imports = [
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

// Each content part renders in place, right after its trigger.
const SUB_TRIGGER = '[role="menuitem"][data-slot="menu-trigger"]';
const ROOT_CONTENT = 'button[data-slot="menu-trigger"] + [data-slot="menu-content"]';
const SUB_CONTENT = `${SUB_TRIGGER} + [data-slot="menu-content"]`;
const present = (on: boolean | undefined) => (on ? '' : null);
/** What each row writes for a MenuHighlight behind it, and what it writes only in a menu that has one. */
const HIGHLIGHTED = ['data-highlight-target:bg-transparent!'];
const FADE = ['transition-[color]', 'duration-motion-moderate', 'ease-motion-in-out'];
const FADE_ROW = [...FADE, 'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit'];
/** A check that was set when the row was made is drawn at once. */
const WIPE = ['motion-wipe', 'data-starting-style:opacity-100!', 'data-starting-style:[clip-path:none]!'];

// MenuItem. `destructive` is ui-sdk's input, and it asks for the same look as the variant.
const itemAxes = {
  variant: [undefined, ...allOf<MenuItemVariant>()(['default', 'destructive'])],
  destructive: [undefined, true],
  inset: [undefined, true],
  disabled: [undefined, true],
  userClass: [undefined, 'px-3'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ variant, destructive, inset, disabled, userClass }: ItemInputs) => `
  <ng-container t0Menu [defaultOpen]="true">
    <button t0MenuTrigger>Edit</button>
    <div t0MenuContent>
      <div t0MenuItem value="delete" ${attrs({ variant, destructive, inset, disabled, class: userClass })}>Delete</div>
    </div>
  </ng-container>`;
const itemParts = ({ variant, destructive, inset, disabled, userClass }: ItemInputs): PartContract[] => [
  {
    part: 'MenuItem',
    selector: '[data-slot="menu-item"]',
    role: 'menuitem',
    name: 'Delete',
    slot: 'menu-item',
    attributes: {
      'data-variant': variant === 'destructive' || destructive ? 'destructive' : 'default',
      'data-inset': present(inset),
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': present(disabled),
    },
    classes: ['group/dropdown-menu-item', ...HIGHLIGHTED, 'data-[variant=destructive]:text-destructive', ...(userClass ? [userClass] : ['px-1.5', 'data-inset:ps-7'])],
    absent: userClass ? ['px-1.5', 'data-inset:ps-7'] : [],
  },
];

// Every part of an open menu. `inset` goes on each part that takes it. The menu is opened with a
// click, because the menu pattern asks that opening moves focus into the menu.
const menuAxes = {
  inset: [undefined, true],
  checked: [undefined, true],
  indent: ['spaces', 'tabs'],
  userClass: [undefined, 'p-2'],
} as const;
type MenuInputs = Combination<typeof menuAxes>;
const openWithAClick = async ({ root }: Mounted) => {
  root.querySelector<HTMLElement>('button[data-slot="menu-trigger"]')!.click();
  await settle();
};
const menuTemplate = ({ inset, checked, indent, userClass }: MenuInputs) => `
  <ng-container t0Menu>
    <button t0MenuTrigger>Edit</button>
    <div t0MenuContent ${attrs({ class: userClass })}>
      <div t0MenuGroup>
        <div t0MenuGroupLabel ${attrs({ inset })}>History</div>
        <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
      </div>
      <div t0MenuSeparator></div>
      <div t0MenuCheckboxItem value="wrap" ${attrs({ inset, defaultChecked: checked })}>Word wrap</div>
      <div t0MenuRadioGroup defaultValue="${indent}">
        <div t0MenuRadioItem value="spaces" ${attrs({ inset })}>Spaces</div>
        <div t0MenuRadioItem value="tabs" ${attrs({ inset })}>Tabs</div>
      </div>
      <ng-container t0MenuSub>
        <div t0MenuSubTrigger ${attrs({ inset })}>Find</div>
        <div t0MenuSubContent><div t0MenuItem value="replace">Replace</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const menuParts = ({ inset, checked, indent, userClass }: MenuInputs): PartContract[] => {
  const insetOf = { 'data-inset': present(inset) };
  const radio = (label: string, value: string): PartContract => ({
    part: 'MenuRadioItem',
    selector: `[data-slot="menu-radio-item"][value="${value}"]`,
    role: 'menuitemradio',
    name: label,
    slot: 'menu-radio-item',
    attributes: { ...insetOf, 'aria-checked': String(indent === value) },
    classes: ['pe-8', 'ps-1.5', 'data-inset:ps-7', ...HIGHLIGHTED],
  });
  return [
    {
      part: 'MenuTrigger',
      selector: 'button[data-slot="menu-trigger"]',
      role: 'button',
      name: 'Edit',
      slot: 'menu-trigger',
      attributes: { 'aria-haspopup': 'menu', 'aria-expanded': 'true', type: 'button' },
    },
    {
      part: 'MenuContent',
      selector: ROOT_CONTENT,
      role: 'menu',
      name: 'Edit',
      slot: 'menu-content',
      attributes: { hidden: null },
      classes: ['bg-popover', 'text-popover-foreground', 'w-(--anchor-width)', 'min-w-32', userClass ?? 'p-1'],
      absent: userClass ? ['p-1'] : [],
    },
    { part: 'MenuGroup', selector: '[data-slot="menu-group"]', role: 'group', name: 'History', slot: 'menu-group' },
    {
      part: 'MenuGroupLabel',
      selector: '[data-slot="menu-group-label"]',
      slot: 'menu-group-label',
      attributes: insetOf,
      classes: ['text-muted-foreground', 'data-inset:ps-7'],
    },
    { part: 'MenuSeparator', selector: '[data-slot="menu-separator"]', role: 'separator', slot: 'menu-separator', classes: ['bg-border', 'h-px'] },
    {
      part: 'MenuShortcut',
      selector: '[data-slot="menu-shortcut"]',
      slot: 'menu-shortcut',
      attributes: { 'aria-hidden': 'true' },
      classes: ['ms-auto', 'text-muted-foreground', 'group-focus/dropdown-menu-item:text-accent-foreground'],
    },
    {
      part: 'MenuCheckboxItem',
      selector: '[data-slot="menu-checkbox-item"]',
      role: 'menuitemcheckbox',
      name: 'Word wrap',
      slot: 'menu-checkbox-item',
      attributes: { ...insetOf, 'aria-checked': String(!!checked) },
      classes: ['pe-8', 'ps-1.5', 'data-inset:ps-7', ...HIGHLIGHTED],
    },
    {
      part: 'MenuCheckboxItem check icon',
      selector: '[data-slot="menu-checkbox-item"] svg.lucide-check',
      count: checked ? 1 : 0,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
      classes: WIPE,
    },
    { part: 'MenuRadioGroup', selector: '[data-slot="menu-radio-group"]', role: 'group', slot: 'menu-radio-group' },
    radio('Spaces', 'spaces'),
    radio('Tabs', 'tabs'),
    {
      part: 'MenuRadioItem check icon',
      selector: `[data-slot="menu-radio-item"][value="${indent}"] svg.lucide-check`,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
      classes: WIPE,
    },
    {
      part: 'MenuSubTrigger',
      selector: SUB_TRIGGER,
      role: 'menuitem',
      name: 'Find',
      slot: 'menu-trigger',
      attributes: { ...insetOf, 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
      classes: ['px-1.5', 'data-inset:ps-7', 'data-open:bg-accent', ...HIGHLIGHTED],
    },
    {
      part: 'MenuSubTrigger chevron icon',
      selector: `${SUB_TRIGGER} > svg`,
      attributes: { 'aria-hidden': 'true' },
      classes: ['lucide-chevron-right', 'ms-auto'],
    },
  ];
};

// An open submenu.
const subAxes = { userClass: [undefined, 'min-w-40'] } as const;
type SubInputs = Combination<typeof subAxes>;
const subTemplate = ({ userClass }: SubInputs) => `
  <ng-container t0Menu [defaultOpen]="true">
    <button t0MenuTrigger>Edit</button>
    <div t0MenuContent>
      <ng-container t0MenuSub [defaultOpen]="true">
        <div t0MenuSubTrigger>Find</div>
        <div t0MenuSubContent ${attrs({ class: userClass })}><div t0MenuItem value="replace">Replace</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const subParts = ({ userClass }: SubInputs): PartContract[] => [
  { part: 'MenuSubTrigger', selector: SUB_TRIGGER, role: 'menuitem', name: 'Find', attributes: { 'aria-expanded': 'true', 'data-open': '' } },
  {
    part: 'MenuSubContent',
    selector: SUB_CONTENT,
    role: 'menu',
    name: 'Find',
    slot: 'menu-content',
    attributes: { hidden: null },
    classes: ['bg-popover', 'w-auto', 'shadow-lg', userClass ?? 'min-w-[96px]'],
    absent: ['w-(--anchor-width)', 'min-w-32', 'shadow-md', ...(userClass ? ['min-w-[96px]'] : [])],
  },
  { part: 'MenuItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, role: 'menuitem', name: 'Replace' },
];

// A menu with a MenuHighlight, and the same menu without one, with the focus on one of its rows.
const ROWS = {
  item: `${ROOT_CONTENT} > [data-slot="menu-item"]`,
  checkbox: '[data-slot="menu-checkbox-item"]',
  radio: '[data-slot="menu-radio-item"]',
  sub: SUB_TRIGGER,
} as const;
const highlightAxes = {
  highlight: [true, undefined],
  row: ['item', 'checkbox', 'radio', 'sub'],
  variant: [undefined, 'destructive'],
  userClass: [undefined, 'bg-primary'],
} as const;
/** A background of the app replaces all of these, the one for a destructive row too. */
const FILL = ['bg-accent', 'data-[variant=destructive]:bg-destructive/10', 'dark:data-[variant=destructive]:bg-destructive/20'];
type HighlightInputs = Combination<typeof highlightAxes>;
const highlightTemplate = ({ highlight, variant, userClass }: HighlightInputs) => `
  <ng-container t0Menu>
    <button t0MenuTrigger>Edit</button>
    <div t0MenuContent>
      ${highlight ? `<span t0MenuHighlight ${attrs({ class: userClass })}></span>` : ''}
      <div t0MenuItem value="undo" ${attrs({ variant })}>Undo <span t0MenuShortcut>Z</span></div>
      <div t0MenuCheckboxItem value="wrap">Word wrap</div>
      <div t0MenuRadioGroup defaultValue="spaces"><div t0MenuRadioItem value="spaces">Spaces</div></div>
      <ng-container t0MenuSub>
        <div t0MenuSubTrigger>Find</div>
        <div t0MenuSubContent><div t0MenuItem value="file">In this file</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const focusRow = async (mounted: Mounted, { row }: HighlightInputs) => {
  await openWithAClick(mounted);
  mounted.root.querySelector<HTMLElement>(ROWS[row])!.focus();
  await settle();
};
const highlightParts = ({ highlight, row, variant, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'MenuHighlight',
    selector: '[data-slot="menu-highlight-item"]',
    count: highlight ? 1 : 0,
    slot: 'menu-highlight-item',
    attributes: {
      'aria-hidden': 'true',
      'data-highlighted': '',
      'data-visible': '',
      'data-variant': row === 'item' ? (variant ?? 'default') : null,
    },
    classes: [
      '-z-1',
      'has-[~[data-highlight-target][data-disabled],~*_[data-highlight-target][data-disabled]]:opacity-50',
      '[--motion-duration-effects:var(--motion-duration-moderate)]',
      '[--motion-ease-effects:var(--motion-ease-in-out)]',
      ...(userClass ? [userClass] : FILL),
    ],
    absent: userClass ? FILL : [],
  },
  { part: 'MenuContent', selector: ROOT_CONTENT, attributes: { 'data-highlight': present(highlight) } },
  ...Object.entries(ROWS).map(([name, selector]) => ({
    part: `the ${name} row`,
    selector,
    attributes: { 'data-highlight-target': present(highlight && name === row) },
    classes: highlight ? FADE_ROW : [],
    absent: highlight ? [] : FADE_ROW,
  })),
  { part: 'MenuShortcut', selector: '[data-slot="menu-shortcut"]', classes: highlight ? FADE : [], absent: highlight ? [] : FADE },
  // The submenu has no highlight, whatever the menu around it has.
  { part: 'MenuItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, classes: HIGHLIGHTED, absent: FADE_ROW },
];

// MenuTrigger takes the Button look only when it names a variant.
const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const triggerAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type TriggerInputs = Combination<typeof triggerAxes>;
const triggerTemplate = ({ variant, size, userClass }: TriggerInputs) => `
  <ng-container t0Menu>
    <button t0MenuTrigger ${attrs({ variant, size, class: userClass })}>Edit</button>
    <div t0MenuContent><div t0MenuItem value="undo">Undo</div></div>
  </ng-container>`;
const triggerParts = ({ variant, size, userClass }: TriggerInputs): PartContract[] => [
  {
    part: 'MenuTrigger',
    selector: '[data-slot="menu-trigger"]',
    role: 'button',
    name: 'Edit',
    slot: 'menu-trigger',
    attributes: {
      'data-variant': variant ?? null,
      'data-size': variant ? (size ?? 'default') : null,
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      type: 'button',
    },
    classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
    absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
  },
];

describe('Dropdown menu rules: K3', () => {
  it('K3: MenuItem holds its contract for every variant, inset, disabled and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dropdown-menu', axes: itemAxes, imports, template: itemTemplate, parts: itemParts }));
  });

  it('K3: the parts of an open menu hold their contract for every combination of inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'dropdown-menu', axes: menuAxes, imports, template: menuTemplate, parts: menuParts, prepare: openWithAClick }),
    );
  });

  it('K3: an open submenu holds its contract', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dropdown-menu', axes: subAxes, imports, template: subTemplate, parts: subParts }));
  });

  it('K3: a MenuHighlight marks the row with the focus, and a menu without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'dropdown-menu', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: focusRow }),
    );
  });

  it('catches a broken row: a MenuSubTrigger that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(MenuSubTrigger, withoutHostDirective(HighlightItem));
    const result = await checkVariants({
      component: 'dropdown-menu',
      axes: highlightAxes,
      imports: swap(imports, MenuSubTrigger, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: focusRow,
    });
    catches(task, result, /the sub row \[highlight=true, row=sub.*data-highlight-target is null, expected ""/);
  });

  it('K3: MenuTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dropdown-menu', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('catches a broken variant: a MenuItem that does not bind data-variant', async ({ task }) => {
    const Broken = forkPart(MenuItem, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({
      component: 'dropdown-menu',
      axes: itemAxes,
      imports: swap(imports, MenuItem, Broken),
      template: itemTemplate,
      parts: itemParts,
    });
    catches(task, result, /MenuItem \[variant=destructive, .*data-variant is null, expected "destructive"/);
  });

  it('catches a broken inset: a MenuSubTrigger that does not bind data-inset', async ({ task }) => {
    const Broken = forkPart(MenuSubTrigger, withHost('[attr.data-inset]', undefined));
    const result = await checkVariants({
      component: 'dropdown-menu',
      axes: menuAxes,
      imports: swap(imports, MenuSubTrigger, Broken),
      template: menuTemplate,
      parts: menuParts,
      prepare: openWithAClick,
    });
    catches(task, result, /MenuSubTrigger \[inset=true, .*data-inset is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Menu>
    <button t0MenuTrigger>Edit</button>
    <div t0MenuContent>
      <div t0MenuItem value="undo">Undo</div>
      <div t0MenuCheckboxItem value="wrap">Word wrap</div>
      <ng-container t0MenuSub>
        <div t0MenuSubTrigger>Find</div>
        <div t0MenuSubContent>
          <div t0MenuItem value="replace">Replace</div>
        </div>
      </ng-container>
      <div t0MenuItem value="delete" variant="destructive" disabled>Delete</div>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, [role^="menuitem"]')].find((element) => labelOf(element) === name);
const shown = (body: HTMLElement, selector: string) => {
  const element = body.querySelector(selector);
  return element && !isHidden(element) ? element : null;
};
const rootMenu = (body: HTMLElement) => shown(body, ROOT_CONTENT);
const subMenu = (body: HTMLElement) => shown(body, SUB_CONTENT);

type Find = (body: HTMLElement) => Element | null | undefined;
/** See the scope note at the top: these presses are left out while the submenu is open. */
const whileSubmenuClosed =
  (find: Find): Find =>
  (body) =>
    subMenu(body) ? null : find(body);

const keys = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('ArrowRight'),
  press('ArrowLeft'),
  press('Home'),
  press('End'),
  press('Tab'),
  press('Shift+Tab'),
];
const pointer = (guard: (find: Find) => Find): Step[] => [
  click('the trigger', guard(control('Edit'))),
  click('Undo', guard(control('Undo'))),
  click('Word wrap', guard(control('Word wrap'))),
  click('Find', control('Find')),
  click('Replace', control('Replace')),
  click('Delete', guard(control('Delete'))),
  clickOutside(),
];
const steps = [...keys, ...pointer(whileSubmenuClosed)];

// The reference model, from the WAI-ARIA menu button pattern and ui-sdk's menu docs. The trigger
// opens the menu with Enter, Space and ArrowDown on its first item and with ArrowUp on its last.
// A click opens it with focus on the menu itself. Arrows wrap, and a disabled item takes focus
// and does nothing. A plain item closes the menu and puts focus back on the trigger, a checkbox
// item toggles and stays. ArrowRight, Enter and Space on the submenu trigger open the submenu on
// its first item, and ArrowLeft and Escape close only the submenu. Tab closes every menu and
// moves on. Where focus lands after a press outside is the browser's: jsdom puts it on the page.
// `page` is focus outside every control, `menu` is focus on the menu itself.
const PAGE = ['Before', 'Edit', 'After'] as const;
const ITEMS = ['Undo', 'Word wrap', 'Find', 'Delete'] as const;
type Focus = 'page' | 'menu' | 'Replace' | (typeof PAGE)[number] | (typeof ITEMS)[number];
interface State {
  readonly open: boolean;
  readonly submenu: boolean;
  readonly focus: Focus;
  readonly wordWrap: boolean;
}
const INITIAL: State = { open: false, submenu: false, focus: 'Edit', wordWrap: false };
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  const at = (PAGE as readonly Focus[]).indexOf(focus);
  if (at === -1) return by === 1 ? PAGE[0] : PAGE[PAGE.length - 1]!;
  return PAGE[at + by] ?? 'page';
};
const MOVES: Readonly<Record<string, (at: number) => number>> = {
  'press ArrowDown': (at) => (at + 1) % ITEMS.length,
  'press ArrowUp': (at) => (at === -1 ? ITEMS.length - 1 : (at - 1 + ITEMS.length) % ITEMS.length),
  'press Home': () => 0,
  'press End': () => ITEMS.length - 1,
};

const model: Model<State> = {
  initial: INITIAL,
  next(state, step) {
    const closed = (focus: Focus): State => ({ ...state, open: false, submenu: false, focus });
    const activates = step === 'press Enter' || step === 'press Space';
    if (!state.open) {
      if (step === 'click the trigger') return { ...state, open: true, focus: 'menu' };
      if (step === 'click outside') return closed('page');
      if (step === 'press Tab') return closed(tabOnPage(state.focus, 1));
      if (step === 'press Shift+Tab') return closed(tabOnPage(state.focus, -1));
      if (state.focus !== 'Edit') return state;
      if (activates || step === 'press ArrowDown') return { ...state, open: true, focus: ITEMS[0] };
      if (step === 'press ArrowUp') return { ...state, open: true, focus: ITEMS[ITEMS.length - 1]! };
      return state;
    }
    if (step === 'press Tab') return closed('After');
    if (step === 'press Shift+Tab') return closed('Before');
    if (step === 'click outside') return closed('page');
    if (step === 'click Replace') return closed('Edit');
    if (step === 'click Find') return { ...state, submenu: true, focus: 'Find' };
    if (state.focus === 'Replace') {
      if (activates) return closed('Edit');
      if (step === 'press Escape' || step === 'press ArrowLeft') return { ...state, submenu: false, focus: 'Find' };
      return state;
    }
    // Focus is on the menu or one of its own items. The submenu can be open with focus on its trigger.
    if (step === 'click the trigger' || step === 'click Undo') return closed('Edit');
    if (step === 'click Word wrap') return { ...state, focus: 'Word wrap', wordWrap: !state.wordWrap };
    if (step === 'click Delete') return { ...state, focus: 'Delete' };
    if (step === 'press Escape') return state.submenu ? { ...state, submenu: false } : closed('Edit');
    const move = MOVES[step];
    if (move) return { ...state, submenu: false, focus: ITEMS[move((ITEMS as readonly Focus[]).indexOf(state.focus))]! };
    const opensSubmenu = state.focus === 'Find' && (activates || step === 'press ArrowRight');
    if (opensSubmenu) return { ...state, submenu: true, focus: 'Replace' };
    if (activates && state.focus === 'Undo') return closed('Edit');
    if (activates && state.focus === 'Word wrap') return { ...state, wordWrap: !state.wordWrap };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : active.getAttribute('role') === 'menu' ? 'menu' : (labelOf(active) as Focus);
    return {
      open: !!rootMenu(body),
      submenu: !!subMenu(body),
      focus,
      wordWrap: body.querySelector('[role="menuitemcheckbox"]')?.getAttribute('aria-checked') === 'true',
    };
  },
};

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'dropdown-menu',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps: withSteps,
  invariants: MENU,
});

// One exploration mounts the fixture about 400 times, which takes longer than the default 5 seconds.
const EXPLORE_MS = 60_000;

describe('Dropdown menu rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore({ ...exploration(imports), model }));
  }, EXPLORE_MS);

  it('catches a broken disabled item: a MenuItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(MenuItem, withoutInput(MenuItemPrimitive, 'disabled'));
    const result = await explore({ ...exploration(swap(imports, MenuItem, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":true,"submenu":false,"focus":"Delete"[\s\S]*press (Enter|Space)$/);
  }, EXPLORE_MS);

  it('catches a broken submenu: a MenuSubTrigger that does not compose the ui-sdk MenuSubTrigger', async ({ task }) => {
    const Broken = forkPart(MenuSubTrigger, withoutHostDirective(MenuSubTriggerPrimitive));
    const result = await explore({ ...exploration(swap(imports, MenuSubTrigger, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":true,"submenu":(true|false),"focus":"(Find|Replace)"/);
  }, EXPLORE_MS);

  // MENU finds the trigger of a menu by `aria-controls`, and checks nothing for a menu no trigger
  // names. This confirms that the real parts name both menus, so the focus-return check runs.
  it('names each open menu in the aria-controls of its trigger, which is how MENU finds the trigger', async () => {
    await mount(fixture, imports);
    const body = document.body;
    const edit = control('Edit')(body) as HTMLElement;
    edit.click();
    await settle();
    const find = control('Find')(body) as HTMLElement;
    find.click();
    await settle();
    const [root, sub] = [rootMenu(body)!, subMenu(body)!];
    expect([root.id, sub.id].every(Boolean)).toBe(true);
    expect(edit.getAttribute('aria-controls')).toBe(root.id);
    expect(find.getAttribute('aria-controls')).toBe(sub.id);
    expect(aKeyThatClosesAMenuReturnsFocus.before!(body)).toEqual([
      { menu: root, trigger: edit },
      { menu: sub, trigger: find },
    ]);
  });

  // No model here, so only an invariant can report the break. ui-sdk's popup docs say where focus
  // goes when the trigger cannot take it: to the nearest focusable element after it, here "After".
  it('catches a broken focus return: a MenuTrigger that gives focus away as soon as it gets it', async ({ task }) => {
    const Broken = forkPart(MenuTrigger, withHost('(focus)', '$event.target.blur()'));
    const result = await explore(exploration(swap(imports, MenuTrigger, Broken)));
    catches(
      task,
      result,
      /^a key that closes a menu returns focus to its trigger: press Escape closed menu-content, and focus is on button "After", not on its trigger menu-trigger "Edit"/,
    );
  }, EXPLORE_MS);

  // The known focus loss, a finding about @ui-sdk/angular 0.1.0-beta.25 and not about these parts.
  // With the submenu open and focus on its item, a press on an item of the parent menu closes the
  // submenu, runs nothing, and leaves focus on the page while the parent menu stays open. Arrow
  // keys then do nothing until Escape or a second press. The same happens in Chromium.
  // Steps: press Enter -> click Find -> press Enter -> click Undo.
  // This test pins the finding. When it fails, ui-sdk has changed: drop `whileSubmenuClosed` from
  // `steps`, model the press, and delete this test.
  it('still loses focus when a parent item is pressed while focus is in the submenu', async () => {
    const result = await explore(exploration(imports, [...keys, ...pointer((find) => find)]));
    const loss = result.violations.find((violation) => violation.rule === focusStaysInTheOpenMenu.name);
    expect(loss?.message).toContain('focus is on the page body');
    expect(loss?.trace.at(-1)).toMatch(/^click (the trigger|Undo|Word wrap|Delete)$/);
  }, EXPLORE_MS);
});
