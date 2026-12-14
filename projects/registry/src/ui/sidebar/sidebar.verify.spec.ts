// K3 and K4 for sidebar.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a sidebar whose classes read a hook that is not
// there, so it never collapses on screen, a menu button that draws as the wrong variant, or an active
// button that drops its background with no SidebarMenuHighlight behind it.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a trigger, a rail or the shortcut that
// leaves the panel where it was, a cookie that says the opposite of the panel, a keyboard user
// who tabs into the rail, a sheet that keeps focus when it closes, or a highlight that stays behind a
// button the focus has left.
// K4 scope: three fixtures in jsdom. The third is a menu with `highlight="hover"`, whose highlight is
// behind the button with the focus. One is a wide viewport: a sidebar that collapses to icons, with
// a link, a rail and a trigger. The other is a narrow viewport: the same parts, where the sidebar
// is a sheet. `matchMedia` is a stub that answers once, and the cookie is cleared before each mount.
// Not covered: a viewport that crosses 768px while the page is open, a controlled `open`, Command+B
// on an Apple device (jsdom is not one, so `mod` is Control), a cookie read back on the next visit
// (the app reads it and passes `defaultOpen`), layout, and what the classes paint in each state. Where a
// highlight is on the page is measured in a browser by verification/motion/sidebar.test.ts.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { Highlight } from '@/lib/highlight';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  SIDEBAR_COOKIE_NAME,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
  sidebarMenuButtonVariants,
  type SidebarCollapsible,
  type SidebarMenuButtonSize,
  type SidebarMenuButtonVariant,
  type SidebarMenuSubButtonSize,
  type SidebarSide,
  type SidebarVariant,
} from './sidebar';
import { scaled } from '../../../testing/timeouts';

const imports = [
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
];

/** jsdom has no `matchMedia`. The sidebar asks it once whether the viewport is narrower than 768px. */
const viewport = (narrow: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: narrow, addEventListener: () => {}, removeEventListener: () => {} }));
const clearCookie = () => {
  document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
};
const tokens = (classes: string) => classes.split(' ').filter(Boolean);

// ---- K3 ----------------------------------------------------------------------------------

const rootAxes = {
  side: [undefined, ...allOf<SidebarSide>()(['left', 'right'])],
  variant: [undefined, ...allOf<SidebarVariant>()(['sidebar', 'floating', 'inset'])],
  collapsible: [undefined, ...allOf<SidebarCollapsible>()(['offcanvas', 'icon', 'none'])],
  defaultOpen: [undefined, true, false],
  userClass: [undefined, 'top-14'],
} as const;
type RootInputs = Combination<typeof rootAxes>;
const rootTemplate = ({ side, variant, collapsible, defaultOpen, userClass }: RootInputs) => `
  <div t0SidebarProvider ${attrs({ defaultOpen })}>
    <aside t0Sidebar aria-label="Main navigation" ${attrs({ side, variant, collapsible, class: userClass, containerClass: userClass })}>
      <div t0SidebarContent></div>
      <button t0SidebarRail></button>
    </aside>
    <main t0SidebarInset><button t0SidebarTrigger></button></main>
  </div>`;
