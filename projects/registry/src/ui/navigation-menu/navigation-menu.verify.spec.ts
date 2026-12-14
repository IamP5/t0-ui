// K3 and K4 for navigation-menu.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a menu that starts with the wrong panel open, a
// viewport lined up with the wrong edge, a current page nobody is told about, or a user class
// that does not win.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a panel that stays open after
// focus left the menu, one that a key cannot open or close, or focus that is lost when it closes.
import {
  NavigationMenu as NavigationMenuPrimitive,
  NavigationMenuLink as NavigationMenuLinkPrimitive,
  NavigationMenuTrigger as NavigationMenuTriggerPrimitive,
} from '@ui-sdk/angular/navigation-menu';
import type { NavigationMenuOrientation, NavigationMenuViewportProps } from '@ui-sdk/angular/navigation-menu';
import { cn, override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
  navigationMenuTriggerStyle,
} from './navigation-menu';
import { scaled } from '../../../testing/timeouts';

const imports = [
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
];

const split = (classes: string) => classes.split(' ').filter(Boolean);
// shadcn keys the look of an open trigger on `data-popup-open` too and the look of the current link
// on `data-active`. ui-sdk sets neither, so no class may key on them.
const OPEN_TRIGGER_CLASSES = ['data-open:bg-muted/50', 'data-open:hover:bg-muted', 'data-open:focus:bg-muted'];
const SHADCN_OPEN_TRIGGER_CLASSES = ['data-popup-open:bg-muted/50', 'data-popup-open:hover:bg-muted'];
const SHADCN_CURRENT_LINK_CLASSES = ['data-active:bg-muted/50', 'data-active:hover:bg-muted', 'data-active:focus:bg-muted'];

// ---- K3 ----------------------------------------------------------------------------------

const VIEWPORT_CLASSES = [
  'relative', 'h-(--viewport-height)', 'w-(--viewport-width)', 'max-w-(--available-width)', 'origin-(--transform-origin)',
  'overflow-hidden', 'rounded-lg', 'bg-popover', 'text-popover-foreground', 'shadow', 'ring-1', 'ring-foreground/10',
  'transition-[opacity,width,opacity,height,opacity,scale]', 'ltr:data-[align=start]:[transition-property:opacity,left,opacity,width,opacity,height,opacity,scale]',
  '[--viewport-duration:calc(var(--motion-duration-spatial)*var(--motion-speed))]', 'ease-motion-spatial', 'outline-none',
  '[transition-duration:var(--viewport-duration),calc(var(--viewport-duration)*var(--motion-movement))]',
  'data-starting-style:scale-90', 'data-starting-style:opacity-0', 'data-ending-style:scale-90', 'data-ending-style:opacity-0',
  'data-ending-style:[--viewport-duration:calc(var(--motion-duration-exit)*var(--motion-speed))]',
];
const CONTENT_CLASSES = [
  'motion-presence', 'absolute', 'start-0', 'top-0', 'w-max', 'p-1', 'data-[motion]:motion-fade', 'data-[motion]:motion-slide',
  'data-[motion]:[--motion-slide-distance:13rem]', 'data-[motion$=end]:motion-slide-from-right!', 'data-[motion$=start]:motion-slide-from-left!',
  'rtl:data-[motion$=end]:motion-slide-from-left!', 'rtl:data-[motion$=start]:motion-slide-from-right!',
  'group-data-[viewport=false]/navigation-menu:bg-popover', 'group-data-[viewport=false]/navigation-menu:text-popover-foreground',
  'group-data-[viewport=false]/navigation-menu:motion-zoom', '**:data-[slot=navigation-menu-link]:focus:ring-0',
  '**:data-[slot=navigation-menu-link]:focus:outline-none', 'data-ending-style:opacity-0',
];
const LINK_CLASSES = [
  'flex', 'items-center', 'gap-2', 'rounded-lg', 'text-sm', 'transition-all', 'outline-none', 'hover:bg-muted', 'focus:bg-muted',
  'focus-visible:ring-3', 'focus-visible:ring-ring/50', 'focus-visible:outline-1', 'data-current:bg-muted/50', 'data-current:hover:bg-muted',
  'data-current:focus:bg-muted', 'in-data-[slot=navigation-menu-content]:rounded-md', "[&_svg:not([class*='size-'])]:size-4",
];

