// K3 and K4 for sheet.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a sheet assistive tech cannot name, a sheet drawn
// on another edge than `side` asks for, or a trigger that draws as the wrong variant.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user is trapped
// outside the sheet, loses focus when it closes, or cannot close it.
// K4 scope: one sheet on its default side with a read-only field and three closing buttons, in
// jsdom. `side` changes classes only, so K3 covers it and K4 does not repeat it. Not covered:
// nested sheets, `modal="trap-focus"` and `false`, a controlled `open`, typing, scroll lock, the
// backdrop really covering the page (the trigger is clicked only while the sheet is closed), and
// where the panel is drawn.
import {
  DialogClose as DialogClosePrimitive,
  DialogTitle as DialogTitlePrimitive,
} from '@ui-sdk/angular/dialog';
import { Button, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetBackdrop,
  SheetTitle,
  SheetTrigger,
  type SheetSide,
} from './sheet';

const imports = [
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetBackdrop,
  SheetTitle,
  SheetTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

const contentAxes = {
  side: [undefined, ...allOf<SheetSide>()(['top', 'right', 'bottom', 'left'])],
  showCloseButton: [undefined, true, false],
  closeLabel: [undefined, 'Close sheet'],
  userClass: [undefined, 'gap-6'],
} as const;
type Content = Combination<typeof contentAxes>;
const contentTemplate = ({ side, showCloseButton, closeLabel, userClass }: Content) => `
  <ng-container t0Sheet [defaultOpen]="true">
    <button t0SheetTrigger>Edit profile</button>
    <div t0SheetBackdrop></div>
    <div t0SheetContent ${attrs({ side, showCloseButton, closeLabel, class: userClass })}>
      <div t0SheetHeader>
        <h2 t0SheetTitle>Profile</h2>
        <p t0SheetDescription>Change your details.</p>
      </div>
      <div t0SheetFooter><button t0SheetClose>Cancel</button></div>
    </div>
  </ng-container>`;
const contentParts = ({ side = 'right', showCloseButton = true, closeLabel, userClass }: Content): PartContract[] => [
  {
    part: 'SheetContent',
    selector: '[data-slot="dialog-content"]',
    role: 'dialog',
    name: 'Profile',
    slot: 'dialog-content',
    attributes: { 'aria-modal': 'true', hidden: null, 'data-side': side },
    classes: ['bg-popover', 'text-popover-foreground', 'data-nested-open:brightness-90', 'dark:data-nested-open:brightness-50', 'motion-slide', '[--motion-duration:var(--motion-duration-morph)]', '[--motion-ease:var(--motion-ease-morph)]', `data-[side=${side}]:motion-slide-from-${side}`, userClass ?? 'gap-4'],
    absent: userClass ? ['gap-4'] : [],
  },
  {
    part: 'SheetContent close button',
    selector: '[data-slot="dialog-content"] > button[uiDialogClose]',
    count: showCloseButton ? 1 : 0,
    role: 'button',
    name: closeLabel ?? 'Close',
    slot: 'dialog-close',
    classes: cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'absolute top-3 end-3').split(' '),
  },
  {
    part: 'SheetContent close icon',
    selector: '[data-slot="dialog-content"] > button[uiDialogClose] > svg',
    count: showCloseButton ? 1 : 0,
    attributes: { 'aria-hidden': 'true' },
  },
  { part: 'SheetBackdrop', selector: '[data-slot="dialog-backdrop"]', slot: 'dialog-backdrop', attributes: { hidden: null }, classes: ['fixed', 'inset-0', 'bg-black/10', 'data-nested:opacity-0'] },
  { part: 'SheetHeader', selector: '[data-slot="sheet-header"]', slot: 'sheet-header', classes: ['flex', 'flex-col', 'gap-0.5', 'p-4'] },
  { part: 'SheetTitle', selector: '[data-slot="dialog-title"]', role: 'heading', name: 'Profile', slot: 'dialog-title', classes: ['font-heading', 'text-base', 'font-medium', 'text-foreground'] },
  { part: 'SheetDescription', selector: '[data-slot="dialog-description"]', slot: 'dialog-description', classes: ['text-sm', 'text-muted-foreground'] },
  { part: 'SheetFooter', selector: '[data-slot="sheet-footer"]', slot: 'sheet-footer', classes: ['mt-auto', 'flex', 'flex-col', 'gap-2', 'p-4'] },
];

// SheetTrigger and SheetClose take the Button look only when they name a variant.
const styledAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof styledAxes>;
const styled = ({ variant, size, userClass }: Styled) => ({
  attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
  classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
  absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
});
const triggerTemplate = (inputs: Styled) => `
  <ng-container t0Sheet>
    <button t0SheetTrigger ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Edit profile</button>
    <div t0SheetContent><h2 t0SheetTitle>Profile</h2></div>
  </ng-container>`;
const closeTemplate = (inputs: Styled) => `
  <ng-container t0Sheet [defaultOpen]="true">
    <button t0SheetTrigger>Edit profile</button>
    <div t0SheetContent [showCloseButton]="false">
      <h2 t0SheetTitle>Profile</h2>
      <button t0SheetClose ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Cancel</button>
    </div>
  </ng-container>`;
const triggerParts = (inputs: Styled): PartContract[] => [
  {
    part: 'SheetTrigger',
    selector: '[data-slot="dialog-trigger"]',
    role: 'button',
    name: 'Edit profile',
    slot: 'dialog-trigger',
    ...styled(inputs),
    attributes: { ...styled(inputs).attributes, 'aria-haspopup': 'dialog', type: 'button' },
  },
];
const closeParts = (inputs: Styled): PartContract[] => [
  { part: 'SheetClose', selector: '[data-slot="dialog-close"]', role: 'button', name: 'Cancel', slot: 'dialog-close', ...styled(inputs) },
];

