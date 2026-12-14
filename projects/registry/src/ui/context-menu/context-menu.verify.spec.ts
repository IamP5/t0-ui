// K3 and K4 for context-menu.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a destructive item that draws as a plain one, an
// inset row that does not line up, a checkbox item that does not say it is checked, a disabled
// area that still looks live.
//
// K3 also holds the marks of a ContextMenuHighlight: the row with the focus is `data-highlight-target`, its menu
// is `data-highlight`, and a menu without a highlight has neither. Harm: a focused row with no background,
// or with two. Where the highlight is drawn is in `verification/motion/context-menu.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a right-click or Shift+F10 that
// opens nothing, a keyboard user who runs a disabled item, or who loses focus when the menu closes.
// K4 scope: one area with a tab stop, and a menu with a plain item, a checkbox item, a submenu of
// one item and a disabled item, in jsdom. Not covered: radio items (K3 checks their checked
// state), typeahead, hover and its delay, a long press, `modal` other than the default, a
// controlled `open`, an area with no tab stop, a disabled area (K3 checks its attributes), and
// two presses that ui-sdk gets wrong: see `the known focus losses` at the end of this file.
// jsdom has no browser menu, so a key never becomes a `contextmenu` event there. The step
// `press Shift+F10` sends the key and then the event a browser sends for it.
import {
  MenuContextTrigger as MenuContextTriggerPrimitive,
  MenuItem as MenuItemPrimitive,
} from '@ui-sdk/angular/menu';
import { settle } from '@ui-sdk/core/testing';
import { HighlightItem } from '@/lib/highlight';
import { click, clickOutside, explore, press, type Model, type Step } from '../../../testing/explore';
import {
  aKeyThatClosesAMenuReturnsFocus,
  describe as describeElement,
  focusStaysInTheOpenMenu,
  isHidden,
  MENU,
  type Invariant,
} from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
  ContextMenuLabel,
  type ContextMenuItemVariant,
} from './context-menu';

const imports = [
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
  ContextMenuLabel,
];

// Each content part renders in place, right after its trigger.
const AREA = '[data-slot="menu-context-trigger"]';
const SUB_TRIGGER = '[role="menuitem"][data-slot="menu-trigger"]';
const ROOT_CONTENT = `${AREA} + [data-slot="menu-content"]`;
const SUB_CONTENT = `${SUB_TRIGGER} + [data-slot="menu-content"]`;
const present = (on: boolean | undefined) => (on ? '' : null);
/** What each row writes for a ContextMenuHighlight behind it, and what it writes only in a menu that has one. */
const HIGHLIGHTED = ['data-highlight-target:bg-transparent!'];
const FADE = ['transition-[color]', 'duration-motion-moderate', 'ease-motion-in-out'];
const FADE_ROW = [...FADE, 'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit'];

/** What a browser sends for a right-click (`button` 2) and for Shift+F10 or the menu key (`button` 0). */
const contextMenuEvent = (button: 0 | 2) => new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button });

// ---- K3 ----------------------------------------------------------------------------------

// ContextMenuItem. `destructive` is ui-sdk's input, and it asks for the same look as the variant.
const itemAxes = {
  variant: [undefined, ...allOf<ContextMenuItemVariant>()(['default', 'destructive'])],
  destructive: [undefined, true],
  inset: [undefined, true],
  disabled: [undefined, true],
  userClass: [undefined, 'px-3'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ variant, destructive, inset, disabled, userClass }: ItemInputs) => `
  <ng-container t0ContextMenu [defaultOpen]="true">
    <div t0MenuContextTrigger tabindex="0">Canvas</div>
    <div t0ContextMenuContent>
      <div t0ContextMenuItem value="delete" ${attrs({ variant, destructive, inset, disabled, class: userClass })}>Delete</div>
    </div>
  </ng-container>`;