// `value` and `defaultValue` are one axis, because ui-sdk refuses a menu that is given both.
const STARTS = {
  'value=guides': { value: 'guides' },
  'value=parts': { value: 'parts' },
  'defaultValue=guides': { defaultValue: 'guides' },
  'defaultValue=parts': { defaultValue: 'parts' },
} as const;
const rootAxes = {
  starts: [undefined, 'value=guides', 'value=parts', 'defaultValue=guides', 'defaultValue=parts'],
  orientation: [undefined, ...allOf<NavigationMenuOrientation>()(['horizontal', 'vertical'])],
  userClass: [undefined, 'max-w-none'],
} as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ starts, orientation, userClass }: Root) => `
  <nav t0NavigationMenu aria-label="Main" ${attrs({ ...(starts && STARTS[starts]), orientation, class: userClass })}>
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem value="guides">
        <button t0NavigationMenuTrigger>Guides</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="#intro">Introduction</a></div>
      </li>
      <li t0NavigationMenuItem value="parts">
        <button t0NavigationMenuTrigger>Parts</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="#tabs">Tabs</a></div>
      </li>
    </ul>
  </nav>`;
const rootParts = ({ starts, orientation, userClass }: Root): PartContract[] => {
  const open = starts?.split('=')[1];
  const lies = orientation ?? 'horizontal';
  const item = (value: string, label: string, link: string): PartContract[] => {
    const shown = open === value;
    const state = { 'data-open': shown ? '' : null, 'data-closed': shown ? null : '' };
    return [
      {
        part: 'NavigationMenuItem',
        selector: `li[value="${value}"]`,
        role: 'listitem',
        slot: 'navigation-menu-item',
        attributes: state,
        classes: ['relative'],
      },
      {
        part: 'NavigationMenuTrigger',
        selector: `li[value="${value}"] [data-slot="navigation-menu-trigger"]`,
        role: 'button',
        name: label,
        slot: 'navigation-menu-trigger',
        attributes: { type: 'button', 'aria-expanded': String(shown), 'data-disabled': null, 'data-popup-open': null, ...state },
        classes: OPEN_TRIGGER_CLASSES,
        absent: SHADCN_OPEN_TRIGGER_CLASSES,
      },
      {
        // An open content shows inside the viewport, and a closed one stays in its item, hidden.
        part: 'NavigationMenuContent',
        selector: `${shown ? '[data-slot="navigation-menu-viewport"]' : `li[value="${value}"]`} > [data-slot="navigation-menu-content"]`,
        slot: 'navigation-menu-content',
        attributes: { role: null, hidden: shown ? null : '', 'data-open': shown ? '' : null },
        classes: CONTENT_CLASSES,
      },
      {
        part: 'NavigationMenuLink',
        selector: `[data-slot="navigation-menu-link"][href="${link}"]`,
        slot: 'navigation-menu-link',
        attributes: { 'aria-current': null },
        classes: LINK_CLASSES,
      },
    ];
  };
  return [
    {
      part: 'NavigationMenu',
      selector: '[data-slot="navigation-menu"]',
      role: 'navigation',
      name: 'Main',
      slot: 'navigation-menu',
      attributes: { 'data-orientation': lies, 'data-nested': null },
      classes: ['group/navigation-menu', 'relative', 'flex', 'flex-1', 'items-center', 'justify-center', userClass ?? 'max-w-max'],
      absent: userClass ? ['max-w-max'] : [],
    },
    {
      part: 'NavigationMenuList',
      selector: '[data-slot="navigation-menu-list"]',
      role: 'list',
      slot: 'navigation-menu-list',
      attributes: { 'data-orientation': lies },
      classes: ['group', 'flex', 'flex-1', 'list-none', 'items-center', 'justify-center', 'gap-0'],
    },
    ...item('guides', 'Guides', '#intro'),
    ...item('parts', 'Parts', '#tabs'),
    {
      // NavigationMenu renders the one viewport itself, after the list.
      part: 'NavigationMenuViewport',
      selector: '[data-slot="navigation-menu"] > [data-slot="navigation-menu-viewport"]',
      slot: 'navigation-menu-viewport',
      attributes: { role: null, hidden: open ? null : '', 'data-open': open ? '' : null, 'data-orientation': lies },
      classes: VIEWPORT_CLASSES,
    },
  ];
};