describe('Sheet rules: K3', () => {
  it('K3: the content parts hold their contract for every side, close button setting and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sheet', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: SheetTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sheet', axes: styledAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: SheetClose holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'sheet', axes: styledAxes, imports, template: closeTemplate, parts: closeParts }));
  });

  it('catches a broken side: a SheetContent that does not write `side` to data-side', async ({ task }) => {
    const Broken = forkPart(SheetContent, withHost('[attr.data-side]', undefined));
    const result = await checkVariants({
      component: 'sheet',
      axes: contentAxes,
      imports: swap(imports, SheetContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /side=left, .*data-side is null, expected "left"/);
  });

  it('catches a broken close button input: a SheetContent that ignores `showCloseButton`', async ({ task }) => {
    const Broken = forkPart(
      SheetContent,
      withTemplate((template) => template.replace('@if (showCloseButton())', '@if (true)')),
    );
    const result = await checkVariants({
      component: 'sheet',
      axes: contentAxes,
      imports: swap(imports, SheetContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /showCloseButton=false, .*1 elements match \[data-slot="dialog-content"\] > button\[uiDialogClose\], expected 0/);
  });

  it('catches a broken close label: a SheetContent that ignores `closeLabel`', async ({ task }) => {
    const Broken = forkPart(
      SheetContent,
      withTemplate((template) => template.replace('{{ closeLabel() }}', 'Close')),
    );
    const result = await checkVariants({
      component: 'sheet',
      axes: contentAxes,
      imports: swap(imports, SheetContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /SheetContent close button \[.*closeLabel=Close sheet, .*accessible name is not Close sheet/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Sheet>
    <button t0SheetTrigger>Edit profile</button>
    <div t0SheetBackdrop></div>
    <div t0SheetContent>
      <div t0SheetHeader>
        <h2 t0SheetTitle>Profile</h2>
        <p t0SheetDescription>Change your details.</p>
      </div>
      <input aria-label="Name" readonly />
      <div t0SheetFooter>
        <button t0SheetClose>Cancel</button>
        <button t0SheetClose value="save">Save changes</button>
      </div>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, input')].find((element) => labelOf(element) === name);
const content = (body: HTMLElement) => body.querySelector('[data-slot="dialog-content"]');
const isOpen = (body: HTMLElement) => {
  const sheet = content(body);
  return !!sheet && !isHidden(sheet);
};

const steps = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  // In a browser the backdrop covers the trigger while the sheet is open. jsdom has no layout.
  click('the trigger', (body) => (isOpen(body) ? null : control('Edit profile')(body))),
  click('Cancel', control('Cancel')),
  click('Save changes', control('Save changes')),
  click('Close', control('Close')),
  click('the backdrop', (body) => body.querySelector('[data-slot="dialog-backdrop"]')),
];

// The reference model, from the WAI-ARIA dialog pattern and ui-sdk's dialog docs: a modal dialog
// opens from its trigger with focus on its first control, keeps Tab inside, and every way of
// closing it puts focus back on the trigger. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Edit profile' | 'After' | 'Name' | 'Cancel' | 'Save changes' | 'Close';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Edit profile', 'After'];
const INSIDE: readonly Focus[] = ['Name', 'Cancel', 'Save changes', 'Close'];
const CLOSED: State = { open: false, focus: 'Edit profile' };
const OPENED: State = { open: true, focus: 'Name' };
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? OUTSIDE[0]! : OUTSIDE.at(-1)!;
  return OUTSIDE[OUTSIDE.indexOf(focus) + by] ?? 'page';
};
/** Tab in the sheet wraps around. */
const tabInside = (focus: Focus, by: 1 | -1): Focus =>
  INSIDE[(INSIDE.indexOf(focus) + by + INSIDE.length) % INSIDE.length]!;

const model: Model<State> = {
  initial: CLOSED,
  next(state, step) {
    if (!state.open) {
      if (step === 'click the trigger') return OPENED;
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Edit profile' ? OPENED : state;
      if (step === 'press Tab') return { open: false, focus: tabOnPage(state.focus, 1) };
      if (step === 'press Shift+Tab') return { open: false, focus: tabOnPage(state.focus, -1) };
      return state;
    }
    if (step === 'press Tab') return { open: true, focus: tabInside(state.focus, 1) };
    if (step === 'press Shift+Tab') return { open: true, focus: tabInside(state.focus, -1) };
    // Enter and Space press the focused button. The read-only field ignores them.
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'Name' ? state : CLOSED;
    return CLOSED;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return { open: isOpen(body), focus: !active || active === body ? 'page' : (labelOf(active) as Focus) };
  },
};

const openSheetIsNamed: Invariant = {
  name: 'an open sheet is named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const id = content(body)!.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title?.textContent?.trim() ? undefined : 'the open sheet has no aria-labelledby that points to a title with text';
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'sheet',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openSheetIsNamed],
});

describe('Sheet rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken close: a SheetClose that does not compose the ui-sdk DialogClose', async ({ task }) => {
    const Broken = forkPart(SheetClose, withoutHostDirective(DialogClosePrimitive));
    const result = await explore(exploration(swap(imports, SheetClose, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Edit profile"\}[\s\S]*click Cancel$/);
  });

  it('catches a broken title: a SheetTitle that does not compose the ui-sdk DialogTitle', async ({ task }) => {
    const Broken = forkPart(SheetTitle, withoutHostDirective(DialogTitlePrimitive));
    const result = await explore(exploration(swap(imports, SheetTitle, Broken)));
    catches(task, result, /an open sheet is named by its title/);
  });
});
