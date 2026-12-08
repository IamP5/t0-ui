// K3 and K4 for drawer.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a drawer assistive tech cannot name, a sheet whose
// corners and border are drawn for another edge, or a trigger that draws as the wrong variant.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user is trapped
// outside the drawer, loses focus when it closes, or cannot close it.
// K4 scope: one modal bottom drawer with its swipe handle, a read-only field and two closing
// buttons, in jsdom. Not covered, because jsdom has no layout and no touch:
// - A drag of the sheet or of the handle, with a finger, a mouse or a pen: swipe to dismiss, a
//   fling, a drag that settles on a snap point, rubber banding, and a drag that scrolls content
//   first. Every box is empty in jsdom, so the sheet has no extent to drag across.
// - A move between snap points from the handle. The fixture has one snap point, `content`. With
//   several, jsdom gives each the same extent of 0px and the drawer rests on `content` whatever the
//   handle is asked, so the handle's Enter, Space, arrows, Home and End have nowhere to go here.
//   They are steps below all the same: the model says they change nothing and never close the drawer.
// - The scroll-snap driver, the on-screen keyboard, `modalAbove`, `modal` other than `true`,
//   nested drawers beyond the fade of their content, a controlled `open`, typing, scroll lock, and the backdrop really covering the
//   page (the trigger is clicked only while the drawer is closed).
import {
  DrawerClose as DrawerClosePrimitive,
  DrawerTitle as DrawerTitlePrimitive,
} from '@ui-sdk/angular/drawer';
import { Button, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import userEvent from '@testing-library/user-event';
import { compile } from 'tailwindcss';
import { attrs, forkMounts, forkPart, mount, swap, withHost, withoutHostDirective, withTemplate } from '../../../testing/mount';
import { catches, holds, type RuleResult } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from './drawer';

const imports = [
  Button,
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

// The page is left to right, so `start` is the left edge and `end` the right one.
const EDGES = {
  bottom: { edge: 'bottom', direction: 'down', axis: 'y' },
  top: { edge: 'top', direction: 'up', axis: 'y' },
  left: { edge: 'left', direction: 'left', axis: 'x' },
  right: { edge: 'right', direction: 'right', axis: 'x' },
  start: { edge: 'left', direction: 'left', axis: 'x' },
  end: { edge: 'right', direction: 'right', axis: 'x' },
} as const;
type Side = keyof typeof EDGES;

const contentAxes = {
  side: [undefined, ...allOf<Side>()(['bottom', 'top', 'left', 'right', 'start', 'end'])],
  showSwipeHandle: [undefined, true, false],
  // An empty list is left out: ui-sdk warns about it, and strict mode makes the warning an error.
  snapPoints: [undefined, [0.5, 1]],
  userClass: [undefined, 'text-base'],
} as const;
type ContentInputs = Combination<typeof contentAxes>;
const contentTemplate = ({ side, showSwipeHandle, snapPoints, userClass }: ContentInputs) => `
  <ng-container t0Drawer [defaultOpen]="true" ${attrs({ side, showSwipeHandle, snapPoints })}>
    <button t0DrawerTrigger>Open drawer</button>
    <div t0DrawerBackdrop></div>
    <div t0DrawerContent ${attrs({ class: userClass })}>
      <div t0DrawerHeader>
        <h2 t0DrawerTitle>Delivery</h2>
        <p t0DrawerDescription>Pick a delivery time.</p>
      </div>
      <div t0DrawerFooter><button t0DrawerClose>Cancel</button></div>
    </div>
  </ng-container>`;
const contentParts = ({ side = 'bottom', showSwipeHandle = false, snapPoints, userClass }: ContentInputs): PartContract[] => {
  const { edge, direction, axis } = EDGES[side];
  return [
    {
      part: 'DrawerContent',
      selector: '[data-slot="drawer-content"][role="dialog"]',
      role: 'dialog',
      name: 'Delivery',
      slot: 'drawer-content',
      attributes: {
        'aria-modal': 'true',
        hidden: null,
        'data-side': edge,
        'data-swipe-direction': direction,
        'data-swipe-axis': axis,
        'data-snap-points': snapPoints?.length ? '' : null,
      },
      classes: ['group/drawer-popup', 'bg-popover', 'text-popover-foreground', 'data-[swipe-direction=down]:rounded-t-xl', 'data-[swipe-axis=x]:w-3/4', userClass ?? 'text-sm'],
      absent: userClass ? ['text-sm'] : [],
    },
    {
      part: 'DrawerContent inner wrapper',
      selector: '[data-slot="drawer-content"]:not([role])',
      slot: 'drawer-content',
      classes: ['flex-1', 'overflow-hidden', '[[data-nested-open]>&]:opacity-0'],
    },
    {
      part: 'DrawerContent swipe handle',
      selector: '[role="dialog"] > [data-slot="drawer-handle"]:first-child',
      count: showSwipeHandle ? 1 : 0,
      role: 'button',
      name: 'Resize',
      slot: 'drawer-handle',
      attributes: { type: 'button' },
      classes: ['cursor-grab', 'after:bg-muted'],
    },
    { part: 'DrawerBackdrop', selector: '[data-slot="drawer-backdrop"]', slot: 'drawer-backdrop', attributes: { hidden: null }, classes: ['fixed', 'inset-0', 'bg-black/10'] },
    { part: 'DrawerHeader', selector: '[data-slot="drawer-header"]', slot: 'drawer-header', classes: ['p-4', 'pb-0'] },
    { part: 'DrawerTitle', selector: '[data-slot="drawer-title"]', role: 'heading', name: 'Delivery', slot: 'drawer-title', classes: ['font-heading', 'text-foreground'] },
    { part: 'DrawerDescription', selector: '[data-slot="drawer-description"]', slot: 'drawer-description', classes: ['text-muted-foreground'] },
    { part: 'DrawerFooter', selector: '[data-slot="drawer-footer"]', slot: 'drawer-footer', classes: ['mt-auto', 'pt-0'] },
  ];
};

// `aria-modal` says the page behind is inert, which holds for `modal` true only.
const modalAxes = { modal: [undefined, true, false, 'trap-focus'] } as const;
const modalTemplate = ({ modal }: Combination<typeof modalAxes>) => `
  <ng-container t0Drawer [defaultOpen]="true" ${attrs({ modal })}>
    <div t0DrawerContent><h2 t0DrawerTitle>Delivery</h2></div>
  </ng-container>`;
const modalParts = ({ modal = true }: Combination<typeof modalAxes>): PartContract[] => [
  {
    part: 'DrawerContent',
    selector: '[data-slot="drawer-content"][role="dialog"]',
    role: 'dialog',
    name: 'Delivery',
    attributes: { 'aria-modal': modal === true ? 'true' : null },
  },
];

const handleAxes = { label: [undefined, 'Grow the sheet'], userClass: [undefined, 'cursor-pointer'] } as const;
const handleTemplate = ({ label, userClass }: Combination<typeof handleAxes>) => `
  <ng-container t0Drawer [defaultOpen]="true">
    <div t0DrawerContent>
      <h2 t0DrawerTitle>Delivery</h2>
      <button t0DrawerHandle ${attrs({ 'aria-label': label, class: userClass })}></button>
    </div>
  </ng-container>`;
const handleParts = ({ label, userClass }: Combination<typeof handleAxes>): PartContract[] => [
  {
    part: 'DrawerHandle',
    selector: '[data-slot="drawer-handle"]',
    role: 'button',
    name: label ?? 'Resize',
    slot: 'drawer-handle',
    attributes: { type: 'button', 'aria-label': label ?? 'Resize' },
    classes: ['relative', 'z-10', 'after:rounded-full', userClass ?? 'cursor-grab'],
    absent: userClass ? ['cursor-grab'] : [],
  },
];

// DrawerTrigger and DrawerClose take the Button look only when they name a variant.
const styledAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof styledAxes>;
const styled = ({ variant, size, userClass }: Styled) => ({
  attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
  classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
  absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
});
const triggerTemplate = (inputs: Styled) => `
  <ng-container t0Drawer>
    <button t0DrawerTrigger ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Open drawer</button>
    <div t0DrawerContent><h2 t0DrawerTitle>Delivery</h2></div>
  </ng-container>`;
const closeTemplate = (inputs: Styled) => `
  <ng-container t0Drawer [defaultOpen]="true">
    <button t0DrawerTrigger>Open drawer</button>
    <div t0DrawerContent>
      <h2 t0DrawerTitle>Delivery</h2>
      <button t0DrawerClose ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Cancel</button>
    </div>
  </ng-container>`;
const triggerParts = (inputs: Styled): PartContract[] => [
  {
    part: 'DrawerTrigger',
    selector: '[data-slot="drawer-trigger"]',
    role: 'button',
    name: 'Open drawer',
    slot: 'drawer-trigger',
    ...styled(inputs),
    attributes: { ...styled(inputs).attributes, 'aria-haspopup': 'dialog', type: 'button' },
  },
];
const closeParts = (inputs: Styled): PartContract[] => [
  { part: 'DrawerClose', selector: '[data-slot="drawer-close"]', role: 'button', name: 'Cancel', slot: 'drawer-close', ...styled(inputs) },
];

describe('Drawer rules: K3', () => {
  it('K3: the content parts hold their contract for every side, handle, snap point list and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'drawer', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: DrawerContent is marked modal only when the page behind is inert', async ({ task }) => {
    holds(task, await checkVariants({ component: 'drawer', axes: modalAxes, imports, template: modalTemplate, parts: modalParts }));
  });

  it('K3: DrawerHandle holds its contract for every name and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'drawer', axes: handleAxes, imports, template: handleTemplate, parts: handleParts }));
  });

  it('K3: DrawerTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'drawer', axes: styledAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: DrawerClose holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'drawer', axes: styledAxes, imports, template: closeTemplate, parts: closeParts }));
  });

  it('catches a broken edge: a DrawerContent that does not say which way it swipes', async ({ task }) => {
    const Broken = forkPart(DrawerContent, withHost('[attr.data-swipe-direction]', undefined));
    const result = await checkVariants({
      component: 'drawer',
      axes: contentAxes,
      imports: swap(imports, DrawerContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /side=top, .*data-swipe-direction is null, expected "up"/);
  });

  it('catches a broken handle input: a DrawerContent that ignores `showSwipeHandle`', async ({ task }) => {
    const Broken = forkPart(
      DrawerContent,
      withTemplate((template) => template.replace('@if (drawer.showSwipeHandle())', '@if (true)')),
    );
    const result = await checkVariants({
      component: 'drawer',
      axes: contentAxes,
      imports: swap(imports, DrawerContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /showSwipeHandle=false, .*1 elements match .*drawer-handle.*, expected 0/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Drawer showSwipeHandle>
    <button t0DrawerTrigger>Open drawer</button>
    <div t0DrawerBackdrop></div>
    <div t0DrawerContent>
      <div t0DrawerHeader>
        <h2 t0DrawerTitle>Delivery</h2>
        <p t0DrawerDescription>Pick a delivery time.</p>
      </div>
      <input aria-label="Note" readonly />
      <div t0DrawerFooter>
        <button t0DrawerClose value="confirm">Confirm time</button>
        <button t0DrawerClose>Cancel</button>
      </div>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, input')].find((element) => labelOf(element) === name);
const content = (body: HTMLElement) => body.querySelector('[data-slot="drawer-content"][role="dialog"]');
const isOpen = (body: HTMLElement) => {
  const drawer = content(body);
  return !!drawer && !isHidden(drawer);
};

const steps = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  // The handle's keys. The drawer comes from the bottom, so its axis is vertical.
  press('ArrowUp'),
  press('ArrowDown'),
  press('Home'),
  press('End'),
  // In a browser the backdrop covers the trigger while the drawer is open. jsdom has no layout.
  click('the trigger', (body) => (isOpen(body) ? null : control('Open drawer')(body))),
  click('Confirm time', control('Confirm time')),
  click('Cancel', control('Cancel')),
  click('the handle', control('Resize')),
  click('the backdrop', (body) => body.querySelector('[data-slot="drawer-backdrop"]')),
  clickOutside(),
];

// The reference model, from the WAI-ARIA modal dialog pattern and ui-sdk's drawer docs: a modal
// drawer opens from its trigger with focus on its first control, keeps Tab inside, and Escape, a
// Close part and a press outside each close it and put focus back on the trigger. The handle is
// the first control. It moves between snap points and never closes the drawer, and with the one
// snap point of this fixture it has nowhere to move. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Open drawer' | 'After' | 'Resize' | 'Note' | 'Confirm time' | 'Cancel';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Open drawer', 'After'];
const INSIDE: readonly Focus[] = ['Resize', 'Note', 'Confirm time', 'Cancel'];
const CLOSERS: readonly Focus[] = ['Confirm time', 'Cancel'];
const HANDLE_KEYS = ['press ArrowUp', 'press ArrowDown', 'press Home', 'press End'];
const CLOSED: State = { open: false, focus: 'Open drawer' };
const OPENED: State = { open: true, focus: 'Resize' };
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? OUTSIDE[0]! : OUTSIDE.at(-1)!;
  return OUTSIDE[OUTSIDE.indexOf(focus) + by] ?? 'page';
};
/** Tab in the drawer wraps around. */
const tabInside = (focus: Focus, by: 1 | -1): Focus =>
  INSIDE[(INSIDE.indexOf(focus) + by + INSIDE.length) % INSIDE.length]!;

const model: Model<State> = {
  initial: CLOSED,
  next(state, step) {
    if (HANDLE_KEYS.includes(step)) return state;
    if (!state.open) {
      if (step === 'click the trigger') return OPENED;
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Open drawer' ? OPENED : state;
      if (step === 'press Tab') return { open: false, focus: tabOnPage(state.focus, 1) };
      if (step === 'press Shift+Tab') return { open: false, focus: tabOnPage(state.focus, -1) };
      // A press on the page while nothing is open takes focus off the control that had it.
      if (step === 'click outside') return { open: false, focus: 'page' };
      return state;
    }
    if (step === 'press Tab') return { open: true, focus: tabInside(state.focus, 1) };
    if (step === 'press Shift+Tab') return { open: true, focus: tabInside(state.focus, -1) };
    // Enter and Space press the focused button. The handle and the read-only field keep the drawer open.
    if (step === 'press Enter' || step === 'press Space') return CLOSERS.includes(state.focus) ? CLOSED : state;
    if (step === 'click the handle') return OPENED;
    return CLOSED;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return { open: isOpen(body), focus: !active || active === body ? 'page' : (labelOf(active) as Focus) };
  },
};

const openDrawerIsNamed: Invariant = {
  name: 'an open drawer is named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const id = content(body)!.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title?.textContent?.trim() ? undefined : 'the open drawer has no aria-labelledby that points to a title with text';
  },
};

const handleControlsTheDrawer: Invariant = {
  name: 'the handle of an open drawer controls it',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const handle = body.querySelector('[data-slot="drawer-handle"]');
    return handle?.getAttribute('aria-controls') === content(body)!.id
      ? undefined
      : 'the handle of the open drawer has no aria-controls that names the drawer';
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'drawer',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openDrawerIsNamed, handleControlsTheDrawer],
});

// K4 property: with a nested drawer open, the parent's content fades out and the nested drawer's
// content stays fully visible. Harm: the nested drawer opens blank. ui-sdk renders a nested drawer
// inside its parent's popup, so a fade written as a group variant reaches into the nested drawer.
// jsdom has no stylesheet, so the check compiles the wrapper's own class tokens with Tailwind and
// reads the opacity the browser would compute from them.
const nestedFixture = `
  <ng-container t0Drawer>
    <button t0DrawerTrigger>Open parent</button>
    <div t0DrawerContent>
      <h2 t0DrawerTitle>Parent</h2>
      <ng-container t0Drawer>
        <button t0DrawerTrigger>Open nested</button>
        <div t0DrawerContent><h2 t0DrawerTitle>Nested</h2></div>
      </ng-container>
    </div>
  </ng-container>`;

const nestedFade = async (parts: readonly unknown[]): Promise<RuleResult> => {
  const forks = forkMounts.count;
  const { fixture } = await mount(nestedFixture, parts);
  const user = userEvent.setup();
  for (const name of ['Open parent', 'Open nested']) {
    await user.click([...document.body.querySelectorAll('button')].find((button) => button.textContent?.trim() === name)!);
    await fixture.whenStable();
  }
  const dialogs = [...document.body.querySelectorAll('[data-slot="drawer-content"][role="dialog"]')];
  const wrapperOf = (dialog: Element) => [...dialog.children].find((child) => child.matches('[data-slot="drawer-content"]:not([role])'))!;
  const tokens = [...new Set(dialogs.flatMap((dialog) => [...wrapperOf(dialog).classList]))];
  const style = document.createElement('style');
  style.textContent = (await compile('@tailwind utilities;')).build(tokens);
  document.head.append(style);
  const opacityOf = (title: string) => {
    const dialog = dialogs.find((element) => element.querySelector('[data-slot="drawer-title"]')?.textContent?.trim() === title)!;
    return Number(getComputedStyle(wrapperOf(dialog)).opacity || 1);
  };
  const failures: string[] = [];
  if (dialogs.length !== 2) failures.push(`${dialogs.length} drawers are open, expected the parent and the nested one`);
  else {
    if (!dialogs[0]!.hasAttribute('data-nested-open')) failures.push('the parent drawer has no data-nested-open while the nested one is open');
    if (opacityOf('Parent') !== 0) failures.push(`the parent drawer's content has opacity ${opacityOf('Parent')} under the open nested drawer, expected 0`);
    if (opacityOf('Nested') !== 1) failures.push(`the nested drawer's content has opacity ${opacityOf('Nested')}, expected 1`);
  }
  style.remove();
  return {
    kind: 'K4',
    component: 'drawer',
    failures,
    summary: 'a parent drawer with a nested drawer open: the parent content fades to 0 and the nested content stays at 1, in jsdom with the wrapper tokens compiled by Tailwind',
    complete: true,
    forked: forkMounts.count > forks,
  };
};

describe('Drawer rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('K4: an open nested drawer fades its parent and keeps its own content visible', async ({ task }) => {
    holds(task, await nestedFade(imports));
  });

  it('catches a broken fade: a DrawerContent whose content fades whenever any drawer around it has one open above', async ({ task }) => {
    const Broken = forkPart(
      DrawerContent,
      withTemplate((template) =>
        template.replace('[class]="innerClasses"', 'class="flex-1 group-data-nested-open/drawer-popup:opacity-0"'),
      ),
    );
    catches(task, await nestedFade(swap(imports, DrawerContent, Broken)), /nested drawer's content has opacity 0, expected 1/);
  });

  it('catches a broken close: a DrawerClose that does not compose the ui-sdk DrawerClose', async ({ task }) => {
    const Broken = forkPart(DrawerClose, withoutHostDirective(DrawerClosePrimitive));
    const result = await explore(exploration(swap(imports, DrawerClose, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Open drawer"\}[\s\S]*click (Cancel|Confirm time)$/);
  });

  it('catches a broken title: a DrawerTitle that does not compose the ui-sdk DrawerTitle', async ({ task }) => {
    const Broken = forkPart(DrawerTitle, withoutHostDirective(DrawerTitlePrimitive));
    const result = await explore(exploration(swap(imports, DrawerTitle, Broken)));
    catches(task, result, /an open drawer is named by its title/);
  });
});