type Align = NonNullable<NavigationMenuViewportProps['align']>;
const viewportAxes = {
  align: [undefined, ...allOf<Align>()(['start', 'center', 'end'])],
} as const;
type Viewport = Combination<typeof viewportAxes>;
const viewportTemplate = ({ align }: Viewport) => `
  <nav t0NavigationMenu aria-label="Main" defaultValue="guides" ${attrs({ align })}>
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem value="guides">
        <button t0NavigationMenuTrigger>Guides</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="#intro">Introduction</a></div>
      </li>
    </ul>
  </nav>`;
const viewportParts = ({ align }: Viewport): PartContract[] => [
  {
    part: 'NavigationMenuViewport',
    selector: '[data-slot="navigation-menu-viewport"]',
    slot: 'navigation-menu-viewport',
    // shadcn's defaults, which are ui-sdk's too: below the trigger, lined up with its start.
    attributes: { 'data-side': 'bottom', 'data-align': align ?? 'start', 'data-open': '', hidden: null },
    classes: VIEWPORT_CLASSES,
  },
];

const triggerAxes = {
  disabled: [undefined, true],
  userClass: [undefined, 'h-12'],
} as const;
type Trigger = Combination<typeof triggerAxes>;
const triggerTemplate = ({ disabled, userClass }: Trigger) => `
  <nav t0NavigationMenu aria-label="Main">
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem>
        <button t0NavigationMenuTrigger ${attrs({ disabled, class: userClass })}>Guides</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="#intro">Introduction</a></div>
      </li>
    </ul>
  </nav>`;
const triggerParts = ({ disabled, userClass }: Trigger): PartContract[] => [
  {
    part: 'NavigationMenuTrigger',
    selector: '[data-slot="navigation-menu-trigger"]',
    role: 'button',
    name: 'Guides',
    slot: 'navigation-menu-trigger',
    attributes: { 'aria-expanded': 'false', 'data-disabled': disabled ? '' : null, disabled: disabled ? '' : null },
    classes: split(override(cn(navigationMenuTriggerStyle(), 'group'), userClass)),
    absent: userClass ? ['h-9'] : [],
  },
  {
    part: 'NavigationMenuTrigger icon',
    selector: '[data-slot="navigation-menu-trigger"] > svg',
    attributes: { 'aria-hidden': 'true' },
    classes: [
      'relative', 'top-px', 'ms-1', 'size-3', 'transition', 'duration-motion-slow',
      'group-data-open/navigation-menu-trigger:rotate-180',
    ],
    absent: ['group-data-popup-open/navigation-menu-trigger:rotate-180'],
  },
];

const linkAxes = {
  current: [undefined, true, false],
  closeOnSelect: [undefined, true, false],
  look: [undefined, 'trigger'],
} as const;
type Link = Combination<typeof linkAxes>;
// A top-level link takes the look of a trigger from navigationMenuTriggerStyle, as shadcn's demo shows.
const linkTemplate = ({ current, closeOnSelect, look }: Link) => `
  <nav t0NavigationMenu aria-label="Main">
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem>
        <a t0NavigationMenuLink href="#docs" ${attrs({ current, closeOnSelect })} ${look ? '[class]="look"' : ''}>Docs</a>
      </li>
    </ul>
  </nav>`;
const linkParts = ({ current, look }: Link): PartContract[] => [
  {
    part: 'NavigationMenuLink',
    selector: '[data-slot="navigation-menu-link"]',
    role: 'link',
    name: 'Docs',
    slot: 'navigation-menu-link',
    attributes: { href: '#docs', 'aria-current': current ? 'page' : null, 'data-current': current ? '' : null, 'data-active': null },
    classes: look ? split(navigationMenuTriggerStyle()) : LINK_CLASSES,
    absent: [...SHADCN_CURRENT_LINK_CLASSES, ...(look ? ['flex', 'rounded-md'] : [])],
  },
];

const contentAxes = {
  kept: [undefined, 'keepMounted', 'hiddenUntilFound'],
  userClass: [undefined, 'p-4'],
} as const;
type Content = Combination<typeof contentAxes>;
const contentTemplate = ({ kept, userClass }: Content) => `
  <nav t0NavigationMenu aria-label="Main">
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem>
        <button t0NavigationMenuTrigger>Guides</button>
        <div t0NavigationMenuContent ${kept ?? ''} ${attrs({ class: userClass })}><a t0NavigationMenuLink href="#intro">Introduction</a></div>
      </li>
    </ul>
  </nav>`;
