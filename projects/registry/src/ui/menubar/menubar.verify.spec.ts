// K3 and K4 for menubar.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a vertical bar that says it is horizontal, a
// destructive item that draws as a plain one, an inset row that does not line up, a checkbox item
// that does not say it is checked.
//
// K3 also holds the marks of the two highlights: the trigger of the open menu and the row with the focus are
// `data-highlight-target`, the bar and the menu around them are `data-highlight`, and a bar or a menu
// without a highlight has neither. Harm: an open trigger or a focused row with no background,
// or with two. Where the highlight is drawn is in `verification/motion/menubar.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot move
// between the menus of the bar, runs a disabled item, tabs through every trigger, or loses focus
// when a menu closes.
// K4 scope: one horizontal bar of two menus in left-to-right text, in jsdom. The first menu has a
// plain item, a submenu of one item and a disabled item, the second has one item. Not covered:
// checkbox and radio items (K3 checks their checked state, menubar.spec.ts toggles them),
// typeahead, the pointer on an item, the time a pointer must rest before a menu or a submenu opens
// (the steps wait 1000 ms), a vertical bar, `loop` off, a disabled bar or trigger (K3 checks their
// attributes), `modal` other than the default, a controlled `open`, and two cases that ui-sdk gets
// wrong. A press on the bar or on a parent item while the submenu is open: see `the known focus
// loss` at the end. A key or an item that closes a menu other than the one the bar opened first:
// see `the known focus return` at the end.
import {
  MenuItem as MenuItemPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
  MenuTrigger as MenuTriggerPrimitive,
} from '@ui-sdk/angular/menu';
import { Menubar as MenubarPrimitive } from '@ui-sdk/angular/menubar';
import { settle } from '@ui-sdk/core/testing';
import { ariaSnapshot, click, clickOutside, explore, hover, press, unhover, type Model, type Step } from '../../../testing/explore';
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
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarGroup,
  MenubarHighlight,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
  type MenubarItemVariant,
} from './menubar';

const imports = [
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarGroup,
  MenubarHighlight,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

// Each content part renders in place, right after its trigger.
const BAR = '[data-slot="menubar"]';
const BAR_TRIGGER = 'button[data-slot="menu-trigger"]';
const SUB_TRIGGER = '[data-slot="menu-content"] [data-slot="menu-trigger"]';
const ROOT_CONTENT = `${BAR_TRIGGER} + [data-slot="menu-content"]`;
const SUB_CONTENT = `${SUB_TRIGGER} + [data-slot="menu-content"]`;
const present = (on: boolean | undefined) => (on ? '' : null);
/** What each row writes for a MenubarContentHighlight behind it, and what it writes only in a menu that has one. */
const HIGHLIGHTED = ['data-highlight-target:bg-transparent!'];
const FADE = ['transition-[color]', 'duration-motion-moderate', 'ease-motion-in-out'];
const FADE_ROW = [...FADE, 'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit'];

// The bar and its trigger. A disabled bar disables every trigger, and both stay in the tab order.
const barAxes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  disabled: [undefined, true],
  triggerDisabled: [undefined, true],
  userClass: [undefined, 'p-1'],
  triggerClass: [undefined, 'px-3'],
} as const;
type BarInputs = Combination<typeof barAxes>;
const barTemplate = ({ orientation, disabled, triggerDisabled, userClass, triggerClass }: BarInputs) => `
  <div t0Menubar aria-label="Main" ${attrs({ orientation, disabled, class: userClass })}>
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger ${attrs({ disabled: triggerDisabled, class: triggerClass })}>File</button>
      <div t0MenubarContent><div t0MenubarItem value="new">New</div></div>
    </ng-container>
  </div>`;
const barParts = ({ orientation = 'horizontal', disabled, triggerDisabled, userClass, triggerClass }: BarInputs): PartContract[] => [
  {
    part: 'Menubar',
    selector: BAR,
    role: 'menubar',
    name: 'Main',
    slot: 'menubar',
    attributes: {
      'data-orientation': orientation,
      'aria-orientation': orientation,
      'data-disabled': present(disabled),
      'data-open': null,
    },
    classes: ['flex', 'h-8', 'items-center', 'gap-0.5', 'rounded-lg', 'border', userClass ?? 'p-[3px]'],
    absent: userClass ? ['p-[3px]'] : [],
  },
  {
    part: 'MenubarTrigger',
    selector: BAR_TRIGGER,
    role: 'menuitem',
    name: 'File',
    slot: 'menu-trigger',
    attributes: {
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      'aria-disabled': disabled || triggerDisabled ? 'true' : null,
      disabled: null,
      tabindex: '0',
      type: 'button',
    },
    classes: ['flex', 'rounded-sm', 'py-[2px]', 'text-sm', 'font-medium', 'hover:bg-muted', 'aria-expanded:bg-muted', triggerClass ?? 'px-1.5'],
    absent: triggerClass ? ['px-1.5'] : [],
  },
];