const rootParts = (inputs: RootInputs): PartContract[] => {
  const { side = 'left', variant = 'sidebar', collapsible = 'offcanvas', defaultOpen = true, userClass } = inputs;
  const fixed = collapsible === 'none';
  const padded = variant === 'floating' || variant === 'inset';
  const user = userClass ? [userClass] : [];
  return [
    {
      part: 'SidebarProvider',
      selector: '[data-slot="sidebar-wrapper"]',
      slot: 'sidebar-wrapper',
      classes: ['group/sidebar-wrapper', 'flex', 'min-h-svh', 'w-full'],
    },
    {
      part: 'Sidebar',
      selector: '[data-slot="sidebar"]',
      slot: 'sidebar',
      attributes: fixed
        ? { 'data-state': null, 'data-collapsible': null, 'data-variant': null, 'data-side': null }
        : {
            'data-state': defaultOpen ? 'expanded' : 'collapsed',
            'data-collapsible': defaultOpen ? '' : collapsible,
            'data-variant': variant,
            'data-side': side,
          },
      classes: [...(fixed ? ['flex', 'h-full', 'w-(--sidebar-width)', 'bg-sidebar'] : ['group', 'peer', 'hidden', 'md:block']), 'text-sidebar-foreground', ...user],
      absent: fixed ? ['peer', 'hidden'] : ['bg-sidebar', 'contents'],
    },
    {
      part: 'Sidebar gap',
      selector: '[data-slot="sidebar"] > [data-slot="sidebar-gap"]',
      count: fixed ? 0 : 1,
      classes: [
        'w-(--sidebar-width)',
        'duration-motion-moderate',
        'ease-motion-linear',
        padded
          ? 'group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]'
          : 'group-data-[collapsible=icon]:w-(--sidebar-width-icon)',
      ],
    },
    {
      part: 'Sidebar container',
      selector: '[data-slot="sidebar"] > [data-slot="sidebar-container"]',
      count: fixed ? 0 : 1,
      attributes: { 'data-side': side },
      classes: [
        'fixed',
        'h-svh',
        'duration-motion-moderate',
        'ease-motion-linear',
        ...(padded ? ['p-2'] : ['group-data-[side=left]:border-e', 'group-data-[side=right]:border-s']),
        ...user,
      ],
      absent: padded ? ['group-data-[side=left]:border-e'] : ['p-2'],
    },
    {
      part: 'Sidebar inner',
      selector: '[data-slot="sidebar-container"] > [data-slot="sidebar-inner"]',
      count: fixed ? 0 : 1,
      attributes: { 'data-sidebar': 'sidebar' },
      classes: ['flex', 'size-full', 'flex-col', 'bg-sidebar'],
    },
    {
      part: 'SidebarContent',
      selector: fixed ? '[data-slot="sidebar"] > [data-slot="sidebar-content"]' : '[data-slot="sidebar-inner"] > [data-slot="sidebar-content"]',
      slot: 'sidebar-content',
    },
    {
      part: 'SidebarRail',
      selector: '[data-sidebar="rail"]',
      role: 'button',
      name: 'Toggle Sidebar',
      slot: 'button',
      attributes: { tabindex: '-1', title: 'Toggle Sidebar', 'data-agent-hidden': '', type: 'button' },
      classes: ['absolute', 'inset-y-0', 'w-4', 'ease-motion-linear'],
    },
    {
      part: 'SidebarInset',
      selector: '[data-slot="sidebar-inset"]',
      role: 'main',
      slot: 'sidebar-inset',
      classes: ['relative', 'flex', 'w-full', 'flex-1', 'flex-col', 'bg-background'],
    },
  ];
};

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const triggerAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, '-ms-1'] } as const;
type TriggerInputs = Combination<typeof triggerAxes>;
const triggerTemplate = ({ variant, size, userClass }: TriggerInputs) => `
  <div t0SidebarProvider>
    <main t0SidebarInset><button t0SidebarTrigger ${attrs({ variant, size, class: userClass })}></button></main>
  </div>`;
const triggerParts = ({ variant = 'ghost', size = 'icon-sm', userClass }: TriggerInputs): PartContract[] => [
  {
    part: 'SidebarTrigger',
    selector: '[data-sidebar="trigger"]',
    role: 'button',
    name: 'Toggle Sidebar',
    slot: 'button',
    attributes: { 'data-variant': variant, 'data-size': size, type: 'button' },
    classes: tokens(override(buttonVariants({ variant, size }), userClass)),
  },
  { part: 'SidebarTrigger icon', selector: '[data-sidebar="trigger"] > svg', attributes: { 'aria-hidden': 'true' } },
];

const buttonAxes = {
  element: ['a', 'button'],
  variant: [undefined, ...allOf<SidebarMenuButtonVariant>()(['default', 'outline'])],
  size: [undefined, ...allOf<SidebarMenuButtonSize>()(['default', 'sm', 'lg'])],
  isActive: [undefined, true, false],
  disabled: [undefined, true, false],
  userClass: [undefined, 'h-9'],
} as const;
type ButtonInputs = Combination<typeof buttonAxes>;
const buttonTemplate = ({ element, variant, size, isActive, disabled, userClass }: ButtonInputs) => `
  <div t0SidebarProvider>
    <aside t0Sidebar aria-label="Main navigation">
      <ul t0SidebarMenu>
        <li t0SidebarMenuItem>
          <${element} t0SidebarMenuButton ${element === 'a' ? 'href="#"' : ''} ${attrs({ variant, size, isActive, disabled, class: userClass })}>Inbox</${element}>
        </li>
      </ul>
    </aside>
  </div>`;
