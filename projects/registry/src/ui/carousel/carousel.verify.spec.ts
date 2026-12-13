// K3 and K4 for carousel.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a carousel assistive tech cannot name, a row of
// slides that loses its layout classes, or a previous or next button that draws as another variant.
// K3 scope: the first render in jsdom with no layout, where every slide fits in the viewport. So the
// carousel has one page and both buttons are disabled.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot page,
// focus lands on a slide that is out of view, or a button says there is a page where there is none.
// K4 scope: one horizontal carousel of three slides, one to a page, started on the second page, in
// jsdom. jsdom has no layout, so `stubLayout` gives the viewport and the slides a size and keeps the
// scroll position ui-sdk writes. Each step is followed by `REST_MS`, so the scroll has come to rest.
// Covered: the page the primitive reports, which slide it shows to assistive tech, the disabled
// state of the two buttons, the arrow, Home and End keys, Enter and Space, Tab order and clicks.
// Not covered: the pixels scrolled and scroll snapping, states in the middle of a scroll, swipes,
// drags, wheels, `loop`, `orientation="vertical"`, more than one slide to a page, rotation, a
// controller, right to left, and focusable content inside a slide.
import { Carousel as CarouselPrimitive } from '@ui-sdk/angular/carousel';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { click, explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport } from './carousel';
import { scaled } from '../../../testing/timeouts';

const imports = [Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport];

// ---- K3 ----------------------------------------------------------------------------------

const structureAxes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  align: [undefined, 'start', 'center', 'end'],
  userClass: [undefined, 'max-w-xs'],
  viewportClass: [undefined, 'rounded-md'],
  contentClass: [undefined, 'gap-2'],
  itemClass: [undefined, 'basis-1/3'],
} as const;
type Structure = Combination<typeof structureAxes>;
const structureTemplate = ({ orientation, align, userClass, viewportClass, contentClass, itemClass }: Structure) => `
  <div t0Carousel aria-label="Featured" ${attrs({ orientation, align, class: userClass })}>
    <div t0CarouselViewport ${attrs({ class: viewportClass, contentClass })}>
      <div t0CarouselItem ${attrs({ class: itemClass })}>One</div>
      <div t0CarouselItem ${attrs({ class: itemClass })}>Two</div>
      <div t0CarouselItem ${attrs({ class: itemClass })}>Three</div>
    </div>
  </div>`;
const present = (...classes: (string | undefined)[]) => classes.filter((name) => name !== undefined);
// The gutter goes on the side away from the edge a slide snaps to, as shadcn's table has it: [row, slide].
const GUTTERS = {
  horizontal: { start: ['-me-4', 'pe-4'], center: ['-mx-2', 'px-2'], end: ['-ms-4', 'ps-4'] },
  vertical: { start: ['-mb-4', 'pb-4'], center: ['-my-2', 'py-2'], end: ['-mt-4', 'pt-4'] },
} as const;
const ALL_GUTTERS = Object.values(GUTTERS).flatMap((byAlign) => Object.values(byAlign).flat());
const structureParts = ({ orientation = 'horizontal', align = 'start', userClass, viewportClass, contentClass, itemClass }: Structure): PartContract[] => {
  const [rowGutter, slideGutter] = GUTTERS[orientation][align];
  return [
  {
    part: 'Carousel',
    selector: '[data-slot="carousel"]',
    role: 'region',
    name: 'Featured',
    slot: 'carousel',
    attributes: { 'aria-roledescription': 'carousel', 'data-orientation': orientation },
    // ui-sdk makes the viewport a Tab stop for the arrow keys. The root draws its focus ring, which the viewport would clip.
    classes: present(
      'group/carousel',
      'relative',
      'has-[[data-slot=carousel-viewport]:focus-visible]:ring-3',
      'has-[[data-slot=carousel-viewport]:focus-visible]:ring-ring/50',
      userClass,
    ),
  },
  {
    part: 'CarouselViewport',
    selector: '[data-slot="carousel-viewport"]',
    slot: 'carousel-viewport',
    attributes: { 'data-orientation': orientation, tabindex: '0' },
    classes: present('overflow-hidden', 'outline-none', viewportClass),
    absent: [...present(contentClass), ...ALL_GUTTERS],
  },
  {
    part: 'CarouselViewport row',
    selector: '[data-slot="carousel-viewport"] > [data-slot="carousel-content"]',
    slot: 'carousel-content',
    attributes: { 'data-orientation': orientation, 'aria-live': 'polite' },
    classes: present('flex', rowGutter, orientation === 'vertical' ? 'flex-col' : undefined, contentClass),
    absent: [...present(viewportClass, orientation === 'vertical' ? undefined : 'flex-col'), ...ALL_GUTTERS.filter((token) => token !== rowGutter)],
  },
  { part: 'CarouselItem', selector: '[data-slot="carousel-content"] > [data-slot="carousel-item"]', count: 3 },
  {
    part: 'CarouselItem, the second',
    selector: '[data-slot="carousel-item"]:nth-child(2)',
    role: 'group',
    name: '2 of 3',
    slot: 'carousel-item',
    attributes: { 'aria-roledescription': 'slide', 'data-orientation': orientation },
    classes: present(
      'min-w-0',
      'shrink-0',
      'grow-0',
      itemClass ?? 'basis-full',
      slideGutter,
    ),
    absent: [...(itemClass ? ['basis-full'] : []), ...ALL_GUTTERS.filter((token) => token !== slideGutter)],
  },
  ];
};

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const stepAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'static'] } as const;
type StepInputs = Combination<typeof stepAxes>;
const stepTemplate =
  (attribute: string) =>
  ({ variant, size, userClass }: StepInputs) => `
  <div t0Carousel aria-label="Featured">
    <div t0CarouselViewport><div t0CarouselItem>One</div></div>
    <button ${attribute} ${attrs({ variant, size, class: userClass })}></button>
  </div>`;
