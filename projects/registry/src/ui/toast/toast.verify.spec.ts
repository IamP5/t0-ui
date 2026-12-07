// K3 and K4 for toast.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a toast assistive tech cannot name, an error
// toast that draws no icon, or an action that draws as the wrong button.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot reach or
// close a toast, focus falls to the page when a toast closes, or a toast never leaves.
// K4 scope: one `t0Toaster` over its own queue and two page buttons, each showing one toast with a
// fixed id, so at most two toasts show. The keys are Enter, F6, Tab and Escape. The pointer presses
// Undo and the error toast's close button, and then stays in the region. In jsdom. Not covered:
// Shift+Tab, F6 with nothing focused, swiping, a stack past `maxVisible`, `expanded`, the window
// losing focus, a promise toast, a pending action, what a screen reader hears, and the pointer
// leaving the region.
import { DestroyRef, Directive, afterNextRender, booleanAttribute, inject, input, type Type } from '@angular/core';
import {
  ToastClose as ToastClosePrimitive,
  ToastTitle as ToastTitlePrimitive,
  type ToastType,
} from '@ui-sdk/angular/toast';
import { Button, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { ariaSnapshot, click, explore, press, wait, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective, type Break } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastIcon,
  ToastRegion,
  ToastTitle,
  Toaster,
  createToaster,
} from './toast';

// ---- K3 ----------------------------------------------------------------------------------

// Both suites take seconds on a quiet machine. The K4 search passed 120 seconds at a load average of 40.
const RULE_TIMEOUT_MS = 300_000;

// A queue of its own for each render, with one toast that stays, so the first render shows it.
@Directive({ selector: '[seed]', exportAs: 'seed' })
class Seed {
  readonly type = input<ToastType>();
  readonly description = input<string>();
  readonly action = input<string>();
  readonly empty = input(false, { transform: booleanAttribute });
  readonly queue = createToaster();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.queue.dismiss());
    // After the region is on the page: ui-sdk reports a toast that no region renders.
    afterNextRender(() => this.show());
  }

  private show() {
    if (this.empty()) return;
    const action = this.action();
    this.queue('Event created', {
      type: this.type(),
      description: this.description(),
      action: action ? { label: action } : undefined,
      duration: Infinity,
    });
  }
}

const imports = [Seed, Toast, ToastAction, ToastClose, ToastContent, ToastDescription, ToastRegion, ToastTitle, Toaster];

const TYPES = [undefined, ...allOf<ToastType>()(['default', 'success', 'info', 'warning', 'error', 'loading'])] as const;
const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

// The attribute lucide writes on the icon of each type.
const ICONS: Readonly<Record<ToastType, string | null>> = {
  default: null,
  success: 'lucideCircleCheck',
  info: 'lucideInfo',
  warning: 'lucideTriangleExclamationPoint',
  error: 'lucideOctagonX',
  loading: 'lucideLoaderCircle',
};
const REGION = '[data-slot="toast-region"]';
const TOAST = '[data-slot="toast"]';
const REGION_CLASSES = ['pointer-events-none', 'fixed', 'inset-x-4', 'bottom-4', 'z-50', 'bg-transparent', 'sm:right-4', 'sm:w-full'];
const TOAST_CLASSES = ['group/toast', 'pointer-events-auto', 'absolute', 'bg-popover', 'text-popover-foreground', 'shadow-lg', 'h-(--height)', 'data-swiping:transition-none'];
const CONTENT_CLASSES = ['flex', 'h-full', 'items-center', 'gap-3', 'overflow-hidden', 'group-not-data-front/toast:opacity-0', 'group-data-expanded/toast:opacity-100'];
const closeClasses = (userClass?: string) =>
  cn(
    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
    "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
    userClass,
  ).split(' ');

// The toast `t0Toaster` draws, for every type, with and without a description and an action.
const toasterAxes = {
  type: TYPES,
  description: [undefined, 'Sunday, December 3 at 9:00 AM'],
  action: [undefined, 'Undo'],
  userClass: [undefined, 'max-w-md'],
} as const;
type ToasterInputs = Combination<typeof toasterAxes>;
const toasterTemplate = ({ type, description, action, userClass }: ToasterInputs) =>
  `<div t0Toaster seed #seed="seed" [toaster]="seed.queue" ${attrs({ type, description, action, class: userClass })}></div>`;