// MenubarItem. `destructive` is ui-sdk's input, and it asks for the same look as the variant.
const itemAxes = {
  variant: [undefined, ...allOf<MenubarItemVariant>()(['default', 'destructive'])],
  destructive: [undefined, true],
  inset: [undefined, true],
  disabled: [undefined, true],
  userClass: [undefined, 'px-3'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ variant, destructive, inset, disabled, userClass }: ItemInputs) => `
  <div t0Menubar aria-label="Main">
    <ng-container t0MenubarMenu [defaultOpen]="true">
      <button t0MenubarTrigger>Edit</button>
      <div t0MenubarContent>
        <div t0MenubarItem value="delete" ${attrs({ variant, destructive, inset, disabled, class: userClass })}>Delete</div>
      </div>
    </ng-container>
  </div>`;
const itemParts = ({ variant, destructive, inset, disabled, userClass }: ItemInputs): PartContract[] => [
  {
    part: 'MenubarItem',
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
    classes: ['group/menubar-item', ...HIGHLIGHTED, 'data-[variant=destructive]:text-destructive', ...(userClass ? [userClass] : ['px-1.5', 'data-inset:ps-7'])],
    absent: userClass ? ['px-1.5', 'data-inset:ps-7'] : [],
  },
];

// Every part of an open menu. `inset` goes on each part that takes it. The menu is opened with a
// click, because the menu pattern asks that opening moves focus into the menu.
const menuAxes = {
  inset: [undefined, true],
  checked: [undefined, true],
  profile: ['andy', 'benoit'],
  userClass: [undefined, 'p-2'],
} as const;
type MenuInputs = Combination<typeof menuAxes>;
const openWithAClick = async ({ root }: Mounted) => {
  root.querySelector<HTMLElement>(BAR_TRIGGER)!.click();
  await settle();
};
const menuTemplate = ({ inset, checked, profile, userClass }: MenuInputs) => `
  <div t0Menubar aria-label="Main">
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger>View</button>
      <div t0MenubarContent ${attrs({ class: userClass })}>
        <div t0MenubarGroup>
          <div t0MenubarLabel ${attrs({ inset })}>Page</div>
          <div t0MenubarItem value="reload" shortcut="mod+r">Reload <span t0MenubarShortcut></span></div>
        </div>
        <div t0MenubarSeparator></div>
        <div t0MenubarCheckboxItem value="urls" ${attrs({ inset, defaultChecked: checked })}>Full URLs</div>
        <div t0MenubarRadioGroup defaultValue="${profile}">
          <div t0MenubarRadioItem value="andy" ${attrs({ inset })}>Andy</div>
          <div t0MenubarRadioItem value="benoit" ${attrs({ inset })}>Benoit</div>
        </div>
        <ng-container t0MenubarSub>
          <div t0MenubarSubTrigger ${attrs({ inset })}>Share</div>
          <div t0MenubarSubContent><div t0MenubarItem value="email">Email link</div></div>
        </ng-container>
      </div>
    </ng-container>
  </div>`;