const stepParts =
  (part: string, slot: string, name: string, side: readonly string[]) =>
  ({ variant = 'outline', size = 'icon-sm', userClass }: StepInputs): PartContract[] => [
    {
      part,
      selector: `[data-slot="${slot}"]`,
      role: 'button',
      name,
      slot,
      // One slide is one page, so there is no page either way.
      attributes: { type: 'button', 'data-variant': variant, 'data-size': size, 'aria-disabled': 'true', 'data-disabled': '' },
      classes: [
        // The Button look, less its radius: `rounded-full` replaces it.
        ...cn(buttonVariants({ variant, size })).split(' ').filter((token) => !token.startsWith('rounded-')),
        userClass ?? 'absolute',
        'touch-manipulation',
        'rounded-full',
        'group-data-[orientation=horizontal]/carousel:inset-y-0',
        'group-data-[orientation=horizontal]/carousel:my-auto',
        'group-data-[orientation=vertical]/carousel:start-1/2',
        'group-data-[orientation=vertical]/carousel:-translate-x-1/2',
        'rtl:group-data-[orientation=vertical]/carousel:translate-x-1/2',
        'group-data-[orientation=vertical]/carousel:rotate-90',
        'data-disabled:pointer-events-none',
        'data-disabled:opacity-50',
        ...side,
      ],
      absent: userClass ? ['absolute'] : [],
    },
    { part: `${part} icon`, selector: `[data-slot="${slot}"] > svg`, attributes: { 'aria-hidden': 'true' } },
    { part: `${part} name`, selector: `[data-slot="${slot}"] > span`, classes: ['sr-only'] },
  ];
const previous = {
  template: stepTemplate('t0CarouselPrevious'),
  parts: stepParts('CarouselPrevious', 'carousel-previous', 'Previous slide', [
    'group-data-[orientation=horizontal]/carousel:-start-12',
    'group-data-[orientation=vertical]/carousel:-top-12',
  ]),
};
const next = {
  template: stepTemplate('t0CarouselNext'),
  parts: stepParts('CarouselNext', 'carousel-next', 'Next slide', [
    'group-data-[orientation=horizontal]/carousel:-end-12',
    'group-data-[orientation=vertical]/carousel:-bottom-12',
  ]),
};