const buttonParts = ({ element, variant = 'default', size = 'default', isActive = false, disabled = false, userClass }: ButtonInputs): PartContract[] => [
  {
    part: 'SidebarMenuButton',
    selector: '[data-sidebar="menu-button"]',
    role: element === 'a' ? 'link' : 'button',
    name: 'Inbox',
    slot: 'button',
    attributes: {
      'data-size': size,
      'data-active': isActive ? '' : null,
      'data-disabled': disabled ? '' : null,
    },
    classes: tokens(override(sidebarMenuButtonVariants({ variant, size }), userClass)),
    absent: userClass ? ['h-8', 'h-7', 'h-12'] : variant === 'default' ? ['bg-background'] : [],
  },
  { part: 'SidebarMenuItem', selector: '[data-slot="sidebar-menu-item"]', role: 'listitem', slot: 'sidebar-menu-item', classes: ['group/menu-item', 'relative'] },
  { part: 'SidebarMenu', selector: '[data-slot="sidebar-menu"]', role: 'list', slot: 'sidebar-menu', classes: ['flex', 'w-full', 'min-w-0', 'flex-col'], attributes: { 'data-highlight': null } },
];

// What a button writes for the highlight behind it, and a sub menu for its own and for the panel around it.
const SUB_BUTTON = '-translate-x-px group-data-highlight/menu-sub:translate-x-0';
const ON_HIGHLIGHT =
  'data-highlight-target:not-data-active:bg-transparent data-highlight-target:not-data-active:text-sidebar-accent-foreground data-highlight-target:data-active:not-hover:bg-transparent';
const SUB =
  'group/menu-sub data-highlight:relative data-highlight:isolate [.motion-collapse>&]:transition-opacity [.motion-collapse>&]:duration-motion-effects [.motion-collapse>&]:ease-motion-effects ' +
  '[.motion-collapse:is([data-starting-style],[data-ending-style])>&]:opacity-0';

const smallAxes = {
  showOnHover: [undefined, true, false],
  size: [undefined, ...allOf<SidebarMenuSubButtonSize>()(['sm', 'md'])],
  isActive: [undefined, true, false],
  showIcon: [undefined, true, false],
  userClass: [undefined, 'mt-auto'],
} as const;
type SmallInputs = Combination<typeof smallAxes>;
const smallTemplate = ({ showOnHover, size, isActive, showIcon, userClass }: SmallInputs) => `
  <div t0SidebarProvider>
    <aside t0Sidebar aria-label="Main navigation">
      <div t0SidebarHeader ${attrs({ class: userClass })}><input t0SidebarInput aria-label="Search" ${attrs({ class: userClass })} /></div>
      <div t0SidebarContent ${attrs({ class: userClass })}>
        <div t0SidebarGroup ${attrs({ class: userClass })}>
          <div t0SidebarGroupLabel ${attrs({ class: userClass })}>Projects</div>
          <button t0SidebarGroupAction aria-label="Add project" ${attrs({ class: userClass })}></button>
          <div t0SidebarGroupContent ${attrs({ class: userClass })}>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem>
                <button t0SidebarMenuAction aria-label="Options" ${attrs({ showOnHover, class: userClass })}></button>
                <div t0SidebarMenuBadge ${attrs({ class: userClass })}>24</div>
                <ul t0SidebarMenuSub ${attrs({ class: userClass })}>
                  <li t0SidebarMenuSubItem ${attrs({ class: userClass })}>
                    <a t0SidebarMenuSubButton href="#" ${attrs({ size, isActive, class: userClass })}>Tokens</a>
                  </li>
                </ul>
              </li>
              <li t0SidebarMenuItem><div t0SidebarMenuSkeleton ${attrs({ showIcon, class: userClass })}></div></li>
            </ul>
          </div>
        </div>
        <div t0SidebarSeparator ${attrs({ class: userClass })}></div>
      </div>
      <div t0SidebarFooter ${attrs({ class: userClass })}>Signed in</div>
    </aside>
  </div>`;