const toasterParts = ({ type = 'default', description, action, userClass }: ToasterInputs): PartContract[] => [
  {
    part: 'ToastRegion',
    selector: REGION,
    role: 'region',
    name: 'Notifications',
    slot: 'toast-region',
    attributes: { 'data-side': 'bottom', 'data-align': 'end', 'aria-keyshortcuts': 'F6' },
    classes: [...REGION_CLASSES, userClass ?? 'max-w-sm'],
    absent: userClass ? ['max-w-sm'] : [],
  },
  {
    part: 'Toast',
    selector: TOAST,
    role: 'listitem',
    name: 'Event created',
    slot: 'toast',
    attributes: { 'data-type': type, 'data-front': '', tabindex: '0' },
    classes: [...TOAST_CLASSES, 'rounded-2xl'],
  },
  { part: 'ToastContent', selector: `${TOAST} > [data-slot="toast-content"]`, slot: 'toast-content', classes: [...CONTENT_CLASSES, 'p-4'] },
  { part: 'ToastIcon', selector: '[data-slot="toast-icon"]', count: ICONS[type] ? 1 : 0, classes: ['shrink-0', '[&_svg]:pointer-events-none'] },
  {
    part: 'ToastIcon glyph',
    selector: '[data-slot="toast-icon"] > svg',
    count: ICONS[type] ? 1 : 0,
    attributes: { [ICONS[type] ?? 'none']: '', 'aria-hidden': 'true' },
    classes: type === 'error' ? ['text-destructive'] : type === 'loading' ? ['animate-spin'] : [],
  },
  { part: 'ToastTitle', selector: '[data-slot="toast-title"]', slot: 'toast-title', attributes: { hidden: null }, classes: ['text-sm', 'font-medium'] },
  {
    part: 'ToastDescription',
    selector: '[data-slot="toast-description"]',
    slot: 'toast-description',
    attributes: { hidden: description ? null : '' },
    classes: ['text-sm', 'text-muted-foreground'],
  },
  {
    part: 'ToastAction',
    selector: '[data-slot="toast-action"]',
    count: action ? 1 : 0,
    role: 'button',
    name: 'Undo',
    slot: 'toast-action',
    attributes: { 'data-variant': 'outline', 'data-size': 'sm' },
    classes: cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0').split(' '),
  },
  {
    part: 'ToastClose',
    selector: '[data-slot="toast-close"]',
    role: 'button',
    name: 'Close toast',
    slot: 'toast-close',
    attributes: { 'data-variant': 'ghost', 'data-size': 'icon-sm' },
    classes: closeClasses(),
  },
  { part: 'ToastClose icon', selector: '[data-slot="toast-close"] > svg', attributes: { lucideX: '', 'aria-hidden': 'true' } },
];

// A region an app composes itself, and the inputs it hands to the ui-sdk region inside it.
const regionAxes = {
  side: [undefined, 'top', 'bottom'],
  align: [undefined, 'start', 'center', 'end'],
  label: [undefined, 'Alerts'],
  empty: [undefined, true],
  userClass: [undefined, 'max-w-md'],
} as const;
type RegionInputs = Combination<typeof regionAxes>;
const composed = (region: string, toast: string) => `
  <div t0ToastRegion seed #seed="seed" [toaster]="seed.queue" action="Undo" description="Sunday, December 3 at 9:00 AM" ${region}>
    <ng-template let-toast>${toast}</ng-template>
  </div>`;
const regionTemplate = ({ side, align, label, empty, userClass }: RegionInputs) =>
  composed(
    attrs({ side, align, 'aria-label': label, empty, class: userClass }),
    `<li [t0Toast]="toast"><div t0ToastTitle></div></li>`,
  );