describe('Carousel rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: the carousel, its viewport, its row and its slides hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'carousel', axes: structureAxes, imports, template: structureTemplate, parts: structureParts }));
  });

  it('K3: CarouselPrevious holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'carousel', axes: stepAxes, imports, ...previous }));
  });

  it('K3: CarouselNext holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'carousel', axes: stepAxes, imports, ...next }));
  });

  it('catches a broken class binding: a CarouselViewport that does not bind its classes to the row of slides', async ({ task }) => {
    const Broken = forkPart(
      CarouselViewport,
      withTemplate((template) => template.replace(' [class]="contentClasses()"', '')),
    );
    const result = await checkVariants({
      component: 'carousel',
      axes: structureAxes,
      imports: swap(imports, CarouselViewport, Broken),
      template: structureTemplate,
      parts: structureParts,
    });
    catches(task, result, /CarouselViewport row \[.*contentClass=gap-2, .*lacks the class gap-2/);
  });

  it('catches a broken input: a Carousel that does not forward `align`, so the gutter ignores it', async ({ task }) => {
    const Broken = forkPart(Carousel, withoutInput(CarouselPrimitive, 'align'));
    const result = await checkVariants({
      component: 'carousel',
      axes: structureAxes,
      imports: swap(imports, Carousel, Broken),
      template: structureTemplate,
      parts: structureParts,
    });
    catches(task, result, /CarouselViewport row \[.*align=center, .*lacks the class -mx-2/);
  });

  it('catches a broken variant: a CarouselPrevious that does not write its variant to the host', async ({ task }) => {
    const Broken = forkPart(CarouselPrevious, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'carousel', axes: stepAxes, imports: swap(imports, CarouselPrevious, Broken), ...previous });
    catches(task, result, /CarouselPrevious \[variant=ghost, .*data-variant is null, expected "ghost"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// jsdom has no layout. Each slide is `SLIDE` wide in a viewport of the same width, and the viewport
// keeps the scroll position ui-sdk writes, so the primitive measures one page per slide and can
// tell which slide shows. These are the properties it reads, found by recording its reads in a test.
const SLIDE = 100;
const scrolled = new WeakMap<Element, number>();
const slotOf = (element: Element) => element.getAttribute('data-slot');
const slidesOf = (element: Element) => [
  ...(element.closest('[data-slot="carousel-viewport"]')?.querySelectorAll('[data-slot="carousel-item"]') ?? []),
];
const sized = (element: Element) => (slotOf(element) === 'carousel-viewport' || slotOf(element) === 'carousel-item' ? SLIDE : 0);
function stubLayout() {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return sized(this);
  });
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return slotOf(this) === 'carousel-item' ? SLIDE * slidesOf(this).indexOf(this) : 0;
  });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return sized(this);
  });
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return slotOf(this) === 'carousel-viewport' ? SLIDE * slidesOf(this).length : 0;
  });
  vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockImplementation(function (this: Element) {
    return scrolled.get(this) ?? 0;
  });
  vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(function (this: Element, left: number) {
    scrolled.set(this, left);
    this.dispatchEvent(new Event('scroll'));
  });
}

const fixture = `
  <button>Before</button>
  <div t0Carousel aria-label="Featured" [defaultPage]="2">
    <div t0CarouselViewport>
      <div t0CarouselItem>One</div>
      <div t0CarouselItem>Two</div>
      <div t0CarouselItem>Three</div>
    </div>
    <button t0CarouselPrevious></button>
    <button t0CarouselNext></button>
  </div>
  <button>After</button>`;

const PAGES = 3;
const slides = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="carousel-item"]')];
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
// A disabled button has `data-disabled:pointer-events-none`, so a pointer cannot reach it. jsdom has no CSS.
const enabled = (name: string) => (body: HTMLElement) => {
  const button = control(name)(body);
  return button?.hasAttribute('data-disabled') ? null : button;
};

// The spring that scrolls to a page takes about a second. Two seconds after a step it is at rest.
const REST_MS = 2_000;
const atRest = (step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    await step.run(user, body);
    await wait(REST_MS).run(user, body);
  },
});

const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('ArrowRight'),
  press('ArrowLeft'),
  press('Home'),
  press('End'),
  press('Enter'),
  press('Space'),
  click('Previous slide', enabled('Previous slide')),
  click('Next slide', enabled('Next slide')),
].map(atRest);