const itemParts = ({ variant, destructive, inset, disabled, userClass }: ItemInputs): PartContract[] => [
  {
    part: 'ContextMenuItem',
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
    classes: ['group/context-menu-item', ...HIGHLIGHTED, 'data-[variant=destructive]:text-destructive', ...(userClass ? [userClass] : ['px-1.5', 'data-inset:ps-7'])],
    absent: userClass ? ['px-1.5', 'data-inset:ps-7'] : [],
  },
];

// Every part of an open menu. `inset` goes on each part that takes it. The menu is opened with a
// right-click on the area, which is how a pointer opens it.
const menuAxes = {
  inset: [undefined, true],
  checked: [undefined, true],
  zoom: ['fit', 'fill'],
  userClass: [undefined, 'p-2'],
} as const;
type MenuInputs = Combination<typeof menuAxes>;
const openWithARightClick = async ({ root }: Mounted) => {
  root.querySelector(AREA)!.dispatchEvent(contextMenuEvent(2));
  await settle();
};
const menuTemplate = ({ inset, checked, zoom, userClass }: MenuInputs) => `
  <ng-container t0ContextMenu>
    <div t0MenuContextTrigger tabindex="0">Canvas</div>
    <div t0ContextMenuContent aria-label="Canvas actions" ${attrs({ class: userClass })}>
      <div t0ContextMenuGroup>
        <div t0ContextMenuLabel ${attrs({ inset })}>History</div>
        <div t0ContextMenuItem value="undo" shortcut="mod+z">Undo <span t0ContextMenuShortcut></span></div>
      </div>
      <div t0ContextMenuSeparator></div>
      <div t0ContextMenuCheckboxItem value="grid" ${attrs({ inset, defaultChecked: checked })}>Show grid</div>
      <div t0ContextMenuRadioGroup defaultValue="${zoom}">
        <div t0ContextMenuRadioItem value="fit" ${attrs({ inset })}>Fit</div>
        <div t0ContextMenuRadioItem value="fill" ${attrs({ inset })}>Fill</div>
      </div>
      <ng-container t0ContextMenuSub>
        <div t0ContextMenuSubTrigger ${attrs({ inset })}>Arrange</div>
        <div t0ContextMenuSubContent><div t0ContextMenuItem value="front">Bring to front</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const menuParts = ({ inset, checked, zoom, userClass }: MenuInputs): PartContract[] => {
  const insetOf = { 'data-inset': present(inset) };
  const radio = (label: string, value: string): PartContract => ({
    part: 'ContextMenuRadioItem',
    selector: `[data-slot="menu-radio-item"][value="${value}"]`,
    role: 'menuitemradio',
    name: label,
    slot: 'menu-radio-item',
    attributes: { ...insetOf, 'aria-checked': String(zoom === value) },
    classes: ['pe-8', 'ps-1.5', 'data-inset:ps-7', ...HIGHLIGHTED],
  });
  return [
    {
      part: 'MenuContextTrigger',
      selector: AREA,
      slot: 'menu-context-trigger',
      attributes: { 'data-open': '', 'data-closed': null, 'data-disabled': null },
      classes: ['select-none'],
    },
    {
      part: 'ContextMenuContent',
      selector: ROOT_CONTENT,
      role: 'menu',
      name: 'Canvas actions',
      slot: 'menu-content',
      attributes: { hidden: null },
      classes: ['bg-popover', 'text-popover-foreground', 'min-w-36', 'shadow-md', userClass ?? 'p-1'],
      absent: ['w-(--anchor-width)', ...(userClass ? ['p-1'] : [])],
    },
    { part: 'ContextMenuGroup', selector: '[data-slot="menu-group"]', role: 'group', name: 'History', slot: 'menu-group' },
    {
      part: 'ContextMenuLabel',
      selector: '[data-slot="menu-group-label"]',
      slot: 'menu-group-label',
      attributes: insetOf,
      classes: ['text-muted-foreground', 'data-inset:ps-7'],
    },
    {
      part: 'ContextMenuSeparator',
      selector: '[data-slot="menu-separator"]',
      role: 'separator',
      slot: 'menu-separator',
      classes: ['bg-border', 'h-px'],
    },
    {
      part: 'ContextMenuShortcut',
      selector: '[data-slot="menu-shortcut"]',
      slot: 'menu-shortcut',
      attributes: { 'aria-hidden': 'true' },
      classes: ['ms-auto', 'text-muted-foreground', 'group-focus/context-menu-item:text-accent-foreground'],
    },
    {
      part: 'ContextMenuCheckboxItem',
      selector: '[data-slot="menu-checkbox-item"]',
      role: 'menuitemcheckbox',
      name: 'Show grid',
      slot: 'menu-checkbox-item',
      attributes: { ...insetOf, 'aria-checked': String(!!checked) },
      classes: ['pe-8', 'ps-1.5', 'data-inset:ps-7', ...HIGHLIGHTED],
    },
    {
      part: 'ContextMenuCheckboxItem check icon',
      selector: '[data-slot="menu-checkbox-item"] svg.lucide-check',
      count: checked ? 1 : 0,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
    },
    { part: 'ContextMenuRadioGroup', selector: '[data-slot="menu-radio-group"]', role: 'group', slot: 'menu-radio-group' },
    radio('Fit', 'fit'),
    radio('Fill', 'fill'),
    {
      part: 'ContextMenuRadioItem check icon',
      selector: `[data-slot="menu-radio-item"][value="${zoom}"] svg.lucide-check`,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
    },
    {
      part: 'ContextMenuSubTrigger',
      selector: SUB_TRIGGER,
      role: 'menuitem',
      name: 'Arrange',
      slot: 'menu-trigger',
      attributes: { ...insetOf, 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
      classes: ['px-1.5', 'data-inset:ps-7', 'data-open:bg-accent', ...HIGHLIGHTED],
    },
    {
      part: 'ContextMenuSubTrigger chevron icon',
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
  <ng-container t0ContextMenu [defaultOpen]="true">
    <div t0MenuContextTrigger tabindex="0">Canvas</div>
    <div t0ContextMenuContent>
      <ng-container t0ContextMenuSub [defaultOpen]="true">
        <div t0ContextMenuSubTrigger>Arrange</div>
        <div t0ContextMenuSubContent ${attrs({ class: userClass })}><div t0ContextMenuItem value="front">Bring to front</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const subParts = ({ userClass }: SubInputs): PartContract[] => [
  { part: 'ContextMenuSubTrigger', selector: SUB_TRIGGER, role: 'menuitem', name: 'Arrange', attributes: { 'aria-expanded': 'true', 'data-open': '' } },
  {
    part: 'ContextMenuSubContent',
    selector: SUB_CONTENT,
    role: 'menu',
    name: 'Arrange',
    slot: 'menu-content',
    attributes: { hidden: null },
    classes: ['bg-popover', 'shadow-lg', userClass ?? 'min-w-36'],
    absent: ['shadow-md', ...(userClass ? ['min-w-36'] : [])],
  },
  { part: 'ContextMenuItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, role: 'menuitem', name: 'Bring to front' },
];

// A menu with a ContextMenuHighlight, and the same menu without one, with the focus on one of its rows.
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
  <ng-container t0ContextMenu>
    <div t0MenuContextTrigger tabindex="0">Canvas</div>
    <div t0ContextMenuContent>
      ${highlight ? `<span t0ContextMenuHighlight ${attrs({ class: userClass })}></span>` : ''}
      <div t0ContextMenuItem value="undo" ${attrs({ variant })}>Undo <span t0ContextMenuShortcut>Z</span></div>
      <div t0ContextMenuCheckboxItem value="wrap">Word wrap</div>
      <div t0ContextMenuRadioGroup defaultValue="spaces"><div t0ContextMenuRadioItem value="spaces">Spaces</div></div>
      <ng-container t0ContextMenuSub>
        <div t0ContextMenuSubTrigger>Find</div>
        <div t0ContextMenuSubContent><div t0ContextMenuItem value="file">In this file</div></div>
      </ng-container>
    </div>
  </ng-container>`;