const smallParts = ({ showOnHover = false, size = 'md', isActive = false, showIcon = false, userClass }: SmallInputs): PartContract[] => {
  const user = userClass ? [userClass] : [];
  return [
    { part: 'SidebarHeader', selector: '[data-slot="sidebar-header"]', slot: 'sidebar-header', attributes: { 'data-sidebar': 'header' }, classes: ['flex', 'flex-col', 'gap-2', 'p-2', ...user] },
    { part: 'SidebarFooter', selector: '[data-slot="sidebar-footer"]', slot: 'sidebar-footer', attributes: { 'data-sidebar': 'footer' }, classes: ['flex', 'flex-col', 'gap-2', 'p-2', ...user] },
    { part: 'SidebarContent', selector: '[data-slot="sidebar-content"]', slot: 'sidebar-content', attributes: { 'data-sidebar': 'content' }, classes: ['flex', 'min-h-0', 'flex-1', 'flex-col', 'overflow-auto', ...user] },
    { part: 'SidebarGroup', selector: '[data-slot="sidebar-group"]', slot: 'sidebar-group', attributes: { 'data-sidebar': 'group' }, classes: ['relative', 'flex', 'w-full', 'min-w-0', 'flex-col', 'p-2', ...user] },
    {
      part: 'SidebarGroupLabel',
      selector: '[data-slot="sidebar-group-label"]',
      slot: 'sidebar-group-label',
      attributes: { 'data-sidebar': 'group-label' },
      classes: ['text-xs', 'font-medium', 'text-sidebar-foreground/70', 'duration-motion-moderate', 'ease-motion-linear', ...user],
    },
    { part: 'SidebarGroupContent', selector: '[data-slot="sidebar-group-content"]', slot: 'sidebar-group-content', attributes: { 'data-sidebar': 'group-content' }, classes: ['w-full', 'text-sm', ...user] },
    {
      part: 'SidebarGroupAction',
      selector: '[data-sidebar="group-action"]',
      role: 'button',
      name: 'Add project',
      slot: 'button',
      attributes: { type: 'button' },
      classes: ['absolute', 'top-3.5', 'end-3', 'w-5', 'text-sidebar-foreground', ...user],
    },
    {
      part: 'SidebarInput',
      selector: '[data-sidebar="input"]',
      role: 'textbox',
      name: 'Search',
      slot: 'input',
      classes: ['h-8', 'w-full', 'bg-background', 'shadow-none', ...user],
    },
    {
      part: 'SidebarSeparator',
      selector: '[data-sidebar="separator"]',
      slot: 'separator',
      attributes: { 'data-orientation': 'horizontal' },
      classes: ['shrink-0', 'mx-2', 'w-auto', 'bg-sidebar-border', ...user],
      absent: ['bg-border'],
    },
    {
      part: 'SidebarMenuAction',
      selector: '[data-sidebar="menu-action"]',
      role: 'button',
      name: 'Options',
      slot: 'button',
      classes: tokens(override(cn(sidebarMenuActionClasses, showOnHover && sidebarMenuActionHoverClasses), userClass)),
      absent: showOnHover ? [] : ['md:opacity-0', 'group-hover/menu-item:opacity-100'],
    },
    {
      part: 'SidebarMenuBadge',
      selector: '[data-slot="sidebar-menu-badge"]',
      slot: 'sidebar-menu-badge',
      attributes: { 'data-sidebar': 'menu-badge' },
      classes: ['pointer-events-none', 'absolute', 'end-1', 'text-xs', 'text-sidebar-foreground', 'tabular-nums', 'peer-[[data-highlight-target]:not([data-active])]/menu-button:text-sidebar-accent-foreground', ...user],
    },
    { part: 'SidebarMenuSub', selector: '[data-slot="sidebar-menu-sub"]', role: 'list', slot: 'sidebar-menu-sub', attributes: { 'data-sidebar': 'menu-sub' }, classes: ['mx-3.5', 'flex', 'flex-col', 'border-s', 'border-sidebar-border', ...tokens(SUB), ...user] },
    { part: 'SidebarMenuSubItem', selector: '[data-slot="sidebar-menu-sub-item"]', role: 'listitem', slot: 'sidebar-menu-sub-item', classes: ['group/menu-sub-item', 'relative', ...user] },
    {
      part: 'SidebarMenuSubButton',
      selector: '[data-sidebar="menu-sub-button"]',
      role: 'link',
      name: 'Tokens',
      slot: 'button',
      attributes: { 'data-size': size, 'data-active': isActive ? '' : null },
      classes: ['flex', 'h-7', 'text-sidebar-foreground', 'data-[size=md]:text-sm', 'data-[size=sm]:text-xs', ...tokens(SUB_BUTTON), ...tokens(ON_HIGHLIGHT), ...user],
    },
    {
      part: 'SidebarMenuSkeleton',
      selector: '[data-slot="sidebar-menu-skeleton"]',
      slot: 'sidebar-menu-skeleton',
      attributes: { 'data-sidebar': 'menu-skeleton' },
      classes: ['flex', 'h-8', 'items-center', 'gap-2', 'rounded-md', 'px-2', ...user],
    },
    {
      part: 'SidebarMenuSkeleton icon',
      selector: '[data-slot="sidebar-menu-skeleton"] > [data-sidebar="menu-skeleton-icon"]',
      count: showIcon ? 1 : 0,
      slot: 'skeleton',
      classes: ['size-4', 'rounded-md'],
    },
    {
      part: 'SidebarMenuSkeleton text',
      selector: '[data-slot="sidebar-menu-skeleton"] > [data-sidebar="menu-skeleton-text"]',
      slot: 'skeleton',
      classes: ['h-4', 'max-w-(--skeleton-width)', 'flex-1'],
    },
  ];
};