// The reference model, from the WAI-ARIA carousel pattern and ui-sdk's carousel docs: the viewport
// is a Tab stop that pages with the arrow keys, Home and End, the two buttons page by one and stay
// focusable at the ends, and nothing wraps without `loop`. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'slides' | 'Previous slide' | 'Next slide' | 'After';
interface State {
  readonly page: number;
  readonly focus: Focus;
}
const ORDER: readonly Focus[] = ['Before', 'slides', 'Previous slide', 'Next slide', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0]! : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};
const turn = (page: number, by: number) => Math.min(PAGES, Math.max(1, page + by));

const model: Model<State> = {
  initial: { page: 2, focus: 'page' },
  next({ page, focus }, step) {
    if (step === 'press Tab') return { page, focus: tab(focus, 1) };
    if (step === 'press Shift+Tab') return { page, focus: tab(focus, -1) };
    if (step === 'click Previous slide') return { page: turn(page, -1), focus: 'Previous slide' };
    if (step === 'click Next slide') return { page: turn(page, 1), focus: 'Next slide' };
    if (focus === 'slides') {
      if (step === 'press ArrowRight') return { page: turn(page, 1), focus };
      if (step === 'press ArrowLeft') return { page: turn(page, -1), focus };
      if (step === 'press Home') return { page: 1, focus };
      if (step === 'press End') return { page: PAGES, focus };
    }
    if (step === 'press Enter' || step === 'press Space') {
      if (focus === 'Previous slide') return { page: turn(page, -1), focus };
      if (focus === 'Next slide') return { page: turn(page, 1), focus };
    }
    return { page, focus };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus =
      !active || active === body ? 'page' : active.matches('[data-slot="carousel-viewport"]') ? 'slides' : active.textContent?.trim();
    return { page: slides(body).findIndex((slide) => slide.hasAttribute('data-active')) + 1, focus: focus as Focus };
  },
};

const oneSlideShows: Invariant = {
  name: 'the slide of the current page is the one slide shown',
  check: ({ body }) => {
    const shown = slides(body).filter((slide) => !isHidden(slide));
    const current = slides(body).filter((slide) => slide.hasAttribute('data-active'));
    return shown.length === 1 && current.length === 1 && shown[0] === current[0]
      ? undefined
      : `${current.length} slides have data-active and ${shown.length} are not inert or aria-hidden: ${shown.map((slide) => slide.getAttribute('aria-label')).join(', ')}`;
  },
};

const stepsAreDisabledAtTheEnds: Invariant = {
  name: 'Previous is disabled on the first page only, and Next on the last page only',
  check: ({ body }) => {
    const all = slides(body);
    const page = all.findIndex((slide) => slide.hasAttribute('data-active')) + 1;
    for (const [name, atEnd] of [['Previous slide', page === 1], ['Next slide', page === all.length]] as const) {
      const button = control(name)(body)!;
      const disabled = button.getAttribute('aria-disabled') === 'true';
      if (disabled !== atEnd || disabled !== button.hasAttribute('data-disabled'))
        return `on page ${page} of ${all.length}, ${name} has aria-disabled="${button.getAttribute('aria-disabled')}" and ${button.hasAttribute('data-disabled') ? 'has' : 'lacks'} data-disabled`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'carousel',
  mount: () => mount(fixture, parts),
  // The primitive measures its slides a frame after the render.
  start: [wait(REST_MS)],
  steps,
  model,
  invariants: [...COMMON, oneSlideShows, stepsAreDisabledAtTheEnds],
});

describe('Carousel rules: K4', { timeout: scaled(120_000) }, () => {
  beforeEach(stubLayout);
  afterEach(() => vi.restoreAllMocks());

  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken input: a Carousel that does not forward `defaultPage`', async ({ task }) => {
    const Broken = forkPart(Carousel, withoutInput(CarouselPrimitive, 'defaultPage'));
    const result = await explore(exploration(swap(imports, Carousel, Broken)));
    catches(task, result, /reference model: the model expects \{"page":2,"focus":"page"\}, the page shows \{"page":1,"focus":"page"\}/);
  });

  it('catches a broken row: a CarouselViewport whose row of slides is not the ui-sdk CarouselContent', async ({ task }) => {
    const Broken = forkPart(
      CarouselViewport,
      withTemplate((template) => template.replace(' uiCarouselContent', '')),
    );
    const result = await explore(exploration(swap(imports, CarouselViewport, Broken)));
    catches(task, result, /ARIA references point to live elements/);
  });
});