const focusRow = async (mounted: Mounted, { row }: HighlightInputs) => {
  await openWithARightClick(mounted);
  mounted.root.querySelector<HTMLElement>(ROWS[row])!.focus();
  await settle();
};
const highlightParts = ({ highlight, row, variant, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'ContextMenuHighlight',
    selector: '[data-slot="context-menu-highlight-item"]',
    count: highlight ? 1 : 0,
    slot: 'context-menu-highlight-item',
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
  { part: 'ContextMenuContent', selector: ROOT_CONTENT, attributes: { 'data-highlight': present(highlight) } },
  ...Object.entries(ROWS).map(([name, selector]) => ({
    part: `the ${name} row`,
    selector,
    attributes: { 'data-highlight-target': present(highlight && name === row) },
    classes: highlight ? FADE_ROW : [],
    absent: highlight ? [] : FADE_ROW,
  })),
  { part: 'ContextMenuShortcut', selector: '[data-slot="menu-shortcut"]', classes: highlight ? FADE : [], absent: highlight ? [] : FADE },
  // The submenu has no highlight, whatever the menu around it has.
  { part: 'ContextMenuItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, classes: HIGHLIGHTED, absent: FADE_ROW },
];

// The area. It has no role: it is the page content the menu is about.
const areaAxes = { disabled: [undefined, true], userClass: [undefined, 'select-text'] } as const;
type AreaInputs = Combination<typeof areaAxes>;
const areaTemplate = ({ disabled, userClass }: AreaInputs) => `
  <ng-container t0ContextMenu>
    <div t0MenuContextTrigger tabindex="0" ${attrs({ disabled, class: userClass })}>Canvas</div>
    <div t0ContextMenuContent><div t0ContextMenuItem value="undo">Undo</div></div>
  </ng-container>`;
const areaParts = ({ disabled, userClass }: AreaInputs): PartContract[] => [
  {
    part: 'MenuContextTrigger',
    selector: AREA,
    slot: 'menu-context-trigger',
    attributes: { 'data-closed': '', 'data-open': null, 'data-disabled': present(disabled), tabindex: '0' },
    classes: [userClass ?? 'select-none'],
    absent: userClass ? ['select-none'] : [],
  },
  { part: 'ContextMenuContent', selector: ROOT_CONTENT, slot: 'menu-content', attributes: { hidden: '' } },
];

describe('Context menu rules: K3', () => {
  it('K3: ContextMenuItem holds its contract for every variant, inset, disabled and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'context-menu', axes: itemAxes, imports, template: itemTemplate, parts: itemParts }));
  });

  it('K3: the parts of an open menu hold their contract for every combination of inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'context-menu', axes: menuAxes, imports, template: menuTemplate, parts: menuParts, prepare: openWithARightClick }),
    );
  });

  it('K3: an open submenu holds its contract', async ({ task }) => {
    holds(task, await checkVariants({ component: 'context-menu', axes: subAxes, imports, template: subTemplate, parts: subParts }));
  });

  it('K3: a ContextMenuHighlight marks the row with the focus, and a menu without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'context-menu', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: focusRow }),
    );
  });

  it('catches a broken row: a ContextMenuSubTrigger that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(ContextMenuSubTrigger, withoutHostDirective(HighlightItem));
    const result = await checkVariants({
      component: 'context-menu',
      axes: highlightAxes,
      imports: swap(imports, ContextMenuSubTrigger, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: focusRow,
    });
    catches(task, result, /the sub row \[highlight=true, row=sub.*data-highlight-target is null, expected ""/);
  });

  it('K3: MenuContextTrigger holds its contract for disabled and a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'context-menu', axes: areaAxes, imports, template: areaTemplate, parts: areaParts }));
  });

  it('catches a broken variant: a ContextMenuItem that does not bind data-variant', async ({ task }) => {
    const Broken = forkPart(ContextMenuItem, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({
      component: 'context-menu',
      axes: itemAxes,
      imports: swap(imports, ContextMenuItem, Broken),
      template: itemTemplate,
      parts: itemParts,
    });
    catches(task, result, /ContextMenuItem \[variant=destructive, .*data-variant is null, expected "destructive"/);
  });

  it('catches a broken disabled area: a MenuContextTrigger that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(MenuContextTrigger, withoutInput(MenuContextTriggerPrimitive, 'disabled'));
    const result = await checkVariants({
      component: 'context-menu',
      axes: areaAxes,
      imports: swap(imports, MenuContextTrigger, Broken),
      template: areaTemplate,
      parts: areaParts,
    });
    catches(task, result, /MenuContextTrigger \[disabled=true, .*data-disabled is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0ContextMenu>
    <div t0MenuContextTrigger tabindex="0">Canvas</div>
    <div t0ContextMenuContent aria-label="Canvas actions">
      <div t0ContextMenuItem value="undo">Undo</div>
      <div t0ContextMenuCheckboxItem value="grid">Show grid</div>
      <ng-container t0ContextMenuSub>
        <div t0ContextMenuSubTrigger>Arrange</div>
        <div t0ContextMenuSubContent>
          <div t0ContextMenuItem value="front">Bring to front</div>
        </div>
      </ng-container>
      <div t0ContextMenuItem value="delete" variant="destructive" disabled>Delete</div>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, [t0MenuContextTrigger], [role^="menuitem"]')].find((element) => labelOf(element) === name);
const shown = (body: HTMLElement, selector: string) => {
  const element = body.querySelector(selector);
  return element && !isHidden(element) ? element : null;
};
// Found by the t0 attribute, so a step still reaches an area whose ui-sdk directive a fork removed.
const area = (body: HTMLElement) => body.querySelector<HTMLElement>('[t0MenuContextTrigger]');
const rootMenu = (body: HTMLElement) => shown(body, ROOT_CONTENT);
const subMenu = (body: HTMLElement) => shown(body, SUB_CONTENT);

type Find = (body: HTMLElement) => Element | null | undefined;
/** See the scope note at the top: these presses are left out while the submenu is open. */
const whileSubmenuClosed =
  (find: Find): Find =>
  (body) =>
    subMenu(body) ? null : find(body);
/** See the scope note at the top: a second right-click is left out while the menu is open. */
const whileMenuClosed =
  (find: Find): Find =>
  (body) =>
    rootMenu(body) ? null : find(body);

/** A right-click on the element `find` returns. jsdom puts every box at the origin, as `click` has it. */
const rightClick = (label: string, find: Find): Step => ({
  name: `right-click ${label}`,
  enabled: (body) => {
    const element = find(body);
    return !!element && element.isConnected && !isHidden(element);
  },
  run: async (user, body) => {
    await user.pointer({ keys: '[MouseRight]', target: find(body)!, coords: { clientX: 0, clientY: 0 } });
  },
});

/**
 * Shift+F10 with focus on the area. A browser answers the key with a `contextmenu` event on the
 * focused element, and jsdom does not, so the step sends both. With focus anywhere else the key
 * asks for the browser's own menu, which is not this component's.
 */
const pressShiftF10: Step = {
  name: 'press Shift+F10',
  enabled: (body) => body.ownerDocument.activeElement === area(body),
  run: async (user, body) => {
    await user.keyboard('{Shift>}{F10}{/Shift}');
    body.ownerDocument.activeElement?.dispatchEvent(contextMenuEvent(0));
  },
};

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
  pressShiftF10,
];
const pointer = (submenuGuard: (find: Find) => Find, menuGuard: (find: Find) => Find): Step[] => [
  rightClick('the area', menuGuard(control('Canvas'))),
  click('the area', submenuGuard(control('Canvas'))),
  click('Undo', submenuGuard(control('Undo'))),
  click('Show grid', submenuGuard(control('Show grid'))),
  click('Arrange', control('Arrange')),
  click('Bring to front', control('Bring to front')),
  click('Delete', submenuGuard(control('Delete'))),
  clickOutside(),
];
const steps = [...keys, ...pointer(whileSubmenuClosed, whileMenuClosed)];

// The reference model, from the WAI-ARIA menu pattern and ui-sdk's menu docs. A right-click on the
// area opens the menu with focus on the menu itself, and Shift+F10 with focus on the area opens it
// on its first item. No other key on the area opens it. Arrows wrap, and a disabled item takes
// focus and does nothing. A plain item closes the menu and puts focus back on the area, a checkbox
// item toggles and stays. ArrowRight, Enter and Space on the submenu trigger open the submenu on
// its first item, and ArrowLeft and Escape close only the submenu. Tab closes every menu and moves
// on from the area. While the menu is open, a press on the area is a press outside it, like one on
// the page: the default `modal="pointer"` closes the menu and consumes the press, so the area does
// not take focus. Where focus lands then is the browser's, and jsdom puts it on the page. `page`
// is focus outside every control, `menu` is focus on the menu itself.
const PAGE = ['Before', 'Canvas', 'After'] as const;
const ITEMS = ['Undo', 'Show grid', 'Arrange', 'Delete'] as const;
type Focus = 'page' | 'menu' | 'Bring to front' | (typeof PAGE)[number] | (typeof ITEMS)[number];
interface State {
  readonly open: boolean;
  readonly submenu: boolean;
  readonly focus: Focus;
  readonly grid: boolean;
}
const INITIAL: State = { open: false, submenu: false, focus: 'Canvas', grid: false };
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
      if (step === 'right-click the area') return { ...state, open: true, focus: 'menu' };
      if (step === 'press Shift+F10') return { ...state, open: true, focus: ITEMS[0] };
      if (step === 'click the area') return closed('Canvas');
      if (step === 'click outside') return closed('page');
      if (step === 'press Tab') return closed(tabOnPage(state.focus, 1));
      if (step === 'press Shift+Tab') return closed(tabOnPage(state.focus, -1));
      return state;
    }
    if (step === 'press Tab') return closed('After');
    if (step === 'press Shift+Tab') return closed('Before');
    if (step === 'click outside' || step === 'click the area') return closed('page');
    if (step === 'click Bring to front') return closed('Canvas');
    if (step === 'click Arrange') return { ...state, submenu: true, focus: 'Arrange' };
    if (state.focus === 'Bring to front') {
      if (activates) return closed('Canvas');
      if (step === 'press Escape' || step === 'press ArrowLeft') return { ...state, submenu: false, focus: 'Arrange' };
      return state;
    }
    // Focus is on the menu or one of its own items. The submenu can be open with focus on its trigger.
    if (step === 'click Undo') return closed('Canvas');
    if (step === 'click Show grid') return { ...state, focus: 'Show grid', grid: !state.grid };
    if (step === 'click Delete') return { ...state, focus: 'Delete' };
    if (step === 'press Escape') return state.submenu ? { ...state, submenu: false } : closed('Canvas');
    const move = MOVES[step];
    if (move) return { ...state, submenu: false, focus: ITEMS[move((ITEMS as readonly Focus[]).indexOf(state.focus))]! };
    const opensSubmenu = state.focus === 'Arrange' && (activates || step === 'press ArrowRight');
    if (opensSubmenu) return { ...state, submenu: true, focus: 'Bring to front' };
    if (activates && state.focus === 'Undo') return closed('Canvas');
    if (activates && state.focus === 'Show grid') return { ...state, grid: !state.grid };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : active.getAttribute('role') === 'menu' ? 'menu' : (labelOf(active) as Focus);
    return {
      open: !!rootMenu(body),
      submenu: !!subMenu(body),
      focus,
      grid: body.querySelector('[role="menuitemcheckbox"]')?.getAttribute('aria-checked') === 'true',
    };
  },
};

// `MENU` finds a menu's trigger by `aria-controls`. The area of a context menu has no
// `aria-controls`, no `aria-expanded` and no role, because it is not a button: ui-sdk marks it
// with `data-open` alone. So for the root menu `aKeyThatClosesAMenuReturnsFocus` and
// `expandedMatchesOpen` check nothing, and these two say the same of the area.
const rootMenus = (body: HTMLElement) => [...body.querySelectorAll(ROOT_CONTENT)].filter((menu) => !isHidden(menu));
const areaOf = (menu: Element) => menu.previousElementSibling;

/** `data-open` on the area says whether its menu is shown, and `data-closed` says the opposite. */
const openAreaMatchesTheMenu: Invariant = {
  name: 'data-open on the area matches its menu',
  check: ({ body }) => {
    for (const trigger of body.querySelectorAll(AREA)) {
      const menu = trigger.nextElementSibling;
      const isShown = !!menu?.matches('[data-slot="menu-content"]') && !isHidden(menu);
      const marked = trigger.hasAttribute('data-open');
      if (marked !== isShown) return `${describeElement(trigger)} ${marked ? 'has' : 'lacks'} data-open and its menu is ${isShown ? 'shown' : 'not shown'}`;
      if (marked === trigger.hasAttribute('data-closed')) return `${describeElement(trigger)} has data-open and data-closed ${marked ? 'together' : 'neither'}`;
    }
    return undefined;
  },
};

/** A key that closes the context menu puts focus on the area it opened from. Tab closes it and moves on. */
const aKeyThatClosesTheContextMenuReturnsFocus: Invariant<{ menu: Element; trigger: Element | null }[]> = {
  name: 'a key that closes the context menu returns focus to its area',
  before: (body) => rootMenus(body).map((menu) => ({ menu, trigger: areaOf(menu) })),
  check: ({ body, step, memo }) => {
    if (!step || !memo || !/^press /.test(step) || /^press (Shift\+)?Tab$/.test(step)) return undefined;
    const still = rootMenus(body);
    const closed = memo.find((entry) => !still.includes(entry.menu));
    if (!closed?.trigger) return undefined;
    const active = body.ownerDocument.activeElement;
    return active === closed.trigger
      ? undefined
      : `${step} closed ${describeElement(closed.menu)}, and focus is on ${describeElement(active)}, not on its area ${describeElement(closed.trigger)}`;
  },
};

const invariants = [...MENU, openAreaMatchesTheMenu, aKeyThatClosesTheContextMenuReturnsFocus];

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'context-menu',
  mount: () => mount(fixture, parts),
  // Focus starts on the area, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps: withSteps,
  invariants,
});

