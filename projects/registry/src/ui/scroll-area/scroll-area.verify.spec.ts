// K3 for scroll-area. Property: for every combination of type, stickToEnd, label, fade, user class
// and an added horizontal scrollbar, the ScrollArea renders its root, a viewport that holds the
// content, one scrollbar per axis with a thumb, and a corner, each with its data-slot, attributes
// and classes. For every orientation and user class a ScrollAreaScrollbar does the same.
// Harm when it breaks: a scrollbar that never shows or draws along the wrong edge, a scrolling
// region a screen reader cannot name, or content that sits outside the scroller.
// Scope: the first render in jsdom, with a viewport stubbed to overflow on both axes. Left out,
// because none is a finite input the first render shows: scrollHideDelay (a duration), controller
// (an object, covered in scroll-area.spec.ts) and debug (console output only).
import {
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaContent as ScrollAreaContentPrimitive,
  ScrollAreaScrollbar as ScrollAreaScrollbarPrimitive,
  ScrollAreaViewport as ScrollAreaViewportPrimitive,
  type ScrollAreaScrollbarProps,
  type ScrollAreaType,
} from '@ui-sdk/angular/scroll-area';
import { attrs, forkPart, swap, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ScrollArea, ScrollAreaScrollbar } from './scroll-area';
import { scaled } from '../../../testing/timeouts';

const imports = [ScrollArea, ScrollAreaScrollbar, ScrollAreaPrimitive, ScrollAreaContentPrimitive, ScrollAreaViewportPrimitive];

// jsdom has no layout. Every viewport reports content four times its own size, so `type` shows.
const SIZES = { scrollHeight: 400, clientHeight: 100, scrollWidth: 400, clientWidth: 100 } as const;
const stubOverflow = () => {
  for (const [name, px] of Object.entries(SIZES)) {
    vi.spyOn(HTMLElement.prototype, name as keyof typeof SIZES, 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset['slot'] === 'scroll-area-viewport' ? px : 0;
    });
  }
};
// The scrollbars learn of the overflow one measurement after the render.
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 20));

const SCROLLBAR = [
  'flex',
  'touch-none',
  'transition-colors',
  'duration-motion-effects',
  'ease-motion-effects',
  'select-none',
  'data-[orientation=horizontal]:h-2.5',
  'data-[orientation=horizontal]:flex-col',
  'data-[orientation=horizontal]:border-t',
  'data-[orientation=horizontal]:border-t-transparent',
  'data-[orientation=vertical]:h-full',
  'data-[orientation=vertical]:w-2.5',
  'data-[orientation=vertical]:border-s',
  'data-[orientation=vertical]:border-s-transparent',
];
const THUMB = ['relative', 'flex-1', 'rounded-full', 'bg-border'];
const VIEWPORT = [
  'size-full',
  'rounded-[inherit]',
  'transition-[color,box-shadow]',
  'duration-motion-effects',
  'ease-motion-effects',
  'outline-none',
  'focus-visible:ring-[3px]',
  'focus-visible:ring-ring/50',
  'focus-visible:outline-1',
  'data-fade:data-overflow-y:scroll-fade',
  'data-fade:not-data-overflow-y:data-overflow-x:scroll-fade-x',
  'data-fade:focus-visible:scroll-fade-none',
];

// ---- ScrollArea ----------------------------------------------------------------------------

// `allOf` stops compiling when ui-sdk gains or loses a type, so the product stays full.
const areaAxes = {
  type: [undefined, ...allOf<ScrollAreaType>()(['hover', 'scroll', 'auto', 'always'])],
  stickToEnd: [undefined, false, true],
  label: [undefined, 'Tags'],
  fade: [undefined, true],
  userClass: [undefined, 'absolute'],
  horizontal: [false, true],
} as const;
type AreaInputs = Combination<typeof areaAxes>;

const areaTemplate = ({ type, stickToEnd, label, fade, userClass, horizontal }: AreaInputs) => `
  <div t0ScrollArea ${attrs({ type, stickToEnd, label, fade, class: userClass })}>
    <p data-testid="content">v1.2.0-beta.50</p>
    ${horizontal ? '<div t0ScrollAreaScrollbar orientation="horizontal"></div>' : ''}
  </div>`;