const contentParts = ({ kept, userClass }: Content): PartContract[] => [
  {
    part: 'NavigationMenuContent',
    selector: '[data-slot="navigation-menu-item"] > [data-slot="navigation-menu-content"]',
    slot: 'navigation-menu-content',
    attributes: { hidden: kept === 'hiddenUntilFound' ? 'until-found' : '', 'data-open': null },
    classes: [...CONTENT_CLASSES.filter((name) => name !== 'p-1'), userClass ?? 'p-1'],
    absent: userClass ? ['p-1'] : [],
  },
];

const indicatorAxes = {
  followHover: [undefined, true],
  current: [undefined, true],
  userClass: [undefined, 'h-3'],
} as const;
type Indicator = Combination<typeof indicatorAxes>;
const indicatorTemplate = ({ followHover, current, userClass }: Indicator) => `
  <nav t0NavigationMenu aria-label="Main">
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem><a t0NavigationMenuLink href="#docs" ${attrs({ current })}>Docs</a></li>
    </ul>
    <div t0NavigationMenuIndicator ${attrs({ followHover, class: userClass })}></div>
  </nav>`;
const indicatorParts = ({ current, userClass }: Indicator): PartContract[] => [
  {
    // The indicator shows while it has something to sit under: here, the link of the current page.
    part: 'NavigationMenuIndicator',
    selector: '[data-slot="navigation-menu-indicator"]',
    slot: 'navigation-menu-indicator',
    attributes: { 'aria-hidden': 'true', 'data-visible': current ? '' : null, 'data-closed': '', 'data-orientation': 'horizontal' },
    classes: ['motion-effects', 'absolute', 'top-full', 'left-(--active-item-left)', 'w-(--active-item-width)', 'z-1', 'flex', 'items-end', 'justify-center', 'overflow-hidden', 'opacity-0', 'data-visible:opacity-100', userClass ?? 'h-1.5'],
    absent: userClass ? ['h-1.5'] : [],
  },
  {
    part: 'NavigationMenuIndicator arrow',
    selector: '[data-slot="navigation-menu-indicator"] > div',
    classes: ['relative', 'top-[60%]', 'h-2', 'w-2', 'rotate-45', 'rounded-ss-sm', 'bg-border', 'shadow-md'],
  },
];