// One exploration mounts the fixture several hundred times, which takes longer than the default 5 seconds.
const EXPLORE_MS = 90_000;

describe('Context menu rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore({ ...exploration(imports), model }));
  }, EXPLORE_MS);

  it('catches a broken disabled item: a ContextMenuItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(ContextMenuItem, withoutInput(MenuItemPrimitive, 'disabled'));
    const result = await explore({ ...exploration(swap(imports, ContextMenuItem, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":true,"submenu":false,"focus":"Delete","grid":false\}, the page shows \{"open":false/);
  }, EXPLORE_MS);

  it('catches a broken area: a MenuContextTrigger that does not compose the ui-sdk MenuContextTrigger', async ({ task }) => {
    const Broken = forkPart(MenuContextTrigger, withoutHostDirective(MenuContextTriggerPrimitive));
    const result = await explore({ ...exploration(swap(imports, MenuContextTrigger, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":true,"submenu":false,"focus":"(menu|Undo)"/);
  }, EXPLORE_MS);

  // What `MENU` can and cannot see here. The submenu's trigger names its menu in `aria-controls`,
  // so `MENU` checks the focus return of the submenu. Nothing names the root menu, so `MENU`
  // checks nothing for it, and `aKeyThatClosesTheContextMenuReturnsFocus` finds its area instead.
  it('has no aria-controls on the area, so MENU finds the trigger of the submenu only', async () => {
    await mount(fixture, imports);
    const body = document.body;
    const canvas = area(body)!;
    canvas.dispatchEvent(contextMenuEvent(2));
    await settle();
    const arrange = control('Arrange')(body) as HTMLElement;
    arrange.click();
    await settle();
    const [root, sub] = [rootMenu(body)!, subMenu(body)!];
    expect(canvas.getAttribute('aria-controls')).toBeNull();
    expect(canvas.getAttribute('aria-expanded')).toBeNull();
    expect(canvas.getAttribute('role')).toBeNull();
    expect(arrange.getAttribute('aria-controls')).toBe(sub.id);
    expect(aKeyThatClosesAMenuReturnsFocus.before!(body)).toEqual([
      { menu: root, trigger: null },
      { menu: sub, trigger: arrange },
    ]);
    expect(aKeyThatClosesTheContextMenuReturnsFocus.before!(body)).toEqual([{ menu: root, trigger: canvas }]);
  });

  // No model here, so only an invariant can report the break, and of the invariants only the one
  // this file adds can: `MENU` does not know the area.
  it('catches a broken focus return: a MenuContextTrigger that gives focus away as soon as it gets it', async ({ task }) => {
    const Broken = forkPart(MenuContextTrigger, withHost('(focus)', '$event.target.blur()'));
    const result = await explore(exploration(swap(imports, MenuContextTrigger, Broken)));
    catches(
      task,
      result,
      /^a key that closes the context menu returns focus to its area: press (Escape|Enter|Space) closed menu-content "Canvas actions", and focus is on .*, not on its area menu-context-trigger "Canvas"/,
    );
  }, EXPLORE_MS);

  // The known focus losses, two findings about @ui-sdk/angular 0.1.0-beta.25 and not about these
  // parts. Each test pins one. When one fails, ui-sdk has changed: drop its guard from `steps`,
  // model the press, and delete the test.

  // With the submenu open and focus on its item, a press on an item of the parent menu closes the
  // submenu, runs nothing, and leaves focus on the page while the parent menu stays open. Arrow
  // keys then do nothing until Escape or a second press. dropdown-menu pins the same finding.
  // Steps: right-click the area -> click Arrange -> press Enter -> click Undo.
  it('still loses focus when a parent item is pressed while focus is in the submenu', async () => {
    const result = await explore(exploration(imports, [...keys, ...pointer((find) => find, whileMenuClosed)]));
    const loss = result.violations.find((violation) => violation.rule === focusStaysInTheOpenMenu.name);
    expect(loss?.message).toContain('focus is on the page body');
    expect(loss?.trace.at(-1)).toMatch(/^click (the area|Undo|Show grid|Delete)$/);
  }, EXPLORE_MS);

  // A second right-click on the area moves the open menu, as the docs say, and leaves focus on the
  // area, which took it as a tab stop does. The menu stays open and arrow keys do not reach it.
  // Escape still closes it. Seen in jsdom, and not checked in a browser.
  // Steps: right-click the area -> right-click the area.
  it('still leaves focus on the area when the area is right-clicked while its menu is open', async () => {
    const result = await explore(exploration(imports, [...keys, ...pointer(whileSubmenuClosed, (find) => find)]));
    const loss = result.violations.find((violation) => violation.rule === focusStaysInTheOpenMenu.name);
    expect(loss?.message).toContain('is open and focus is on menu-context-trigger "Canvas"');
    expect(loss?.trace.at(-1)).toBe('right-click the area');
  }, EXPLORE_MS);
});