// A menu and its sub menu, each with a highlight. A menu that names no mode follows the active button.
const HIGHLIGHT = '-z-10 has-[~*_[data-highlight-target][data-disabled]]:opacity-50 motion-indicator pointer-events-none data-hidden:opacity-0';
const AWAY = 'has-[~*_[data-sidebar=menu-sub]:is(:hover,:focus-within)]:not-has-[~*_[data-highlight-target]:hover:not([data-sidebar=menu-sub]_*)]:opacity-0';
const highlightAxes = {
  highlight: [undefined, 'state', 'hover'],
  active: [undefined, 'Inbox', 'Sent'],
  subActive: [false, true],
  userClass: [undefined, 'bg-primary'],
} as const;
type HighlightInputs = Combination<typeof highlightAxes>;
const highlightTemplate = ({ highlight, active, subActive, userClass }: HighlightInputs) => `
  <div t0SidebarProvider>
    <aside t0Sidebar aria-label="Main navigation">
      <ul t0SidebarMenu ${attrs({ highlight })}>
        <li t0SidebarMenuHighlight ${attrs({ class: userClass })}></li>
        <li t0SidebarMenuItem><a t0SidebarMenuButton href="#" ${attrs({ isActive: active === 'Inbox' })}>Inbox</a></li>
        <li t0SidebarMenuItem>
          <a t0SidebarMenuButton href="#" ${attrs({ isActive: active === 'Sent' })}>Sent</a>
          <ul t0SidebarMenuSub ${attrs({ highlight })}>
            <li t0SidebarMenuHighlight ${attrs({ class: userClass })}></li>
            <li t0SidebarMenuSubItem><a t0SidebarMenuSubButton href="#" ${attrs({ isActive: subActive })}>Tokens</a></li>
          </ul>
        </li>
      </ul>
    </aside>
  </div>`;
const highlightParts = ({ highlight, active, subActive, userClass }: HighlightInputs): PartContract[] => {
  const follows = highlight !== 'hover';
  const highlightOf = (menu: string, on: boolean): PartContract => ({
    part: 'SidebarMenuHighlight',
    selector: `[data-slot="${menu}"] > [data-slot="sidebar-menu-highlight"]`,
    slot: 'sidebar-menu-highlight',
    attributes: {
      'aria-hidden': 'true',
      'data-sidebar': 'menu-highlight',
      'data-visible': follows && on ? '' : null,
      'data-hidden': follows && on ? null : '',
    },
    classes: [userClass ?? 'bg-sidebar-accent', ...tokens(HIGHLIGHT), ...(follows ? [] : [AWAY])],
    absent: [...(userClass ? ['bg-sidebar-accent'] : []), ...(follows ? [AWAY] : [])],
  });
  const buttonOf = (part: string, name: string, on: boolean): PartContract => ({
    part,
    selector: `[data-sidebar="${part === 'SidebarMenuButton' ? 'menu-button' : 'menu-sub-button'}"]${name === 'Sent' ? ':has(~ ul)' : name === 'Inbox' ? ':only-child' : ''}`,
    role: 'link',
    name,
    attributes: { 'data-active': on ? '' : null, 'data-highlight-target': follows && on ? '' : null },
    classes: tokens(ON_HIGHLIGHT),
  });
  return [
    { part: 'SidebarMenu', selector: '[data-slot="sidebar-menu"]', attributes: { 'data-highlight': '' }, classes: ['data-highlight:relative', 'data-highlight:isolate'] },
    { part: 'SidebarMenuSub', selector: '[data-slot="sidebar-menu-sub"]', attributes: { 'data-highlight': '' }, classes: tokens(SUB) },
    highlightOf('sidebar-menu', active !== undefined),
    highlightOf('sidebar-menu-sub', subActive),
    buttonOf('SidebarMenuButton', 'Inbox', active === 'Inbox'),
    buttonOf('SidebarMenuButton', 'Sent', active === 'Sent'),
    buttonOf('SidebarMenuSubButton', 'Tokens', subActive),
  ];
};

