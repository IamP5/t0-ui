// K3 and K4 for popover.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a popover assistive tech cannot name, a trigger
// that draws as the wrong variant, or a user class that does not win.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a popover that stays open after
// focus left it, a close that loses focus, or an `aria-expanded` that lies.
// K4 scope: one non-modal popover with a read-only field and one close button, between two page
// buttons, in jsdom. Not covered: `modal`, `openOnHover`, `dismissible="false"`, a controlled
// `open`, a detached trigger with a controller, nested popovers, typing, placement and the arrow.
import {
  PopoverClose as PopoverClosePrimitive,
  PopoverTitle as PopoverTitlePrimitive,
} from '@ui-sdk/angular/popover';
import { ButtonStyle, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, focusReturnsToTheTrigger, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './popover';

const imports = [
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

// Every plain part takes a user class, and each one's own class must give way to it.
const contentAxes = {
  contentClass: [undefined, 'w-96'],
  arrowClass: [undefined, 'size-4'],
  headerClass: [undefined, 'gap-2'],
  titleClass: [undefined, 'font-bold'],
  descriptionClass: [undefined, 'text-foreground'],
} as const;
type Content = Combination<typeof contentAxes>;
const contentTemplate = (inputs: Content) => `
  <ng-container t0Popover [defaultOpen]="true">
    <button t0PopoverTrigger>Open popover</button>
    <div t0PopoverContent ${attrs({ class: inputs.contentClass })}>
      <div t0PopoverArrow ${attrs({ class: inputs.arrowClass })}></div>
      <div t0PopoverHeader ${attrs({ class: inputs.headerClass })}>
        <h2 t0PopoverTitle ${attrs({ class: inputs.titleClass })}>Dimensions</h2>
        <p t0PopoverDescription ${attrs({ class: inputs.descriptionClass })}>Set the dimensions for the layer.</p>
      </div>
      <button t0PopoverClose>Done</button>
    </div>
  </ng-container>`;
/** The classes a part must have and must not have: its own, with `own` replaced by a user class. */
const replaced = (base: readonly string[], own: string, user: string | undefined) => ({
  classes: user ? [...base, user] : [...base, own],
  absent: user ? [own] : [],
});
const contentParts = (inputs: Content): PartContract[] => [
  {
    part: 'PopoverContent',
    selector: '[data-slot="popover-content"]',
    role: 'dialog',
    name: 'Dimensions',
    slot: 'popover-content',
    // Not modal: the page behind a popover stays usable.
    attributes: { 'aria-modal': null, hidden: null },
    ...replaced(
      ['motion-presence', 'motion-fade', 'motion-zoom', 'motion-slide', 'flex', 'flex-col', 'gap-2.5', 'rounded-lg', 'bg-popover', 'p-2.5', 'text-sm', 'text-popover-foreground', 'shadow-md', 'ring-1', 'ring-foreground/10', 'outline-hidden'],
      'w-72',
      inputs.contentClass,
    ),
  },
  {
    part: 'PopoverArrow',
    selector: '[data-slot="popover-arrow"]',
    slot: 'popover-arrow',
    ...replaced(['rotate-45', 'bg-popover', 'border-foreground/10'], 'size-2.5', inputs.arrowClass),
  },
  {
    part: 'PopoverHeader',
    selector: '[data-slot="popover-header"]',
    slot: 'popover-header',
    ...replaced(['flex', 'flex-col', 'text-sm'], 'gap-0.5', inputs.headerClass),
  },
  {
    part: 'PopoverTitle',
    selector: '[data-slot="popover-title"]',
    role: 'heading',
    name: 'Dimensions',
    slot: 'popover-title',
    ...replaced([], 'font-medium', inputs.titleClass),
  },
  {
    part: 'PopoverDescription',
    selector: '[data-slot="popover-description"]',
    slot: 'popover-description',
    ...replaced([], 'text-muted-foreground', inputs.descriptionClass),
  },
];

// PopoverTrigger and PopoverClose take the Button look only when they name a variant.
const styledAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof styledAxes>;
const styled = ({ variant, size, userClass }: Styled) => ({
  attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
  classes: cn(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
  absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
});
const triggerTemplate = (inputs: Styled) => `
  <ng-container t0Popover>
    <button t0PopoverTrigger ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Open popover</button>
    <div t0PopoverContent><h2 t0PopoverTitle>Dimensions</h2></div>
  </ng-container>`;
const closeTemplate = (inputs: Styled) => `
  <ng-container t0Popover [defaultOpen]="true">
    <button t0PopoverTrigger>Open popover</button>
    <div t0PopoverContent>
      <h2 t0PopoverTitle>Dimensions</h2>
      <button t0PopoverClose ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Done</button>
    </div>
  </ng-container>`;
const triggerParts = (inputs: Styled): PartContract[] => [
  {
    part: 'PopoverTrigger',
    selector: '[data-slot="popover-trigger"]',
    role: 'button',
    name: 'Open popover',
    slot: 'popover-trigger',
    ...styled(inputs),
    attributes: { ...styled(inputs).attributes, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', type: 'button' },
  },
];
const closeParts = (inputs: Styled): PartContract[] => [
  { part: 'PopoverClose', selector: '[data-slot="popover-close"]', role: 'button', name: 'Done', slot: 'popover-close', ...styled(inputs) },
];

describe('Popover rules: K3', () => {
  it('K3: the content parts hold their contract for every combination of user classes', async ({ task }) => {
    holds(task, await checkVariants({ component: 'popover', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: PopoverTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'popover', axes: styledAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: PopoverClose holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'popover', axes: styledAxes, imports, template: closeTemplate, parts: closeParts }));
  });

  it('catches a broken class binding: a PopoverContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(PopoverContent, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'popover',
      axes: contentAxes,
      imports: swap(imports, PopoverContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /PopoverContent .*lacks the class bg-popover/);
  });

  it('catches a broken trigger look: a PopoverTrigger that does not compose ButtonStyle', async ({ task }) => {
    const Broken = forkPart(PopoverTrigger, withoutHostDirective(ButtonStyle));
    const result = await checkVariants({
      component: 'popover',
      axes: styledAxes,
      imports: swap(imports, PopoverTrigger, Broken),
      template: triggerTemplate,
      parts: triggerParts,
    });
    catches(task, result, /variant=outline, .*data-variant is/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Popover>
    <button t0PopoverTrigger>Open popover</button>
    <div t0PopoverContent>
      <div t0PopoverHeader>
        <h2 t0PopoverTitle>Dimensions</h2>
        <p t0PopoverDescription>Set the dimensions for the layer.</p>
      </div>
      <input aria-label="Width" readonly />
      <button t0PopoverClose>Done</button>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, input')].find((element) => labelOf(element) === name);
const content = (body: HTMLElement) => body.querySelector('[data-slot="popover-content"]');
const isOpen = (body: HTMLElement) => {
  const popover = content(body);
  return !!popover && !isHidden(popover);
};

const steps = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  click('the trigger', control('Open popover')),
  click('Width', control('Width')),
  click('Done', control('Done')),
  clickOutside(),
];

// The reference model, from the "Tested Behavior" list of ui-sdk's popover docs, which follows the
// WAI-ARIA dialog pattern for a non-modal dialog: the popover opens from its trigger with focus on
// its first control, Tab runs trigger -> popover -> the element after the trigger, focus leaving
// the popover closes it, and Escape, the close button and an outside press close it with focus
// back on the trigger. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Open popover' | 'After' | 'Width' | 'Done';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Open popover', 'After'];
const CLOSED: State = { open: false, focus: 'Open popover' };
const OPENED: State = { open: true, focus: 'Width' };
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? OUTSIDE[0]! : OUTSIDE.at(-1)!;
  return OUTSIDE[OUTSIDE.indexOf(focus) + by] ?? 'page';
};

const model: Model<State> = {
  initial: CLOSED,
  next(state, step) {
    if (!state.open) {
      if (step === 'click the trigger') return OPENED;
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Open popover' ? OPENED : state;
      if (step === 'press Tab') return { open: false, focus: tabOnPage(state.focus, 1) };
      if (step === 'press Shift+Tab') return { open: false, focus: tabOnPage(state.focus, -1) };
      if (step === 'click outside') return { open: false, focus: 'page' };
      return state;
    }
    // While open, the Tab order is: trigger, Width, Done, then the element after the trigger.
    if (step === 'press Tab') {
      if (state.focus === 'Open popover') return OPENED;
      if (state.focus === 'Width') return { open: true, focus: 'Done' };
      return { open: false, focus: 'After' };
    }
    if (step === 'press Shift+Tab') {
      if (state.focus === 'Done') return OPENED;
      if (state.focus === 'Width') return { open: true, focus: 'Open popover' };
      return { open: false, focus: 'Before' };
    }
    if (step === 'click Width') return OPENED;
    // `finalFocus` applies "when the popover closes while focus is inside it". With focus on the
    // trigger, the press lands on the page and takes focus with it, as it does while closed.
    if (step === 'click outside') return state.focus === 'Open popover' ? { open: false, focus: 'page' } : CLOSED;
    // Enter and Space press the focused button: the trigger and Done both close. The field ignores them.
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'Width' ? state : CLOSED;
    return CLOSED;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return { open: isOpen(body), focus: !active || active === body ? 'page' : (labelOf(active) as Focus) };
  },
};

// Without a title ui-sdk names a popover by its trigger, so a name alone does not show the title
// is wired. The fixture has a title, and the name must come from it.
const openPopoverIsNamed: Invariant = {
  name: 'an open popover is named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const popover = content(body)!;
    const id = popover.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title && popover.contains(title) && title.textContent?.trim()
      ? undefined
      : 'the open popover has no aria-labelledby that points to a title with text inside it';
  },
};

// COMMON's `focusReturnsToTheTrigger` holds for every key but Tab here. A popover is not modal, so
// Tab past its last control and Shift+Tab before its trigger close it and move on through the
// page, which the ui-sdk docs list as tested behavior and the model above states.
const focusReturnsUnlessTabLeft: typeof focusReturnsToTheTrigger = {
  ...focusReturnsToTheTrigger,
  check: (context) => (/^press (Shift\+)?Tab$/.test(context.step ?? '') ? undefined : focusReturnsToTheTrigger.check(context)),
};
const invariants = [...COMMON.filter((invariant) => invariant !== focusReturnsToTheTrigger), focusReturnsUnlessTabLeft, openPopoverIsNamed];

const exploration = (parts: readonly unknown[]) => ({
  component: 'popover',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants,
});

describe('Popover rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken close: a PopoverClose that does not compose the ui-sdk PopoverClose', async ({ task }) => {
    const Broken = forkPart(PopoverClose, withoutHostDirective(PopoverClosePrimitive));
    const result = await explore(exploration(swap(imports, PopoverClose, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Open popover"\}[\s\S]*click Done$/);
  });

  it('catches a broken title: a PopoverTitle that does not compose the ui-sdk PopoverTitle', async ({ task }) => {
    const Broken = forkPart(PopoverTitle, withoutHostDirective(PopoverTitlePrimitive));
    const result = await explore(exploration(swap(imports, PopoverTitle, Broken)));
    catches(task, result, /an open popover is named by its title/);
  });
});