const menuParts = ({ inset, checked, profile, userClass }: MenuInputs): PartContract[] => {
  const insetOf = { 'data-inset': present(inset) };
  const radio = (label: string, value: string): PartContract => ({
    part: 'MenubarRadioItem',
    selector: `[data-slot="menu-radio-item"][value="${value}"]`,
    role: 'menuitemradio',
    name: label,
    slot: 'menu-radio-item',
    attributes: { ...insetOf, 'aria-checked': String(profile === value) },
    classes: ['relative', 'pe-1.5', 'ps-7', 'data-inset:ps-7', 'data-disabled:opacity-50', ...HIGHLIGHTED],
  });
  return [
    { part: 'Menubar', selector: BAR, role: 'menubar', name: 'Main', slot: 'menubar', attributes: { 'data-open': '' } },
    {
      part: 'MenubarTrigger',
      selector: BAR_TRIGGER,
      role: 'menuitem',
      name: 'View',
      slot: 'menu-trigger',
      attributes: { 'aria-haspopup': 'menu', 'aria-expanded': 'true', 'data-open': '' },
    },
    {
      part: 'MenubarContent',
      selector: ROOT_CONTENT,
      role: 'menu',
      name: 'View',
      slot: 'menu-content',
      attributes: { hidden: null },
      classes: ['bg-popover', 'text-popover-foreground', 'w-(--anchor-width)', 'min-w-36', 'shadow-md', 'border-0', userClass ?? 'p-1'],
      absent: userClass ? ['p-1'] : [],
    },
    { part: 'MenubarGroup', selector: '[data-slot="menu-group"]', role: 'group', name: 'Page', slot: 'menu-group' },
    {
      part: 'MenubarLabel',
      selector: '[data-slot="menu-group-label"]',
      slot: 'menu-group-label',
      attributes: insetOf,
      classes: ['text-sm', 'font-medium', 'text-muted-foreground', 'data-inset:ps-7'],
    },
    { part: 'MenubarSeparator', selector: '[data-slot="menu-separator"]', role: 'separator', slot: 'menu-separator', classes: ['bg-border', 'h-px', '-mx-1', 'my-1'] },
    {
      part: 'MenubarShortcut',
      selector: '[data-slot="menu-shortcut"]',
      slot: 'menu-shortcut',
      attributes: { 'aria-hidden': 'true' },
      classes: ['ms-auto', 'text-muted-foreground', 'group-focus/menubar-item:text-accent-foreground'],
    },
    {
      part: 'MenubarCheckboxItem',
      selector: '[data-slot="menu-checkbox-item"]',
      role: 'menuitemcheckbox',
      name: 'Full URLs',
      slot: 'menu-checkbox-item',
      attributes: { ...insetOf, 'aria-checked': String(!!checked) },
      classes: ['relative', 'pe-1.5', 'ps-7', 'data-inset:ps-7', 'data-disabled:opacity-50', ...HIGHLIGHTED],
    },
    {
      part: 'MenubarCheckboxItem indicator',
      selector: '[data-slot="menu-checkbox-item"] > span',
      classes: ['pointer-events-none', 'absolute', 'start-1.5', 'size-4'],
    },
    {
      part: 'MenubarCheckboxItem check icon',
      selector: '[data-slot="menu-checkbox-item"] svg.lucide-check',
      count: checked ? 1 : 0,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
    },
    { part: 'MenubarRadioGroup', selector: '[data-slot="menu-radio-group"]', role: 'group', slot: 'menu-radio-group' },
    radio('Andy', 'andy'),
    radio('Benoit', 'benoit'),
    {
      part: 'MenubarRadioItem check icon',
      selector: `[data-slot="menu-radio-item"][value="${profile}"] svg.lucide-check`,
      slot: 'menu-item-indicator',
      attributes: { 'aria-hidden': 'true' },
    },
    { part: 'MenubarRadioItem check icon of the other item', selector: `[data-slot="menu-radio-item"]:not([value="${profile}"]) svg`, count: 0 },
    {
      part: 'MenubarSubTrigger',
      selector: SUB_TRIGGER,
      role: 'menuitem',
      name: 'Share',
      slot: 'menu-trigger',
      attributes: { ...insetOf, 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
      classes: ['px-1.5', 'data-inset:ps-7', 'data-open:bg-accent', 'data-open:text-accent-foreground', ...HIGHLIGHTED],
    },
    {
      part: 'MenubarSubTrigger chevron icon',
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
  <div t0Menubar aria-label="Main">
    <ng-container t0MenubarMenu [defaultOpen]="true">
      <button t0MenubarTrigger>File</button>
      <div t0MenubarContent>
        <ng-container t0MenubarSub [defaultOpen]="true">
          <div t0MenubarSubTrigger>Share</div>
          <div t0MenubarSubContent ${attrs({ class: userClass })}><div t0MenubarItem value="email">Email link</div></div>
        </ng-container>
      </div>
    </ng-container>
  </div>`;
const subParts = ({ userClass }: SubInputs): PartContract[] => [
  { part: 'MenubarSubTrigger', selector: SUB_TRIGGER, role: 'menuitem', name: 'Share', attributes: { 'aria-expanded': 'true', 'data-open': '' } },
  {
    part: 'MenubarSubContent',
    selector: SUB_CONTENT,
    role: 'menu',
    name: 'Share',
    slot: 'menu-content',
    attributes: { hidden: null },
    classes: ['bg-popover', 'w-auto', 'shadow-lg', 'border-0', userClass ?? 'min-w-32'],
    absent: ['w-(--anchor-width)', 'min-w-36', 'shadow-md', ...(userClass ? ['min-w-32'] : [])],
  },
  { part: 'MenubarItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, role: 'menuitem', name: 'Email link' },
];

// A menu with a MenubarContentHighlight, and the same menu without one, with the focus on one of its rows.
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
  <div t0Menubar aria-label="Main"><ng-container t0MenubarMenu>
    <button t0MenubarTrigger>Edit</button>
    <div t0MenubarContent>
      ${highlight ? `<span t0MenubarContentHighlight ${attrs({ class: userClass })}></span>` : ''}
      <div t0MenubarItem value="undo" ${attrs({ variant })}>Undo <span t0MenubarShortcut>Z</span></div>
      <div t0MenubarCheckboxItem value="wrap">Word wrap</div>
      <div t0MenubarRadioGroup defaultValue="spaces"><div t0MenubarRadioItem value="spaces">Spaces</div></div>
      <ng-container t0MenubarSub>
        <div t0MenubarSubTrigger>Find</div>
        <div t0MenubarSubContent><div t0MenubarItem value="file">In this file</div></div>
      </ng-container>
    </div>
  </ng-container></div>`;
const focusRow = async (mounted: Mounted, { row }: HighlightInputs) => {
  await openWithAClick(mounted);
  mounted.root.querySelector<HTMLElement>(ROWS[row])!.focus();
  await settle();
};
const highlightParts = ({ highlight, row, variant, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'MenubarContentHighlight',
    selector: '[data-slot="menubar-highlight-item"]',
    count: highlight ? 1 : 0,
    slot: 'menubar-highlight-item',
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
  { part: 'MenubarContent', selector: ROOT_CONTENT, attributes: { 'data-highlight': present(highlight) } },
  ...Object.entries(ROWS).map(([name, selector]) => ({
    part: `the ${name} row`,
    selector,
    attributes: { 'data-highlight-target': present(highlight && name === row) },
    classes: highlight ? FADE_ROW : [],
    absent: highlight ? [] : FADE_ROW,
  })),
  { part: 'MenubarShortcut', selector: '[data-slot="menu-shortcut"]', classes: highlight ? FADE : [], absent: highlight ? [] : FADE },
  // The submenu has no highlight, whatever the menu around it has.
  { part: 'MenubarItem in the submenu', selector: `${SUB_CONTENT} [data-slot="menu-item"]`, classes: HIGHLIGHTED, absent: FADE_ROW },
];

// A bar with a MenubarHighlight, and the same bar without one: with nothing in it reached, with the mouse on
// its second trigger, and with its first menu open.
const barHighlightAxes = { highlight: [true, undefined], at: ['rest', 'hover', 'open'], userClass: [undefined, 'bg-primary'] } as const;
type BarHighlightInputs = Combination<typeof barHighlightAxes>;
const barHighlightTemplate = ({ highlight, userClass }: BarHighlightInputs) => `
  <div t0Menubar aria-label="Main">
    ${highlight ? `<span t0MenubarHighlight ${attrs({ class: userClass })}></span>` : ''}
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger id="file">File</button>
      <div t0MenubarContent><div t0MenubarItem value="new">New</div></div>
    </ng-container>
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger id="edit">Edit</button>
      <div t0MenubarContent><div t0MenubarItem value="undo">Undo</div></div>
    </ng-container>
  </div>`;
const reachTrigger = async (mounted: Mounted, { at }: BarHighlightInputs) => {
  if (at === 'open') await openWithAClick(mounted);
  if (at === 'hover') mounted.root.querySelector('#edit')!.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  await settle();
};
const barHighlightParts = ({ highlight, at, userClass }: BarHighlightInputs): PartContract[] => [
  {
    part: 'MenubarHighlight',
    selector: '[data-slot="menubar-highlight"]',
    count: highlight ? 1 : 0,
    slot: 'menubar-highlight',
    attributes: { 'aria-hidden': 'true', 'data-visible': present(at !== 'rest') },
    classes: ['-z-10', userClass ?? 'bg-muted'],
    absent: userClass ? ['bg-muted'] : [],
  },
  {
    part: 'Menubar',
    selector: BAR,
    attributes: { 'data-highlight': present(highlight) },
    classes: ['group/menubar', 'data-highlight:relative', 'data-highlight:isolate'],
  },
  ...(['file', 'edit'] as const).map((id) => ({
    part: `the ${id} trigger`,
    selector: `#${id}`,
    attributes: {
      'data-highlight-target': present(highlight && at === (id === 'file' ? 'open' : 'hover')),
      'data-reached': present(highlight && at === 'hover' && id === 'edit'),
    },
    classes: ['group-data-highlight/menubar:hover:bg-transparent', 'group-data-highlight/menubar:aria-expanded:bg-transparent'],
  })),
  // The highlight of the bar is not one of its menus.
  { part: 'MenubarItem', selector: '[data-slot="menu-item"]', count: 2, classes: HIGHLIGHTED, absent: FADE_ROW },
];

describe('Menubar rules: K3', () => {
  it('K3: Menubar and MenubarTrigger hold their contract for every orientation, disabled state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'menubar', axes: barAxes, imports, template: barTemplate, parts: barParts }));
  });

  it('K3: MenubarItem holds its contract for every variant, inset, disabled and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'menubar', axes: itemAxes, imports, template: itemTemplate, parts: itemParts }));
  });

  it('K3: the parts of an open menu hold their contract for every combination of inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'menubar', axes: menuAxes, imports, template: menuTemplate, parts: menuParts, prepare: openWithAClick }),
    );
  });

  it('K3: an open submenu holds its contract', async ({ task }) => {
    holds(task, await checkVariants({ component: 'menubar', axes: subAxes, imports, template: subTemplate, parts: subParts }));
  });

  it('K3: a MenubarContentHighlight marks the row with the focus, and a menu without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'menubar', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: focusRow }),
    );
  });

  it('catches a broken row: a MenubarSubTrigger that hosts nothing for a highlight', async ({ task }) => {
    const Broken = forkPart(MenubarSubTrigger, (config) => ({
      ...config,
      hostDirectives: config.hostDirectives!.filter((entry) => typeof entry !== 'function' && entry.directive === MenuSubTriggerPrimitive),
    }));
    const result = await checkVariants({
      component: 'menubar',
      axes: highlightAxes,
      imports: swap(imports, MenubarSubTrigger, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: focusRow,
    });
    catches(task, result, /the sub row \[highlight=true, row=sub.*data-highlight-target is null, expected ""/);
  });

  it('K3: a MenubarHighlight marks the trigger of the open menu or the one that was reached, and a bar without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({
        component: 'menubar',
        axes: barHighlightAxes,
        imports,
        template: barHighlightTemplate,
        parts: barHighlightParts,
        prepare: reachTrigger,
      }),
    );
  });

  it('catches a broken trigger: a MenubarTrigger that does not say the mouse reached it', async ({ task }) => {
    const Broken = forkPart(MenubarTrigger, withHost('(pointerenter)', undefined));
    const result = await checkVariants({
      component: 'menubar',
      axes: barHighlightAxes,
      imports: swap(imports, MenubarTrigger, Broken),
      template: barHighlightTemplate,
      parts: barHighlightParts,
      prepare: reachTrigger,
    });
    catches(task, result, /the edit trigger \[highlight=true, at=hover.*data-highlight-target is null, expected ""/);
  });

  it('catches a broken orientation: a Menubar that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(Menubar, withoutInput(MenubarPrimitive, 'orientation'));
    const result = await checkVariants({ component: 'menubar', axes: barAxes, imports: swap(imports, Menubar, Broken), template: barTemplate, parts: barParts });
    catches(task, result, /Menubar \[orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken variant: a MenubarItem that does not bind data-variant', async ({ task }) => {
    const Broken = forkPart(MenubarItem, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({
      component: 'menubar',
      axes: itemAxes,
      imports: swap(imports, MenubarItem, Broken),
      template: itemTemplate,
      parts: itemParts,
    });
    catches(task, result, /MenubarItem \[variant=destructive, .*data-variant is null, expected "destructive"/);
  });

  it('catches a broken inset: a MenubarSubTrigger that does not bind data-inset', async ({ task }) => {
    const Broken = forkPart(MenubarSubTrigger, withHost('[attr.data-inset]', undefined));
    const result = await checkVariants({
      component: 'menubar',
      axes: menuAxes,
      imports: swap(imports, MenubarSubTrigger, Broken),
      template: menuTemplate,
      parts: menuParts,
      prepare: openWithAClick,
    });
    catches(task, result, /MenubarSubTrigger \[inset=true, .*data-inset is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0Menubar aria-label="Main">
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger>File</button>
      <div t0MenubarContent>
        <div t0MenubarItem value="new">New</div>
        <ng-container t0MenubarSub>
          <div t0MenubarSubTrigger>Share</div>
          <div t0MenubarSubContent>
            <div t0MenubarItem value="email">Email</div>
          </div>
        </ng-container>
        <div t0MenubarItem value="print" disabled>Print</div>
      </div>
    </ng-container>
    <ng-container t0MenubarMenu>
      <button t0MenubarTrigger>Edit</button>
      <div t0MenubarContent>
        <div t0MenubarItem value="undo">Undo</div>
      </div>
    </ng-container>
  </div>
  <button>After</button>`;

const BARS = ['File', 'Edit'] as const;
type Bar = (typeof BARS)[number];
const ITEMS: Readonly<Record<Bar, readonly string[]>> = { File: ['New', 'Share', 'Print'], Edit: ['Undo'] };
type Focus = 'page' | 'menu' | 'Before' | 'After' | Bar | 'New' | 'Share' | 'Print' | 'Email' | 'Undo';

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, [role^="menuitem"]')].find((element) => labelOf(element) === name);
const menuOf = (body: HTMLElement, trigger: string) => {
  const menu = control(trigger)(body)?.nextElementSibling;
  return menu && menu.getAttribute('data-slot') === 'menu-content' && !isHidden(menu) ? menu : null;
};
const subMenu = (body: HTMLElement) => menuOf(body, 'Share');
const openBar = (body: HTMLElement): Bar | null => BARS.find((bar) => menuOf(body, bar)) ?? null;
const focusOf = (body: HTMLElement): Focus => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return active.getAttribute('role') === 'menu' ? 'menu' : (labelOf(active) as Focus);
};

// What the page does not show: `origin`, the control that had focus when the bar's first menu
// opened. ui-sdk returns focus there when a key or an item closes the menu, also after an arrow key
// or a press moved to another menu of the bar: see `the known focus return` at the end of this
// file. The steps record it, `observe` makes it part of a state, and the steps that close a menu
// are left out while it is not the open menu's own trigger.
// `pointed` is the trigger whose menu the pointer opened by resting on it: a press on that trigger
// then keeps the menu open, as ui-sdk's docs say.
const session: {
  origin: Focus | null;
  pointed: Bar | null;
  pending: { open: Bar | null; focus: Focus; rested: boolean } | null;
} = { origin: null, pointed: null, pending: null };
const sync = (body: HTMLElement) => {
  const { pending } = session;
  if (!pending) return;
  session.pending = null;
  const open = openBar(body);
  const switched = !!open && !!pending.open && open !== pending.open && pending.rested;
  session.pointed = switched ? open : null;
  if (!open) session.origin = null;
  else if (!pending.open) session.origin = pending.focus === 'page' ? open : pending.focus;
  // Resting the pointer on another trigger is the one move between menus that ui-sdk follows.
  else if (switched) session.origin = open;
};
const returnsElsewhere = (body: HTMLElement) => {
  sync(body);
  return session.origin !== null && session.origin !== openBar(body);
};
const recorded = (step: Step, rested = false): Step => ({
  name: step.name,
  enabled: (body) => {
    sync(body);
    return step.enabled?.(body) ?? true;
  },
  run: async (user, body) => {
    sync(body);
    session.pending = { open: openBar(body), focus: focusOf(body), rested };
    await step.run(user, body);
  },
});
/** A step that closes the bar's menu and returns focus. Left out while focus would return elsewhere. */
const closing = (step: Step, closes: (body: HTMLElement) => boolean, guarded: boolean): Step =>
  guarded ? { ...step, enabled: (body) => (step.enabled?.(body) ?? true) && !(closes(body) && returnsElsewhere(body)) } : step;

type Find = (body: HTMLElement) => Element | null | undefined;
/** See the scope note at the top: these presses are left out while the submenu is open. */
const whileSubmenuClosed =
  (find: Find): Find =>
  (body) =>
    subMenu(body) ? null : find(body);
const always = (find: Find): Find => find;

// ui-sdk switches to the menu of a trigger the pointer rests on, not of one it crosses. The docs
// give no time, so this waits longer than any delay ui-sdk documents for a menu.
const REST_MS = 1000;
// The pointer comes from a point away from every part, so the step does the same wherever an
// earlier press left the pointer.
const rest = (label: string, find: Find): Step => {
  const leave = unhover(label, find);
  const move = hover(label, find);
  return {
    name: `rest on ${label}`,
    enabled: move.enabled,
    run: async (user, body) => {
      await leave.run(user, body);
      await move.run(user, body);
      await vi.advanceTimersByTimeAsync(REST_MS);
    },
  };
};
// A press leaves the pointer on the submenu trigger, and ui-sdk opens a submenu the pointer rests
// on. This waits that out, so a key that follows the press meets no timer of the pointer.
const thenRests = (step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    await step.run(user, body);
    await vi.advanceTimersByTimeAsync(REST_MS);
  },
});

const inAMenu = (body: HTMLElement) => openBar(body) !== null;
const onAnItemThatCloses = (body: HTMLElement) => ['New', 'Email', 'Undo'].includes(focusOf(body));
const stepsFor = (guard: (find: Find) => Find, guarded: boolean): Step[] =>
  [
    closing(press('Enter'), onAnItemThatCloses, guarded),
    closing(press('Space'), onAnItemThatCloses, guarded),
    closing(press('Escape'), (body) => inAMenu(body) && focusOf(body) !== 'Email', guarded),
    press('ArrowDown'),
    press('ArrowUp'),
    press('ArrowRight'),
    press('ArrowLeft'),
    press('Home'),
    press('End'),
    press('Tab'),
    press('Shift+Tab'),
    click('File', guard(control('File'))),
    click('Edit', guard(control('Edit'))),
    closing(click('New', guard(control('New'))), inAMenu, guarded),
    thenRests(click('Share', control('Share'))),
    closing(click('Email', control('Email')), inAMenu, guarded),
    click('Print', guard(control('Print'))),
    closing(click('Undo', control('Undo')), inAMenu, guarded),
    clickOutside(),
  ]
    .map((step) => recorded(step))
    .concat([recorded(rest('File', guard(control('File'))), true), recorded(rest('Edit', guard(control('Edit'))), true)]);
const steps = stepsFor(whileSubmenuClosed, true);

// The reference model, from the WAI-ARIA menubar pattern and ui-sdk's menubar docs. The bar is one
// tab stop, on the trigger used last. On a trigger, ArrowRight and ArrowLeft move to the other
// trigger and wrap, Home and End go to the first and the last, Enter, Space and ArrowDown open the
// menu on its first item and ArrowUp on its last. A press on a trigger opens its menu with focus
// on the menu itself, and a press on the trigger of the open menu closes it. In an open menu the
// vertical arrows wrap, and a disabled item takes focus and does nothing. ArrowRight and ArrowLeft
// on an item with no submenu open the next and the previous menu of the bar on its first item, as
// does ArrowRight on an item of a submenu. ArrowRight, Enter and Space on the submenu trigger open
// the submenu on its first item, and ArrowLeft and Escape close only the submenu. A plain item
// and Escape close the menu and put focus on its trigger. Tab closes the menu and leaves the bar.
// While a menu is open, resting the pointer on the other trigger opens its menu instead, and
// resting on a trigger while every menu is closed opens nothing. Where focus lands after a press
// outside is the browser's: jsdom puts it on the page.
// `page` is focus outside every control, `menu` is focus on the menu itself.
interface State {
  /** The trigger whose menu is open. */
  readonly open: Bar | null;
  readonly submenu: boolean;
  readonly focus: Focus;
  /** The trigger that holds the bar's one tab stop. */
  readonly stop: Bar;
  /** The trigger whose menu the pointer opened by resting on it, until the next step. */
  readonly pointed: Bar | null;
}
const INITIAL: State = { open: null, submenu: false, focus: 'File', stop: 'File', pointed: null };
const other = (bar: Bar): Bar => (bar === 'File' ? 'Edit' : 'File');
const isBar = (focus: Focus): focus is Bar => (BARS as readonly Focus[]).includes(focus);
const MOVES: Readonly<Record<string, (at: number, length: number) => number>> = {
  'press ArrowDown': (at, length) => (at + 1) % length,
  'press ArrowUp': (at, length) => (at === -1 ? length - 1 : (at - 1 + length) % length),
  'press Home': () => 0,
  'press End': (_at, length) => length - 1,
};

const model: Model<State> = {
  initial: INITIAL,
  next(before, step) {
    if (before.pointed && step === `click ${before.pointed}`) return { ...before, focus: 'menu', pointed: null };
    const state: State = { ...before, pointed: null };
    const closed = (focus: Focus): State => ({ ...state, open: null, submenu: false, focus, stop: isBar(focus) ? focus : state.stop });
    const opened = (bar: Bar, focus: Focus): State => ({ ...state, open: bar, submenu: false, focus, stop: bar });
    const activates = step === 'press Enter' || step === 'press Space';
    if (!state.open) {
      const page: readonly Focus[] = ['Before', state.stop, 'After'];
      const tab = (by: 1 | -1): Focus => {
        const at = page.indexOf(state.focus);
        if (at === -1) return by === 1 ? 'Before' : 'After';
        return page[at + by] ?? 'page';
      };
      if (step === 'click File') return opened('File', 'menu');
      if (step === 'click Edit') return opened('Edit', 'menu');
      if (step === 'click outside') return { ...state, focus: 'page' };
      if (step === 'press Tab') return { ...state, focus: tab(1) };
      if (step === 'press Shift+Tab') return { ...state, focus: tab(-1) };
      if (!isBar(state.focus)) return state;
      const bar = state.focus;
      if (step === 'press ArrowRight' || step === 'press ArrowLeft') return closed(other(bar));
      if (step === 'press Home') return closed('File');
      if (step === 'press End') return closed('Edit');
      if (activates || step === 'press ArrowDown') return opened(bar, ITEMS[bar][0] as Focus);
      if (step === 'press ArrowUp') return opened(bar, ITEMS[bar].at(-1) as Focus);
      return state;
    }
    const bar = state.open;
    const items = ITEMS[bar];
    if (step === 'press Tab') return closed('After');
    if (step === 'press Shift+Tab') return closed('Before');
    if (step === 'click outside') return closed('page');
    if (step === 'click Email') return closed('File');
    if (step === 'click Undo') return closed('Edit');
    if (step === 'click Share') return { ...state, submenu: true, focus: 'Share' };
    if (state.focus === 'Email') {
      if (activates) return closed('File');
      if (step === 'press Escape' || step === 'press ArrowLeft') return { ...state, submenu: false, focus: 'Share' };
      if (step === 'press ArrowRight') return opened('Edit', 'Undo');
      return state;
    }
    // Focus is on the open menu or one of its own items. The submenu can be open with focus on its trigger.
    if (step === `click ${bar}`) return closed(bar);
    if (step === `rest on ${other(bar)}`) return { ...opened(other(bar), 'menu'), pointed: other(bar) };
    if (step === `click ${other(bar)}`) return opened(other(bar), 'menu');
    if (step === 'click New') return closed('File');
    if (step === 'click Print') return { ...state, focus: 'Print' };
    if (step === 'press Escape') return state.submenu ? { ...state, submenu: false } : closed(bar);
    const move = MOVES[step];
    if (move) return { ...state, submenu: false, focus: items[move(items.indexOf(state.focus), items.length)] as Focus };
    if (state.focus === 'Share' && (activates || step === 'press ArrowRight')) return { ...state, submenu: true, focus: 'Email' };
    if (step === 'press ArrowRight' || step === 'press ArrowLeft') return opened(other(bar), ITEMS[other(bar)][0] as Focus);
    if (activates && (state.focus === 'New' || state.focus === 'Undo')) return closed(bar);
    return state;
  },
  view(body) {
    sync(body);
    return {
      open: openBar(body),
      submenu: !!subMenu(body),
      focus: focusOf(body),
      stop: BARS.find((bar) => control(bar)(body)?.getAttribute('tabindex') === '0') ?? ('none' as Bar),
      pointed: session.pointed,
    };
  },
};

// MENU leaves the one-tab-stop invariant out, because the items of an open menu all have
// tabindex -1. A menubar is a composite of its triggers, so this asks it of the bar alone.
const theBarIsOneTabStop: Invariant = {
  name: 'the menubar is one tab stop',
  check: ({ body }) => {
    for (const bar of body.querySelectorAll('[role=menubar]')) {
      const triggers = [...bar.querySelectorAll('[role=menuitem]')].filter((item) => item.closest('[role=menu]') === null);
      const stops = triggers.filter((trigger) => (trigger as HTMLElement).tabIndex === 0);
      if (stops.length !== 1)
        return `${describeElement(bar)} has ${stops.length} triggers with tabindex 0 (${stops.map(labelOf).join(', ') || 'none'}), expected one`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'menubar',
  mount: () => {
    session.origin = null;
    session.pointed = null;
    session.pending = null;
    return mount(fixture, parts);
  },
  // Focus starts on the first trigger, as it would for someone who tabbed to the bar.
  start: [press('Tab'), press('Tab')],
  steps: withSteps,
  invariants: [...MENU, theBarIsOneTabStop],
  observe: (body: HTMLElement) => {
    sync(body);
    return `${ariaSnapshot(body)}\n#origin ${session.origin}\n#pointed ${session.pointed}`;
  },
});

// One exploration mounts the fixture about 700 times. That takes about 20 seconds on a quiet
// machine and more than 3 minutes on one that runs other test suites at the same time.
const EXPLORE_MS = 600_000;

describe('Menubar rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore({ ...exploration(imports), model }));
  }, EXPLORE_MS);

  it('catches a broken disabled item: a MenubarItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(MenubarItem, withoutInput(MenuItemPrimitive, 'disabled'));
    const result = await explore({ ...exploration(swap(imports, MenubarItem, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":"File","submenu":false,"focus":"Print"[\s\S]*(press (Enter|Space)|click Print)$/);
  }, EXPLORE_MS);

  it('catches a broken submenu: a MenubarSubTrigger that does not compose the ui-sdk MenuSubTrigger', async ({ task }) => {
    const Broken = forkPart(MenubarSubTrigger, withoutHostDirective(MenuSubTriggerPrimitive));
    const result = await explore({ ...exploration(swap(imports, MenubarSubTrigger, Broken)), model });
    catches(task, result, /reference model: the model expects \{"open":"File","submenu":(true|false),"focus":"(Share|Email)"/);
  }, EXPLORE_MS);

  it('catches a broken tab stop: a MenubarTrigger that does not compose the ui-sdk MenuTrigger', async ({ task }) => {
    const Broken = forkPart(MenubarTrigger, withoutHostDirective(MenuTriggerPrimitive));
    const result = await explore({ ...exploration(swap(imports, MenubarTrigger, Broken)), model });
    catches(task, result, /^the menubar is one tab stop: menubar "Main" has 0 triggers with tabindex 0 \(none\), expected one/);
  }, EXPLORE_MS);

  // MENU finds the trigger of a menu by `aria-controls`, and checks nothing for a menu no trigger
  // names. This confirms that the real parts name each menu, so the focus-return check runs.
  it('names each open menu in the aria-controls of its trigger, which is how MENU finds the trigger', async () => {
    await mount(fixture, imports);
    const body = document.body;
    const file = control('File')(body) as HTMLElement;
    file.click();
    await settle();
    const share = control('Share')(body) as HTMLElement;
    share.click();
    await settle();
    const [root, sub] = [menuOf(body, 'File')!, subMenu(body)!];
    expect([root.id, sub.id].every(Boolean)).toBe(true);
    expect(file.getAttribute('aria-controls')).toBe(root.id);
    expect(share.getAttribute('aria-controls')).toBe(sub.id);
    expect(aKeyThatClosesAMenuReturnsFocus.before!(body)).toEqual([
      { menu: root, trigger: file },
      { menu: sub, trigger: share },
    ]);
  });

  // No model here, so only an invariant can report the break.
  it('catches a broken focus return: a MenubarTrigger that gives focus away as soon as it gets it', async ({ task }) => {
    const Broken = forkPart(MenubarTrigger, withHost('(focus)', '$event.target.blur()'));
    const result = await explore(exploration(swap(imports, MenubarTrigger, Broken)));
    catches(
      task,
      result,
      /^a key that closes a menu returns focus to its trigger: press Escape closed menu-content, and focus is on [^,]+, not on its trigger menu-trigger "(File|Edit)"/,
    );
  }, EXPLORE_MS);

  // The known focus loss, a finding about @ui-sdk/angular 0.1.0-beta.25 and not about these parts.
  // dropdown-menu and context-menu pin the same one. With the submenu open and focus on its item,
  // a press on an item of the parent menu closes the submenu, runs nothing, and leaves focus on the
  // page while the parent menu stays open.
  // This test pins the finding. When it fails, ui-sdk has changed: drop `whileSubmenuClosed` from
  // `steps`, model the press, and delete this test.
  it('still loses focus when a parent item is pressed while focus is in the submenu', async () => {
    const result = await explore(exploration(imports, stepsFor(always, true)));
    const loss = result.violations.find((violation) => violation.rule === focusStaysInTheOpenMenu.name);
    expect(loss?.message).toContain('focus is on the page body');
    expect(loss?.trace.at(-1)).toMatch(/^click (File|Edit|New|Print)$/);
  }, EXPLORE_MS);

  // The known focus return, a finding about @ui-sdk/angular 0.1.0-beta.25 and not about these
  // parts: raw `uiMenubar` and `uiMenu` directives do the same in jsdom. When a key or an item
  // closes a menu of the bar, focus goes to the control that had focus when the bar's first menu
  // opened, not to the trigger of the menu that closed. ui-sdk's menubar docs say that Escape and a
  // chosen item focus the menu's own trigger.
  // Steps: press Enter -> press ArrowRight -> press Escape. The Edit menu closes and focus is on File.
  // This test pins the finding. When it fails, ui-sdk has changed: drop `closing` and `origin`,
  // and delete this test.
  it('still returns focus to where the first menu opened from, not to the trigger of the menu that closed', async () => {
    const result = await explore(exploration(imports, stepsFor(whileSubmenuClosed, false)));
    const stray = result.violations.find((violation) => violation.rule === aKeyThatClosesAMenuReturnsFocus.name);
    expect(stray?.message).toMatch(/closed menu-content, and focus is on .+, not on its trigger menu-trigger "(File|Edit)"/);
  }, EXPLORE_MS);
});