const ROOT = '[data-slot="scroll-area"]';
const bar = (orientation: string) => `${ROOT} > [data-slot="scroll-area-scrollbar"][data-orientation="${orientation}"]`;

const areaParts = ({ type = 'hover', stickToEnd, label, fade, userClass, horizontal }: AreaInputs): PartContract[] => {
  // "auto" and "always" show a scrollbar whose axis overflows. "hover" and "scroll" wait for the user.
  const visible = type === 'auto' || type === 'always' ? '' : null;
  const sticking = stickToEnd ? '' : null;
  const scrollbar = (orientation: 'vertical' | 'horizontal'): PartContract[] => [
    {
      part: 'ScrollAreaScrollbar',
      selector: bar(orientation),
      slot: 'scroll-area-scrollbar',
      attributes: { 'aria-hidden': 'true', 'data-visible': visible, role: null, tabindex: null },
      classes: [...SCROLLBAR, 'p-px'],
    },
    {
      part: 'ScrollAreaScrollbar thumb',
      selector: `${bar(orientation)} > [data-slot="scroll-area-thumb"]`,
      slot: 'scroll-area-thumb',
      attributes: { 'data-orientation': orientation },
      classes: THUMB,
    },
  ];
  return [
    {
      part: 'ScrollArea',
      selector: ROOT,
      slot: 'scroll-area',
      attributes: { 'data-sticking': sticking, 'data-overflow-y': '', role: null },
      classes: [userClass ?? 'relative'],
      absent: userClass ? ['relative'] : [],
    },
    {
      part: 'ScrollArea viewport',
      selector: `${ROOT} > [data-slot="scroll-area-viewport"]`,
      ...(label ? { role: 'region', name: label } : {}),
      slot: 'scroll-area-viewport',
      // A viewport that scrolls and holds nothing focusable is a tab stop.
      attributes: { 'aria-label': label ?? null, tabindex: '0', 'data-sticking': sticking, 'data-fade': fade ? '' : null },
      classes: VIEWPORT,
    },
    {
      part: 'ScrollArea content',
      selector: `${ROOT} > [data-slot="scroll-area-viewport"] > [data-slot="scroll-area-content"]`,
      slot: 'scroll-area-content',
    },
    {
      part: 'the projected content',
      selector: `[data-slot="scroll-area-content"] > [data-testid="content"]`,
    },
    ...scrollbar('vertical'),
    ...(horizontal
      ? scrollbar('horizontal')
      : [{ part: 'ScrollAreaScrollbar', selector: bar('horizontal'), count: 0 }]),
    {
      part: 'a scrollbar inside the viewport',
      selector: '[data-slot="scroll-area-viewport"] [data-slot="scroll-area-scrollbar"]',
      count: 0,
    },
    {
      part: 'ScrollArea corner',
      selector: `${ROOT} > [data-slot="scroll-area-corner"]`,
      slot: 'scroll-area-corner',
      attributes: { 'aria-hidden': 'true' },
    },
  ];
};

const checkArea = (parts: readonly unknown[]) =>
  checkVariants({ component: 'scroll-area', axes: areaAxes, imports: parts, template: areaTemplate, parts: areaParts, prepare: settle });

// ---- ScrollAreaScrollbar -------------------------------------------------------------------

type Orientation = NonNullable<ScrollAreaScrollbarProps['orientation']>;
const barAxes = {
  orientation: [undefined, ...allOf<Orientation>()(['vertical', 'horizontal'])],
  userClass: [undefined, 'p-1'],
} as const;
type BarInputs = Combination<typeof barAxes>;

// On the ui-sdk root, because a ScrollArea brings its own vertical scrollbar and an axis takes one.
const barTemplate = ({ orientation, userClass }: BarInputs) => `
  <div uiScrollArea type="always">
    <div uiScrollAreaViewport><div uiScrollAreaContent>v1.2.0-beta.50</div></div>
    <div t0ScrollAreaScrollbar data-testid="bar" ${attrs({ orientation, class: userClass })}></div>
  </div>`;