const regionParts = ({ side = 'bottom', align = 'end', label, empty, userClass }: RegionInputs): PartContract[] => [
  // An empty region is no landmark, so a page never has an empty one.
  {
    part: 'ToastRegion',
    selector: REGION,
    ...(empty ? {} : { role: 'region', name: label ?? 'Notifications' }),
    slot: 'toast-region',
    attributes: { 'data-side': side, 'data-align': align, popover: 'manual', ...(empty ? { role: null } : {}) },
    classes: [...REGION_CLASSES, userClass ?? 'max-w-sm'],
    absent: userClass ? ['max-w-sm'] : [],
  },
  { part: 'ToastRegion host', selector: '[t0ToastRegion]', classes: ['contents'], absent: REGION_CLASSES },
  { part: 'Toast', selector: TOAST, count: empty ? 0 : 1, role: 'listitem', name: 'Event created', slot: 'toast' },
];

// Each part an app writes in its own toast, with and without a class of its own.
const partAxes = { custom: [undefined, true], closeText: [undefined, 'Dismiss'] } as const;
type PartInputs = Combination<typeof partAxes>;
const mine = (custom: true | undefined, value: string) => (custom ? `class="${value}"` : '');
const partTemplate = ({ custom, closeText }: PartInputs) =>
  composed(
    '',
    `<li [t0Toast]="toast" ${mine(custom, 'rounded-none')}>
      <div t0ToastContent ${mine(custom, 'p-6')}>
        <div t0ToastTitle ${mine(custom, 'text-base')}></div>
        <div t0ToastDescription ${mine(custom, 'text-foreground')}></div>
        <button t0ToastClose ${mine(custom, 'text-foreground')} ${closeText ? `aria-label="${closeText}"` : ''}>${closeText ?? ''}</button>
      </div>
    </li>`,
  );
const swapped = (custom: true | undefined, own: string, theirs: string) => ({
  classes: [custom ? own : theirs],
  absent: custom ? [theirs] : [],
});
const partParts = ({ custom, closeText }: PartInputs): PartContract[] => {
  const close = swapped(custom, 'text-foreground', 'text-muted-foreground');
  return [
    {
      part: 'Toast',
      selector: TOAST,
      role: 'listitem',
      name: 'Event created',
      slot: 'toast',
      attributes: { 'data-type': 'default', tabindex: '0' },
      classes: [...TOAST_CLASSES, ...swapped(custom, 'rounded-none', 'rounded-2xl').classes],
      absent: swapped(custom, 'rounded-none', 'rounded-2xl').absent,
    },
    {
      part: 'ToastContent',
      selector: '[data-slot="toast-content"]',
      slot: 'toast-content',
      classes: [...CONTENT_CLASSES, ...swapped(custom, 'p-6', 'p-4').classes],
      absent: swapped(custom, 'p-6', 'p-4').absent,
    },
    { part: 'ToastTitle', selector: '[data-slot="toast-title"]', slot: 'toast-title', ...swapped(custom, 'text-base', 'text-sm') },
    { part: 'ToastDescription', selector: '[data-slot="toast-description"]', slot: 'toast-description', ...swapped(custom, 'text-foreground', 'text-muted-foreground') },
    {
      part: 'ToastClose',
      selector: '[data-slot="toast-close"]',
      role: 'button',
      name: closeText ?? 'Close toast',
      slot: 'toast-close',
      attributes: { 'data-variant': 'ghost', 'data-size': 'icon-sm' },
      classes: closeClasses(custom ? 'text-foreground' : undefined).filter((name) => name !== close.absent[0]),
      absent: close.absent,
    },
    // The built-in icon is drawn only when the app gives the button no content.
    { part: 'ToastClose icon', selector: '[data-slot="toast-close"] > svg', count: closeText ? 0 : 1 },
  ];
};

// ToastAction takes any Button variant and size, and is an outline `sm` button without them.
const actionAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type ActionInputs = Combination<typeof actionAxes>;
const actionTemplate = ({ variant, size, userClass }: ActionInputs) =>
  composed('', `<li [t0Toast]="toast"><div t0ToastTitle></div><button t0ToastAction ${attrs({ variant, size, class: userClass })}></button></li>`);
const actionParts = ({ variant = 'outline', size = 'sm', userClass }: ActionInputs): PartContract[] => [
  {
    part: 'ToastAction',
    selector: '[data-slot="toast-action"]',
    role: 'button',
    name: 'Undo',
    slot: 'toast-action',
    attributes: { 'data-variant': variant, 'data-size': size, hidden: null },
    classes: cn(buttonVariants({ variant, size }), 'shrink-0', userClass).split(' '),
    absent: userClass ? ['px-2', 'px-2.5'] : [],
  },
];