describe('Sidebar rules: K3', { timeout: scaled(120_000) }, () => {
  beforeEach(() => viewport(false));
  afterEach(() => vi.unstubAllGlobals());

  it('K3: the sidebar, its frame, its rail and its inset hold their contract for every side, variant, collapsible, first state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sidebar', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('catches a broken hook: a Sidebar whose container does not say which side it is on', async ({ task }) => {
    const Broken = forkPart(
      Sidebar,
      withTemplate((template) => template.replace('[attr.data-side]="side()"', '')),
    );
    const result = await checkVariants({
      component: 'sidebar',
      axes: rootAxes,
      imports: swap(imports, Sidebar, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /Sidebar container \[side=unset, .*data-side is null, expected "left"/);
  });

  it('K3: SidebarTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sidebar', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: SidebarMenuButton holds its contract on a link and on a button, for every variant, size, state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sidebar', axes: buttonAxes, imports, template: buttonTemplate, parts: buttonParts }));
  });

  it('catches a broken state: a SidebarMenuButton that does not mark the active one', async ({ task }) => {
    const Broken = forkPart(SidebarMenuButton, withHost('[attr.data-active]', undefined));
    const result = await checkVariants({
      component: 'sidebar',
      axes: buttonAxes,
      imports: swap(imports, SidebarMenuButton, Broken),
      template: buttonTemplate,
      parts: buttonParts,
    });
    catches(task, result, /SidebarMenuButton \[.*isActive=true, .*data-active is null, expected ""/);
  });

  it('catches a broken input: a SidebarMenuButton that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(SidebarMenuButton, withoutInput(ButtonPrimitive, 'disabled'));
    const result = await checkVariants({
      component: 'sidebar',
      axes: buttonAxes,
      imports: swap(imports, SidebarMenuButton, Broken),
      template: buttonTemplate,
      parts: buttonParts,
    });
    catches(task, result, /SidebarMenuButton \[.*disabled=true, .*data-disabled is null, expected ""/);
  });

  it('K3: the group, menu, input, separator and skeleton parts hold their contract for every input and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sidebar', axes: smallAxes, imports, template: smallTemplate, parts: smallParts }));
  });

  it('K3: the highlight of a menu and of its sub menu hold their contract for every mode, active button and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sidebar', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts }));
  });

  it('catches a broken sub menu: a SidebarMenuSub with no highlight of its own, whose buttons go to the one of the menu', async ({ task }) => {
    const Broken = forkPart(SidebarMenuSub, withoutHostDirective(Highlight));
    const result = await checkVariants({
      component: 'sidebar',
      axes: highlightAxes,
      imports: swap(imports, SidebarMenuSub, Broken),
      template: highlightTemplate,
      parts: highlightParts,
    });
    catches(task, result, /SidebarMenuSub \[highlight=unset, .*data-highlight is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0SidebarProvider>
    <aside t0Sidebar aria-label="Main navigation" collapsible="icon">
      <div t0SidebarContent>
        <ul t0SidebarMenu><li t0SidebarMenuItem><a t0SidebarMenuButton href="#">Inbox</a></li></ul>
      </div>
      <button t0SidebarRail></button>
    </aside>
    <main t0SidebarInset><button t0SidebarTrigger></button></main>
  </div>`;

type Focus = 'page' | 'Before' | 'Inbox' | 'rail' | 'trigger';
const focusOf = (body: HTMLElement): Focus => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  const part = active.getAttribute('data-sidebar');
  if (part === 'rail' || part === 'trigger') return part;
  return active.textContent?.trim() as Focus;
};
const find = (selector: string) => (body: HTMLElement) => body.querySelector(selector);
const TRIGGER = '[data-sidebar="trigger"]';
const RAIL = '[data-sidebar="rail"]';

// `press()` sends one key. The shortcut is a chord, and jsdom is not an Apple device, so `mod` is Control.
const shortcut: Step = { name: 'press Control+b', run: (user) => user.keyboard('{Control>}b{/Control}') };

// The reference model of the wide viewport, from shadcn's sidebar: the trigger, the rail and the
// shortcut each flip the panel, and each flip writes the new state to the cookie. The rail is a
// button out of the tab order, so Tab never lands on it, and a click still focuses it.
interface Wide {
  readonly open: boolean;
  readonly cookie: 'unset' | 'true' | 'false';
  readonly focus: Focus;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Inbox', 'trigger'];
// Where Tab goes from each place, forward and back. The rail sits between the link and the trigger.
const tabFrom = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  if (focus === 'rail') return by === 1 ? 'trigger' : 'Inbox';
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'page';
};
const flip = (state: Wide, focus: Focus = state.focus): Wide => ({ open: !state.open, cookie: state.open ? 'false' : 'true', focus });

const wideModel: Model<Wide> = {
  initial: { open: true, cookie: 'unset', focus: 'page' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tabFrom(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(state.focus, -1) };
    if (step === 'press Control+b') return flip(state);
    if (step === 'click the trigger') return flip(state, 'trigger');
    if (step === 'click the rail') return flip(state, 'rail');
    // Enter and Space press the focused button. On the link they follow it, which changes nothing here.
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'trigger' || state.focus === 'rail' ? flip(state) : state;
    return state;
  },
  view(body) {
    const root = body.querySelector('[data-slot="sidebar"]')!;
    const cookie = body.ownerDocument.cookie.split('; ').find((entry) => entry.startsWith(`${SIDEBAR_COOKIE_NAME}=`));
    return {
      open: root.getAttribute('data-state') === 'expanded',
      cookie: (cookie?.split('=')[1] ?? 'unset') as Wide['cookie'],
      focus: focusOf(body),
    };
  },
};

const wide = (parts: readonly unknown[]) => ({
  component: 'sidebar',
  mount: () => {
    clearCookie();
    return mount(fixture, parts);
  },
  steps: [
    press('Enter'),
    press('Space'),
    press('Tab'),
    press('Shift+Tab'),
    shortcut,
    click('the trigger', find(TRIGGER)),
    click('the rail', find(RAIL)),
  ],
  model: wideModel,
  // The cookie is part of a state, and the ARIA tree does not show it.
  observe: (body: HTMLElement) => JSON.stringify(wideModel.view(body)),
  invariants: COMMON,
});

// The reference model of the narrow viewport, from shadcn's sidebar and the WAI-ARIA dialog pattern:
// the trigger and the shortcut open a modal sheet with focus on its first control, Tab stays inside,
// and Escape, the backdrop and the rail close it and put focus back on the trigger. The cookie
// belongs to the wide panel, so it stays unset. ui-sdk pauses a page shortcut under a modal dialog,
// so the shortcut does not close the sheet.
interface Narrow {
  readonly open: boolean;
  readonly cookie: boolean;
  readonly focus: Focus;
}
const SHEET = '[data-mobile="true"]';
const sheetIsOpen = (body: HTMLElement) => {
  const sheet = body.querySelector(SHEET);
  return !!sheet && !isHidden(sheet);
};
const SHUT: Narrow = { open: false, cookie: false, focus: 'trigger' };
const SHOWN: Narrow = { open: true, cookie: false, focus: 'Inbox' };
const narrowModel: Model<Narrow> = {
  initial: SHUT,
  next(state, step) {
    if (!state.open) {
      return step === 'click the trigger' || step === 'press Enter' || step === 'press Space' || step === 'press Control+b' ? SHOWN : state;
    }
    if (step === 'press Escape' || step === 'click the backdrop' || step === 'click the rail') return SHUT;
    return state;
  },
  view(body) {
    return { open: sheetIsOpen(body), cookie: body.ownerDocument.cookie.includes(SIDEBAR_COOKIE_NAME), focus: focusOf(body) };
  },
};

// Tab runs only inside the open sheet. While it is closed, focus stays on the trigger, so the model
// can say where focus returns to without remembering where it was.
const inTheSheet = (step: Step): Step => ({ ...step, enabled: sheetIsOpen });
const narrow = (parts: readonly unknown[]) => ({
  component: 'sidebar',
  mount: () => {
    clearCookie();
    return mount(fixture.replace('<button>Before</button>', ''), parts);
  },
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps: [
    press('Enter'),
    press('Space'),
    press('Escape'),
    inTheSheet(press('Tab')),
    inTheSheet(press('Shift+Tab')),
    shortcut,
    // In a browser the backdrop covers the trigger while the sheet is open. jsdom has no layout.
    click('the trigger', (body) => (sheetIsOpen(body) ? null : body.querySelector(TRIGGER))),
    click('the backdrop', find('[data-slot="dialog-backdrop"]')),
    click('the rail', find(RAIL)),
  ],
  model: narrowModel,
  invariants: COMMON,
});

// The reference model of a menu with `highlight="hover"`: the highlight is behind the button with the
// focus, which the mouse gives a button as it presses it, and behind none once the focus is elsewhere.
const hoverFixture = `
  <button>Before</button>
  <div t0SidebarProvider>
    <aside t0Sidebar aria-label="Main navigation" collapsible="none">
      <ul t0SidebarMenu highlight="hover">
        <li t0SidebarMenuHighlight></li>
        <li t0SidebarMenuItem><button t0SidebarMenuButton>Inbox</button></li>
        <li t0SidebarMenuItem><button t0SidebarMenuButton>Sent</button></li>
      </ul>
    </aside>
  </div>
  <button>After</button>`;
const HOVER_ORDER = ['Before', 'Inbox', 'Sent', 'After'] as const;
type HoverFocus = (typeof HOVER_ORDER)[number] | 'page';
interface Hover {
  readonly focus: HoverFocus;
  readonly behind: string;
}
const onHover = (focus: HoverFocus): Hover => ({ focus, behind: focus === 'Inbox' || focus === 'Sent' ? focus : 'none' });
const hoverModel: Model<Hover> = {
  initial: onHover('page'),
  next(state, step) {
    if (step.startsWith('click ')) return onHover(step.slice('click '.length) as HoverFocus);
    const by = step === 'press Tab' ? 1 : step === 'press Shift+Tab' ? -1 : 0;
    if (by === 0) return state;
    if (state.focus === 'page') return onHover(by === 1 ? 'Before' : 'After');
    return onHover(HOVER_ORDER[HOVER_ORDER.indexOf(state.focus) + by] ?? 'page');
  },
  view(body) {
    const highlight = body.querySelector('[data-slot="sidebar-menu-highlight"]')!;
    const shown = highlight.hasAttribute('data-visible') && !highlight.hasAttribute('data-hidden');
    const marked = body.querySelector('[data-highlight-target]')?.textContent?.trim() ?? 'none';
    const behind = shown === (marked !== 'none') ? marked : `${marked}, with the highlight ${shown ? 'shown' : 'hidden'}`;
    return { focus: focusOf(body) as HoverFocus, behind };
  },
};
const menuButton = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[data-sidebar="menu-button"]')].find((button) => button.textContent?.trim() === name) ?? null;
const hovering = (parts: readonly unknown[]) => ({
  component: 'sidebar',
  mount: () => mount(hoverFixture, parts),
  steps: [press('Enter'), press('Space'), press('Tab'), press('Shift+Tab'), click('Inbox', menuButton('Inbox')), click('Sent', menuButton('Sent'))],
  model: hoverModel,
  observe: (body: HTMLElement) => JSON.stringify(hoverModel.view(body)),
  invariants: COMMON,
});

describe('Sidebar rules: K4', { timeout: scaled(120_000) }, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearCookie();
  });

  it('K4: on a wide viewport every reachable state agrees with the model of the panel, the cookie and focus', async ({ task }) => {
    viewport(false);
    holds(task, await explore(wide(imports)));
  });

  it('catches a broken rail: a SidebarRail that takes a place in the tab order', async ({ task }) => {
    viewport(false);
    const Broken = forkPart(SidebarRail, withHost('tabindex', undefined));
    const result = await explore(wide(swap(imports, SidebarRail, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"focus":"trigger"\}[\s\S]*"focus":"rail"[\s\S]*press Tab$/);
  });

  it('K4: on a narrow viewport every reachable state agrees with the model of the sheet and focus', async ({ task }) => {
    viewport(true);
    holds(task, await explore(narrow(imports)));
  });

  it('catches a broken sheet: a Sidebar whose sheet does not follow the mobile state', async ({ task }) => {
    viewport(true);
    const Broken = forkPart(
      Sidebar,
      withTemplate((template) => template.replace('[open]="provider.state().openMobile"', '[open]="false"')),
    );
    const result = await explore(narrow(swap(imports, Sidebar, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"cookie":false,"focus":"Inbox"\}/);
  });

  it('K4: in a menu with a highlight on hover every reachable state agrees with the model of the focus and the highlight', async ({ task }) => {
    viewport(false);
    holds(task, await explore(hovering(imports)));
  });

  it('catches a broken mode: a SidebarMenu that does not pass `highlight` on', async ({ task }) => {
    viewport(false);
    const Broken = forkPart(SidebarMenu, withoutInput(Highlight, 'mode'));
    const result = await explore(hovering(swap(imports, SidebarMenu, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Inbox","behind":"Inbox"\}, the page shows \{"focus":"Inbox","behind":"none"/);
  });
});