const barParts = ({ orientation = 'vertical', userClass }: BarInputs): PartContract[] => [
  {
    part: 'ScrollAreaScrollbar',
    selector: `${ROOT} > [data-testid="bar"]`,
    slot: 'scroll-area-scrollbar',
    attributes: { 'data-orientation': orientation, 'aria-hidden': 'true', 'data-visible': '' },
    classes: [...SCROLLBAR, userClass ?? 'p-px'],
    absent: userClass ? ['p-px'] : [],
  },
  {
    part: 'ScrollAreaScrollbar thumb',
    selector: `[data-testid="bar"] > [data-slot="scroll-area-thumb"]`,
    slot: 'scroll-area-thumb',
    attributes: { 'data-orientation': orientation },
    classes: THUMB,
  },
];

const checkBar = (parts: readonly unknown[]) =>
  checkVariants({ component: 'scroll-area', axes: barAxes, imports: parts, template: barTemplate, parts: barParts, prepare: settle });

describe('ScrollArea rules', () => {
  beforeEach(stubOverflow);
  afterEach(() => vi.restoreAllMocks());

  it('K3: the ScrollArea holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkArea(imports));
  }, scaled(30_000));

  it('K3: the ScrollAreaScrollbar holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkBar(imports));
  });

  it('catches a broken type input: a ScrollArea that does not forward `type` to the ui-sdk ScrollArea', async ({ task }) => {
    const Broken = forkPart(ScrollArea, withoutInput(ScrollAreaPrimitive, 'type'));
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /\[type=auto, .*data-visible is null, expected ""/);
  }, scaled(30_000));

  it('catches a broken stickToEnd input: a ScrollArea that does not forward `stickToEnd`', async ({ task }) => {
    const Broken = forkPart(ScrollArea, withoutInput(ScrollAreaPrimitive, 'stickToEnd'));
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /stickToEnd=true, .*data-sticking is null, expected ""/);
  }, scaled(30_000));

  it('catches a broken label: a ScrollArea that does not name its viewport', async ({ task }) => {
    const Broken = forkPart(
      ScrollArea,
      withTemplate((template) => template.replace(`[attr.aria-label]="label() || null"`, '')),
    );
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /label=Tags, .*does not have the role region/);
  }, scaled(30_000));

  it('catches a broken fade: a ScrollArea that does not mark its viewport', async ({ task }) => {
    const Broken = forkPart(
      ScrollArea,
      withTemplate((template) => template.replace(`[attr.data-fade]="fade() ? '' : null"`, '')),
    );
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /fade=true, .*data-fade is null, expected ""/);
  }, scaled(30_000));

  it('catches a broken viewport: a ScrollArea that projects its content beside the viewport', async ({ task }) => {
    const Broken = forkPart(
      ScrollArea,
      withTemplate((template) =>
        template
          .replace('<div *uiScrollAreaContent><ng-content /></div>', '<div *uiScrollAreaContent></div>')
          .replace('<div uiScrollAreaCorner></div>', '<ng-content /><div uiScrollAreaCorner></div>'),
      ),
    );
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /the projected content .*0 elements match/);
  }, scaled(30_000));

  it('catches a broken class binding: a ScrollArea that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ScrollArea, withHost('[class]', undefined));
    catches(task, await checkArea(swap(imports, ScrollArea, Broken)), /ScrollArea \[.*lacks the class relative/);
  }, scaled(30_000));

  it('catches a broken orientation input: a ScrollAreaScrollbar that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(ScrollAreaScrollbar, withoutInput(ScrollAreaScrollbarPrimitive, 'orientation'));
    catches(
      task,
      await checkBar(swap(imports, ScrollAreaScrollbar, Broken)),
      /\[orientation=horizontal, .*data-orientation is "vertical", expected "horizontal"/,
    );
  });

  it('catches a broken thumb: a ScrollAreaScrollbar whose thumb has no classes', async ({ task }) => {
    const Broken = forkPart(
      ScrollAreaScrollbar,
      withTemplate((template) => template.replace(` [class]="thumbClasses"`, '')),
    );
    catches(task, await checkBar(swap(imports, ScrollAreaScrollbar, Broken)), /thumb .*lacks the class bg-border/);
  });
});