describe('Toast rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: the toast of t0Toaster holds its contract for every type, description, action and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toast', axes: toasterAxes, imports, template: toasterTemplate, parts: toasterParts }));
  });

  it('catches a broken type icon: a Toaster that draws the error icon for no type', async ({ task }) => {
    const Broken = toasterWith(ToastIcon, forkPart(ToastIcon, withTemplate((template) => template.replace("@case ('error')", "@case ('failure')"))));
    const result = await checkVariants({
      component: 'toast',
      axes: toasterAxes,
      imports: swap(imports, Toaster, Broken),
      template: toasterTemplate,
      parts: toasterParts,
    });
    catches(task, result, /ToastIcon glyph \[type=error, .*0 elements match .*, expected 1/);
  });

  it('K3: t0ToastRegion holds its contract for every side, alignment, label, user class and an empty queue', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toast', axes: regionAxes, imports, template: regionTemplate, parts: regionParts }));
  });

  it('catches a broken region input: a ToastRegion that does not hand `side` to the ui-sdk region', async ({ task }) => {
    const Broken = forkPart(ToastRegion, withTemplate((template) => template.replace('[side]="side()"', '')));
    const result = await checkVariants({
      component: 'toast',
      axes: regionAxes,
      imports: swap(imports, ToastRegion, Broken),
      template: regionTemplate,
      parts: regionParts,
    });
    catches(task, result, /ToastRegion \[side=top, .*data-side is "bottom", expected "top"/);
  });

  it('K3: the parts of a toast hold their contract with and without a class of their own', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toast', axes: partAxes, imports, template: partTemplate, parts: partParts }));
  });

  it('catches a broken class binding: a Toast that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Toast, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'toast',
      axes: partAxes,
      imports: swap(imports, Toast, Broken),
      template: partTemplate,
      parts: partParts,
    });
    catches(task, result, /Toast \[custom=unset, .*lacks the class bg-popover/);
  });

  it('K3: ToastAction holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toast', axes: actionAxes, imports, template: actionTemplate, parts: actionParts }));
  });

  it('catches a broken variant: a ToastAction that does not write data-variant', async ({ task }) => {
    const Broken = forkPart(ToastAction, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({
      component: 'toast',
      axes: actionAxes,
      imports: swap(imports, ToastAction, Broken),
      template: actionTemplate,
      parts: actionParts,
    });
    catches(task, result, /ToastAction \[variant=ghost, .*data-variant is null, expected "ghost"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// Each button shows a toast with a fixed id, so a second press updates the toast that shows.
const FIXTURE = `
  <button t0Button (action)="event()">Show Toast</button>
  <button t0Button (action)="error()">Show Error</button>
  <div t0Toaster [toaster]="queue"></div>
`;
const mountWith = async (toaster: Type<unknown>) => {
  const queue = createToaster();
  const mounted = await mount(FIXTURE, [Button, toaster], {
    queue,
    event: () => queue('Event created', { id: 'event', description: 'Sunday, December 3 at 9:00 AM', action: { label: 'Undo' } }),
    error: () => queue.error('Upload failed', { id: 'error' }),
  });
  mounted.fixture.componentRef.onDestroy(() => queue.dismiss());
  return mounted;
};

type Id = 'event' | 'error';
type Focus = 'page' | 'Show Toast' | 'Show Error' | `toast ${Id}` | 'Undo' | `Close ${Id}`;
const TITLES: Readonly<Record<string, Id>> = { 'Event created': 'event', 'Upload failed': 'error' };
const DURATION_MS = 5000;

const toasts = (body: HTMLElement) => [...body.querySelectorAll(TOAST)];
const idOf = (toast: Element | null): Id | undefined =>
  TITLES[toast?.querySelector('[data-slot="toast-title"]')?.textContent?.trim() ?? ''];
const toastWith = (id: Id) => (body: HTMLElement) => toasts(body).find((toast) => idOf(toast) === id);
const closeOf = (id: Id) => (body: HTMLElement) => toastWith(id)(body)?.querySelector('[data-slot="toast-close"]');
const undo = (body: HTMLElement) => toastWith('event')(body)?.querySelector('[data-slot="toast-action"]');

// F6 with nothing focused is left out: ui-sdk then has no place to send focus back to.
const somethingFocused = (body: HTMLElement) => body.ownerDocument.activeElement !== body;
const steps = [
  press('Enter'),
  { ...press('F6'), enabled: somethingFocused },
  press('Tab'),
  press('Escape'),
  click('Undo', undo),
  click('Close error', closeOf('error')),
  wait(DURATION_MS),
];

// The reference model, from the Keyboard and Tested Behavior sections of ui-sdk's toast docs. A
// toast with an id that shows is updated in place, and a new one comes first. F6 moves focus to
// the newest toast and back. Tab walks the toasts and their buttons, and Tab past the last one
// goes back where F6 came from, or leaves the page when F6 did not bring focus in. Escape or a
// button closes a toast: focus then goes to the next toast, or back to the control that had it
// before the region. A toast leaves after five seconds unless focus or the pointer is in the
// region.
type PageButton = 'Show Toast' | 'Show Error';
interface State {
  /** Newest first. */
  readonly toasts: readonly Id[];
  readonly focus: Focus;
  /** The page button that last had focus: where focus goes back to. */
  readonly origin: PageButton;
  /** Whether F6 brought focus into the region. */
  readonly shortcut: boolean;
  /** Whether the pointer is in the region. */
  readonly hover: boolean;
}
const INITIAL: State = { toasts: [], focus: 'Show Toast', origin: 'Show Toast', shortcut: false, hover: false };
const PAGE: readonly Focus[] = ['Show Toast', 'Show Error'];
const controlsOf = (id: Id): Focus[] => (id === 'event' ? ['toast event', 'Undo', 'Close event'] : ['toast error', 'Close error']);
const toastOf = (focus: Focus): Id | null => (focus === 'Undo' ? 'event' : ((/^(?:toast|Close) (event|error)$/.exec(focus)?.[1] as Id) ?? null));
const show = (state: State, id: Id): readonly Id[] => (state.toasts.includes(id) ? state.toasts : [id, ...state.toasts]);
/** Focus on a control outside the region, or on the page body. */
const out = (state: State, focus: PageButton | 'page'): State => ({
  ...state,
  focus,
  origin: focus === 'page' ? state.origin : focus,
  shortcut: false,
});
const dismiss = (state: State, id: Id): State => {
  const at = state.toasts.indexOf(id);
  const rest = state.toasts.filter((toast) => toast !== id);
  if (at === -1 || toastOf(state.focus) !== id) return { ...state, toasts: rest };
  const next = state.toasts[at + 1] ?? state.toasts[at - 1];
  return next ? { ...state, toasts: rest, focus: `toast ${next}` } : { ...out(state, state.origin), toasts: rest };
};
const pressed = (state: State, focus: Focus): State => {
  if (focus === 'Show Toast') return { ...state, toasts: show(state, 'event') };
  if (focus === 'Show Error') return { ...state, toasts: show(state, 'error') };
  const id = toastOf(focus);
  return id && !focus.startsWith('toast') ? dismiss(state, id) : state;
};

// The page shows none of `origin`, `shortcut` and `hover`. The helper compares the whole of `view`
// with the model, so `view` copies these three from the model's last state.
let modelled = INITIAL;
const model: Model<State> = {
  initial: INITIAL,
  next(state, step) {
    return (modelled = advance(state, step));
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return { ...modelled, toasts: toasts(body).map((toast) => idOf(toast)!), focus: focusOf(active, body) };
  },
};
function focusOf(active: Element | null, body: HTMLElement): Focus {
  if (!active || active === body) return 'page';
  const toast = active.closest(TOAST);
  if (!toast) return active.textContent!.trim() as Focus;
  if (active === toast) return `toast ${idOf(toast)!}`;
  return active.matches('[data-slot="toast-action"]') ? 'Undo' : `Close ${idOf(toast)!}`;
}
function advance(state: State, step: string): State {
  const inside = toastOf(state.focus) !== null;
  switch (step) {
    case 'press Enter':
      return pressed(state, state.focus);
    case 'press Escape': {
      const id = toastOf(state.focus);
      return id ? dismiss(state, id) : state;
    }
    case 'press F6':
      if (inside) return out(state, state.origin);
      return state.toasts.length ? { ...state, focus: `toast ${state.toasts[0]!}`, shortcut: true } : state;
    case 'press Tab': {
      if (state.focus === 'page') return out(state, 'Show Toast');
      const order = [...PAGE, ...state.toasts.flatMap(controlsOf)];
      const next = order[order.indexOf(state.focus) + 1];
      if (!next) return out(state, state.shortcut ? state.origin : 'page');
      return PAGE.includes(next) ? out(state, next as PageButton) : { ...state, focus: next };
    }
    case 'click Undo':
      return dismiss({ ...state, focus: 'Undo', hover: true }, 'event');
    case 'click Close error':
      return dismiss({ ...state, focus: 'Close error', hover: true }, 'error');
    case `wait ${DURATION_MS}ms`:
      return inside || state.hover ? state : { ...state, toasts: [] };
    default:
      return state;
  }
}

const shownToastIsNamed: Invariant = {
  name: 'a shown toast is named by its title',
  check: ({ body }) => {
    for (const toast of toasts(body)) {
      const id = toast.getAttribute('aria-labelledby');
      const title = id ? body.ownerDocument.getElementById(id) : null;
      if (!title?.textContent?.trim()) return 'a toast has no aria-labelledby that points to a title with text';
    }
    return undefined;
  },
};

const regionIsALandmarkOnlyWithToasts: Invariant = {
  name: 'the region is a named landmark exactly while it has toasts',
  check: ({ body }) => {
    const region = body.querySelector(REGION);
    if (!region) return 'the page has no toast region';
    const shown = toasts(body).length > 0;
    const landmark = region.getAttribute('role') === 'region' && !!region.getAttribute('aria-label');
    if (shown && !landmark) return 'the region has toasts and is not a named landmark';
    return !shown && region.hasAttribute('role') ? 'the region is empty and is still a landmark' : undefined;
  },
};

// ui-sdk's two announcers are added to the page once and outlive a mount, so their place in the
// page differs between the first mount and the next. They are left out of what tells states apart.
const observe = (body: HTMLElement) =>
  ariaSnapshot(body)
    .split('\n')
    .filter((line) => !/^(status|alert)( |$)/.test(line))
    .join('\n');

const exploration = (toaster: Type<unknown>) => {
  return {
    component: 'toast',
    mount: () => {
      modelled = INITIAL;
      return mountWith(toaster);
    },
    // Focus starts on the first button, as it would for someone who tabbed to it.
    start: [press('Tab')],
    steps,
    model,
    observe,
    // Deeper than the default 8: a state with the pointer in the region and two toasts needs a
    // click that closes a toast, then the keys that show it again.
    bound: { depth: 40, states: 400 },
    invariants: [...COMMON, shownToastIsNamed, regionIsALandmarkOnlyWithToasts],
  };
};

/** The real Toaster with one of the parts it renders replaced by a fork of that part. */
const toasterWith = (real: Type<unknown>, fork: Type<unknown>): Type<unknown> => {
  const inside: Break = (config) => ({ ...config, imports: swap(config.imports ?? [], real, fork) });
  return forkPart(Toaster, inside);
};

describe('Toast rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(Toaster)));
  });

  it('catches a broken close: a ToastClose that does not compose the ui-sdk ToastClose', async ({ task }) => {
    const Broken = forkPart(ToastClose, withoutHostDirective(ToastClosePrimitive));
    const result = await explore(exploration(toasterWith(ToastClose, Broken)));
    catches(task, result, /reference model: the model expects \{"toasts":\[\],[^\n]*the page shows \{"toasts":\["error"\],"focus":"Close error"/);
  });

  it('catches a broken title: a ToastTitle that does not compose the ui-sdk ToastTitle', async ({ task }) => {
    const Broken = forkPart(ToastTitle, withoutHostDirective(ToastTitlePrimitive));
    const result = await explore(exploration(toasterWith(ToastTitle, Broken)));
    catches(task, result, /a shown toast is named by its title/);
  });
});