describe('NavigationMenu rules: K3', () => {
  it('K3: every part holds its contract for every start, orientation and user class of the root', async ({ task }) => {
    holds(task, await checkVariants({ component: 'navigation-menu', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('K3: NavigationMenuViewport holds its contract for every align of the root', async ({ task }) => {
    holds(task, await checkVariants({ component: 'navigation-menu', axes: viewportAxes, imports, template: viewportTemplate, parts: viewportParts }));
  });

  it('K3: NavigationMenuTrigger holds its contract for disabled and a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'navigation-menu', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: NavigationMenuLink holds its contract for current, closeOnSelect and the trigger look', async ({ task }) => {
    holds(
      task,
      await checkVariants({
        component: 'navigation-menu',
        axes: linkAxes,
        imports,
        // A fixture cannot call a function it does not own, so the look arrives as a host property.
        template: (inputs) => linkTemplate(inputs).replace('[class]="look"', `class="${navigationMenuTriggerStyle()}"`),
        parts: linkParts,
      }),
    );
  });

  it('K3: a closed NavigationMenuContent holds its contract for keepMounted, hiddenUntilFound and a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'navigation-menu', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: NavigationMenuIndicator holds its contract for followHover, a current link and a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'navigation-menu', axes: indicatorAxes, imports, template: indicatorTemplate, parts: indicatorParts }));
  });

  it('catches a broken class binding: a NavigationMenuLink that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(NavigationMenuLink, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: rootAxes,
      imports: swap(imports, NavigationMenuLink, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /NavigationMenuLink .*lacks the class flex/);
  });

  it('catches a broken start: a NavigationMenu that does not forward `defaultValue`', async ({ task }) => {
    const Broken = forkPart(NavigationMenu, withoutInput(NavigationMenuPrimitive, 'defaultValue'));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: rootAxes,
      imports: swap(imports, NavigationMenu, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /NavigationMenuTrigger \[starts=defaultValue=guides, .*aria-expanded is "false", expected "true"/);
  });

  it('catches a broken viewport: a NavigationMenu that does not pass `align` to its viewport', async ({ task }) => {
    const Broken = forkPart(NavigationMenu, withTemplate((template) => template.replace('[align]="align()"', '')));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: viewportAxes,
      imports: swap(imports, NavigationMenu, Broken),
      template: viewportTemplate,
      parts: viewportParts,
    });
    catches(task, result, /NavigationMenuViewport \[align=center\]: data-align is "start", expected "center"/);
  });

  it('catches a broken trigger: a NavigationMenuTrigger that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(NavigationMenuTrigger, withoutInput(NavigationMenuTriggerPrimitive, 'disabled'));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: triggerAxes,
      imports: swap(imports, NavigationMenuTrigger, Broken),
      template: triggerTemplate,
      parts: triggerParts,
    });
    catches(task, result, /NavigationMenuTrigger \[disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken link: a NavigationMenuLink that does not forward `current`', async ({ task }) => {
    const Broken = forkPart(NavigationMenuLink, withoutInput(NavigationMenuLinkPrimitive, 'current'));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: linkAxes,
      imports: swap(imports, NavigationMenuLink, Broken),
      template: (inputs) => linkTemplate(inputs).replace('[class]="look"', `class="${navigationMenuTriggerStyle()}"`),
      parts: linkParts,
    });
    catches(task, result, /NavigationMenuLink \[current=true, .*aria-current is null, expected "page"/);
  });

  it("catches a broken current look: a NavigationMenuLink keyed on shadcn's `data-active`", async ({ task }) => {
    const shadcn = LINK_CLASSES.join(' ').replaceAll('data-current:', 'data-active:');
    const Broken = forkPart(NavigationMenuLink, withHost('[class]', JSON.stringify(shadcn)));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: linkAxes,
      imports: swap(imports, NavigationMenuLink, Broken),
      template: (inputs) => linkTemplate({ ...inputs, look: undefined }),
      parts: (inputs) => linkParts({ ...inputs, look: undefined }),
    });
    catches(task, result, /NavigationMenuLink \[current=true, .*lacks the class data-current:bg-muted\/50/);
  });

  it("catches a broken open look: a NavigationMenuTrigger keyed on shadcn's `data-popup-open`", async ({ task }) => {
    const shadcn = navigationMenuTriggerStyle().replaceAll('data-open:', 'data-popup-open:');
    const Broken = forkPart(NavigationMenuTrigger, withHost('[class]', JSON.stringify(shadcn)));
    const result = await checkVariants({
      component: 'navigation-menu',
      axes: rootAxes,
      imports: swap(imports, NavigationMenuTrigger, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /NavigationMenuTrigger \[starts=defaultValue=guides, .*lacks the class data-open:bg-muted\/50/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <nav t0NavigationMenu aria-label="Main" [openOnHover]="false">
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem value="guides">
        <button t0NavigationMenuTrigger>Guides</button>
        <div t0NavigationMenuContent>
          <a t0NavigationMenuLink href="#intro">Introduction</a>
          <a t0NavigationMenuLink href="#install">Installation</a>
        </div>
      </li>
      <li t0NavigationMenuItem value="parts">
        <button t0NavigationMenuTrigger>Parts</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="#tabs">Tabs</a></div>
      </li>
      <li t0NavigationMenuItem><a t0NavigationMenuLink href="#docs">Docs</a></li>
    </ul>
  </nav>
  <button>After</button>`;

const control = (label: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, a')].find((element) => element.textContent?.trim() === label && !isHidden(element));

// Every key of the keyboard section of ui-sdk's navigation menu docs, and every control of the
// menu a pointer can reach. A link of a closed panel is hidden, so its click is not possible then.
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('ArrowRight'),
  press('ArrowLeft'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  click('Guides', control('Guides')),
  click('Parts', control('Parts')),
  click('Introduction', control('Introduction')),
  click('Docs', control('Docs')),
  clickOutside(),
];

// The reference model, from the "Keyboard" section and the "Tested Behavior" list of ui-sdk's
// navigation menu docs, which follow the WAI-ARIA disclosure navigation pattern.
//
// Tab walks the triggers and the top-level link in order, and the links of the open panel come
// right after its trigger. Focus that leaves the navigation closes the panel. Enter, Space and a
// click on a trigger open its panel, close it when it is the open one, and leave focus on the
// trigger. Escape closes the panel and puts focus on its trigger. Left and Right move between
// the top-level items, Home and End go to the first and last, and nothing wraps. ArrowDown on a
// trigger opens its panel and moves to its first link. In a panel the four arrows, Home and End
// move between its links. Pressing a link closes the menu. Space does nothing on a link.
//
// The docs do not say two things, and there the model records what ui-sdk 0.1.0-beta.25 does.
// When a link press closes the menu, focus goes to the trigger of the panel that was open, also
// when the link is the top-level one. A press outside does the same, unless focus was already on
// that trigger, where the press takes focus to the page as it does in a closed menu.
//
// K4 scope: a click-only menu (`openOnHover` false) with two triggers, three panel links and one
// top-level link, between two page buttons, in jsdom. Not covered: opening on hover and its
// delays, which navigation-menu.spec.ts tests, because every box sits at the origin in jsdom and
// ui-sdk decides a hover from where the pointer is. Also not covered: a vertical menu, a disabled
// trigger, a controlled `value`, `closeOnSelect`, nested menus, touch and placement.
const TOP = ['Guides', 'Parts', 'Docs'] as const;
const PANELS = { Guides: ['Introduction', 'Installation'], Parts: ['Tabs'] } as const;
type Opener = keyof typeof PANELS;
type Focus = 'page' | 'Before' | 'After' | (typeof TOP)[number] | (typeof PANELS)[Opener][number];
interface State {
  readonly open: Opener | null;
  readonly focus: Focus;
}
const INITIAL: State = { open: null, focus: 'page' };

const isOpener = (focus: Focus): focus is Opener => focus in PANELS;
const isTop = (focus: Focus): focus is (typeof TOP)[number] => (TOP as readonly string[]).includes(focus);
const panelOf = (focus: Focus): readonly Focus[] | undefined =>
  Object.values(PANELS).find((links) => (links as readonly string[]).includes(focus));
const tabOrder = (open: State['open']): Focus[] => [
  'Before',
  ...TOP.flatMap((item): Focus[] => (item === open ? [item, ...PANELS[item]] : [item])),
  'After',
];
/** Focus on `focus`. A panel does not stay open once focus is outside the navigation. */
const focused = (state: State, focus: Focus): State => ({
  open: focus === 'page' || focus === 'Before' || focus === 'After' ? null : state.open,
  focus,
});
const tab = (state: State, by: 1 | -1): State => {
  const order = tabOrder(state.open);
  if (state.focus === 'page') return focused(state, by === 1 ? order[0]! : order.at(-1)!);
  return focused(state, order[order.indexOf(state.focus) + by] ?? 'page');
};
/** Moves along the list `focus` is in, and stops at its ends. */
const along = (state: State, to: (list: readonly Focus[], at: number) => number): State => {
  const list = isTop(state.focus) ? TOP : panelOf(state.focus);
  if (!list) return state;
  const at = Math.min(list.length - 1, Math.max(0, to(list, list.indexOf(state.focus))));
  return { ...state, focus: list[at]! };
};
const toggled = (state: State, opener: Opener): State => ({ open: state.open === opener ? null : opener, focus: opener });
/** A link was pressed: the menu closes, and focus goes to the trigger of the panel that was open. */
const followed = (state: State, link: Focus): State => ({ open: null, focus: state.open ?? link });

const next = (state: State, step: string): State => {
  const { open, focus } = state;
  switch (step) {
    case 'press Tab':
      return tab(state, 1);
    case 'press Shift+Tab':
      return tab(state, -1);
    case 'press Enter':
      if (isOpener(focus)) return toggled(state, focus);
      return focus === 'Docs' || panelOf(focus) ? followed(state, focus) : state;
    case 'press Space':
      return isOpener(focus) ? toggled(state, focus) : state;
    case 'press Escape':
      return open ? { open: null, focus: open } : state;
    case 'press ArrowRight':
      return along(state, (_list, at) => at + 1);
    case 'press ArrowLeft':
      return along(state, (_list, at) => at - 1);
    case 'press ArrowDown':
      if (isOpener(focus)) return { open: focus, focus: PANELS[focus][0] };
      return panelOf(focus) ? along(state, (_list, at) => at + 1) : state;
    case 'press ArrowUp':
      return panelOf(focus) ? along(state, (_list, at) => at - 1) : state;
    case 'press Home':
      return along(state, () => 0);
    case 'press End':
      return along(state, (list) => list.length - 1);
    case 'click Guides':
      return toggled(state, 'Guides');
    case 'click Parts':
      return toggled(state, 'Parts');
    case 'click Introduction':
      return followed(state, 'Introduction');
    case 'click Docs':
      return followed(state, 'Docs');
    case 'click outside':
      return { open: null, focus: open && focus !== open ? open : 'page' };
    default:
      return state;
  }
};

const openTrigger = (body: HTMLElement) => body.querySelector('[data-slot="navigation-menu-trigger"][aria-expanded="true"]');
const model: Model<State> = {
  initial: INITIAL,
  next,
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      open: (openTrigger(body)?.textContent?.trim() as Opener | undefined) ?? null,
      focus: !active || active === body ? 'page' : (active.textContent?.trim() as Focus),
    };
  },
};

const viewportHoldsTheOpenPanel: Invariant = {
  name: 'the viewport shows exactly while a trigger is expanded, and holds only the panel of that trigger',
  check: ({ body }) => {
    const viewport = body.querySelector('[data-slot="navigation-menu-viewport"]');
    if (!viewport) return 'the menu has no viewport';
    const trigger = openTrigger(body);
    const shown = [...body.querySelectorAll('[data-slot="navigation-menu-content"]')].filter((panel) => !isHidden(panel));
    if (!trigger) {
      if (!isHidden(viewport)) return 'no trigger is expanded, and the viewport shows';
      return shown.length > 0 ? `no trigger is expanded, and ${shown.length} panel shows` : undefined;
    }
    const label = trigger.textContent?.trim();
    if (isHidden(viewport)) return `${label} is expanded, and the viewport is hidden`;
    if (shown.length !== 1) return `${label} is expanded, and ${shown.length} panels show`;
    if (!viewport.contains(shown[0]!)) return `${label} is expanded, and its panel is outside the viewport`;
    return shown[0]!.id === trigger.getAttribute('aria-controls') ? undefined : `the panel in the viewport is not the one ${label} controls`;
  },
};
// COMMON's `focus returns to the trigger on close` finds a popup by its role, and a panel of a
// navigation menu has none. This is the same rule for a panel: a key other than Tab that closes
// every panel leaves focus on the trigger of the one it closed.
const aKeyThatClosesThePanelReturnsFocus: Invariant<Element | null> = {
  name: 'a key that closes the panel puts focus on its trigger',
  before: (body) => openTrigger(body),
  check: ({ body, step, memo }) => {
    if (!step || !/^press (?!(Shift\+)?Tab$)/.test(step) || !memo || openTrigger(body)) return undefined;
    const active = body.ownerDocument.activeElement;
    return active === memo ? undefined : `${step} closed the panel of ${memo.textContent?.trim()}, and focus is on ${active?.textContent?.trim() || 'the page'}`;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'navigation-menu',
  mount: () => mount(fixture, parts),
  steps,
  model,
  invariants: [...COMMON, viewportHoldsTheOpenPanel, aKeyThatClosesThePanelReturnsFocus],
});

describe('NavigationMenu rules: K4', { timeout: scaled(300_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken trigger: a NavigationMenuTrigger that does not compose the ui-sdk NavigationMenuTrigger', async ({ task }) => {
    const Broken = forkPart(NavigationMenuTrigger, withoutHostDirective(NavigationMenuTriggerPrimitive));
    const result = await explore(exploration(swap(imports, NavigationMenuTrigger, Broken)));
    catches(task, result, /reference model: the model expects \{"open":"Guides","focus":"Guides"\}, the page shows \{"open":null/);
  });

  it('catches a broken link: a NavigationMenuLink that does not compose the ui-sdk NavigationMenuLink', async ({ task }) => {
    const Broken = forkPart(NavigationMenuLink, withoutHostDirective(NavigationMenuLinkPrimitive));
    const result = await explore(exploration(swap(imports, NavigationMenuLink, Broken)));
    catches(task, result, /reference model: the model expects \{"open":null,[\s\S]*the page shows \{"open":"(Guides|Parts)"/);
  });
});
