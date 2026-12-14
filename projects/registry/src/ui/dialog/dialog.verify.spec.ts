// K3 and K4 for dialog.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a dialog assistive tech cannot name, or a trigger
// that draws as the wrong variant.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user is trapped
// outside the dialog, loses focus when it closes, or cannot close it.
// K4 scope: one dialog with a read-only field and four closing buttons, in jsdom. Not covered:
// nested dialogs, `modal="trap-focus"` and `false`, a controlled `open`, typing, scroll lock, the
// backdrop really covering the page (the trigger is clicked only while the dialog is closed).
import {
  DialogClose as DialogClosePrimitive,
  DialogTitle as DialogTitlePrimitive,
} from '@ui-sdk/angular/dialog';
import { Button, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withoutHostDirective, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';

const imports = [
  Button,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

const contentAxes = {
  showCloseButton: [undefined, true, false],
  closeLabel: [undefined, 'Close dialog'],
  userClass: [undefined, 'p-6'],
} as const;
const contentTemplate = ({ showCloseButton, closeLabel, userClass }: Combination<typeof contentAxes>) => `
  <ng-container t0Dialog [defaultOpen]="true">
    <button t0DialogTrigger>Edit profile</button>
    <div t0DialogBackdrop></div>
    <div t0DialogContent ${attrs({ showCloseButton, closeLabel, class: userClass })}>
      <div t0DialogHeader>
        <h2 t0DialogTitle>Profile</h2>
        <p t0DialogDescription>Change your details.</p>
      </div>
    </div>
  </ng-container>`;
// ui-sdk counts the dialogs open above this one in `--dialog-stack`.
const STEPS_BACK =
  'data-nested-open:scale-[calc(1-(1-var(--motion-scale-from))*var(--dialog-stack)*var(--motion-intensity)*var(--motion-movement))]';
const CONTENT_CLOSE = '[data-slot="dialog-content"] > [data-slot="dialog-close"]';
const contentParts = ({ showCloseButton = true, closeLabel, userClass }: Combination<typeof contentAxes>): PartContract[] => [
  {
    part: 'DialogContent',
    selector: '[data-slot="dialog-content"]',
    role: 'dialog',
    name: 'Profile',
    slot: 'dialog-content',
    attributes: { 'aria-modal': 'true', hidden: null },
    classes: ['bg-popover', STEPS_BACK, userClass ?? 'p-4'],
    absent: userClass ? ['p-4'] : [],
  },
  {
    part: 'DialogContent close button',
    selector: CONTENT_CLOSE,
    count: showCloseButton ? 1 : 0,
    role: 'button',
    name: closeLabel ?? 'Close',
    slot: 'dialog-close',
    classes: cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'absolute top-2 end-2').split(' '),
  },
  { part: 'DialogContent close icon', selector: `${CONTENT_CLOSE} > svg`, count: showCloseButton ? 1 : 0, attributes: { 'aria-hidden': 'true' } },
  { part: 'DialogBackdrop', selector: '[data-slot="dialog-backdrop"]', slot: 'dialog-backdrop', attributes: { hidden: null }, classes: ['fixed', 'inset-0', 'bg-black/10', 'data-nested:opacity-0'] },
  { part: 'DialogHeader', selector: '[data-slot="dialog-header"]', slot: 'dialog-header', classes: ['flex', 'flex-col', 'gap-2'] },
  {
    part: 'DialogTitle',
    selector: '[data-slot="dialog-title"]',
    role: 'heading',
    name: 'Profile',
    slot: 'dialog-title',
    classes: ['font-heading', 'text-base', 'leading-none', 'font-medium'],
  },
  { part: 'DialogDescription', selector: '[data-slot="dialog-description"]', slot: 'dialog-description', classes: ['text-sm', 'text-muted-foreground'] },
];

// DialogFooter draws its own Close button only when asked, after what the app puts in it.
const footerAxes = { showCloseButton: [undefined, true, false], userClass: [undefined, 'p-6'] } as const;
const FOOTER_CLOSE = '[data-slot="dialog-footer"] > [data-slot="dialog-close"]:last-child';
const footerTemplate = ({ showCloseButton, userClass }: Combination<typeof footerAxes>) => `
  <ng-container t0Dialog [defaultOpen]="true">
    <button t0DialogTrigger>Edit profile</button>
    <div t0DialogContent [showCloseButton]="false">
      <h2 t0DialogTitle>Profile</h2>
      <div t0DialogFooter ${attrs({ showCloseButton, class: userClass })}><button t0Button>Save changes</button></div>
    </div>
  </ng-container>`;
const footerParts = ({ showCloseButton = false, userClass }: Combination<typeof footerAxes>): PartContract[] => [
  {
    part: 'DialogFooter',
    selector: '[data-slot="dialog-footer"]',
    slot: 'dialog-footer',
    classes: ['flex', 'flex-col-reverse', 'gap-2', 'border-t', 'bg-muted/50', 'sm:flex-row', 'sm:justify-end', userClass ?? 'p-4'],
    absent: userClass ? ['p-4'] : [],
  },
  {
    part: 'DialogFooter close button',
    selector: FOOTER_CLOSE,
    count: showCloseButton ? 1 : 0,
    role: 'button',
    name: 'Close',
    slot: 'dialog-close',
    classes: buttonVariants({ variant: 'outline' }).split(' '),
  },
];

// DialogTrigger and DialogClose take the Button look only when they name a variant.
const styledAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof styledAxes>;
const styled = ({ variant, size, userClass }: Styled) => ({
  attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
  classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
  absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
});
const triggerTemplate = (inputs: Styled) => `
  <ng-container t0Dialog>
    <button t0DialogTrigger ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Edit profile</button>
    <div t0DialogContent><h2 t0DialogTitle>Profile</h2></div>
  </ng-container>`;
const closeTemplate = (inputs: Styled) => `
  <ng-container t0Dialog [defaultOpen]="true">
    <button t0DialogTrigger>Edit profile</button>
    <div t0DialogContent [showCloseButton]="false">
      <h2 t0DialogTitle>Profile</h2>
      <button t0DialogClose ${attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass })}>Cancel</button>
    </div>
  </ng-container>`;
const triggerParts = (inputs: Styled): PartContract[] => [
  {
    part: 'DialogTrigger',
    selector: '[data-slot="dialog-trigger"]',
    role: 'button',
    name: 'Edit profile',
    slot: 'dialog-trigger',
    ...styled(inputs),
    attributes: { ...styled(inputs).attributes, 'aria-haspopup': 'dialog', type: 'button' },
  },
];
const closeParts = (inputs: Styled): PartContract[] => [
  { part: 'DialogClose', selector: '[data-slot="dialog-close"]', role: 'button', name: 'Cancel', slot: 'dialog-close', ...styled(inputs) },
];

describe('Dialog rules: K3', () => {
  it('K3: the content parts hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dialog', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: DialogTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dialog', axes: styledAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: DialogClose holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dialog', axes: styledAxes, imports, template: closeTemplate, parts: closeParts }));
  });

  it('catches a broken close button input: a DialogContent that ignores `showCloseButton`', async ({ task }) => {
    const Broken = forkPart(
      DialogContent,
      withTemplate((template) => template.replace('@if (showCloseButton())', '@if (true)')),
    );
    const result = await checkVariants({
      component: 'dialog',
      axes: contentAxes,
      imports: swap(imports, DialogContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /DialogContent close button \[showCloseButton=false, .*1 elements match .*, expected 0/);
  });

  it('catches a broken close label: a DialogContent that ignores `closeLabel`', async ({ task }) => {
    const Broken = forkPart(
      DialogContent,
      withTemplate((template) => template.replace('{{ closeLabel() }}', 'Close')),
    );
    const result = await checkVariants({
      component: 'dialog',
      axes: contentAxes,
      imports: swap(imports, DialogContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /DialogContent close button \[.*closeLabel=Close dialog, .*accessible name is not Close dialog/);
  });

  it('K3: DialogFooter holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'dialog', axes: footerAxes, imports, template: footerTemplate, parts: footerParts }));
  });

  it('catches a broken footer input: a DialogFooter that never draws its Close button', async ({ task }) => {
    const Broken = forkPart(
      DialogFooter,
      withTemplate((template) => template.replace('@if (showCloseButton())', '@if (false)')),
    );
    const result = await checkVariants({
      component: 'dialog',
      axes: footerAxes,
      imports: swap(imports, DialogFooter, Broken),
      template: footerTemplate,
      parts: footerParts,
    });
    catches(task, result, /DialogFooter close button \[showCloseButton=true, .*0 elements match .*, expected 1/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Dialog>
    <button t0DialogTrigger>Edit profile</button>
    <div t0DialogBackdrop></div>
    <div t0DialogContent>
      <div t0DialogHeader>
        <h2 t0DialogTitle>Profile</h2>
        <p t0DialogDescription>Change your details.</p>
      </div>
      <input aria-label="Name" readonly />
      <div t0DialogFooter showCloseButton>
        <button t0DialogClose>Cancel</button>
        <button t0DialogClose value="save">Save changes</button>
      </div>
    </div>
  </ng-container>
  <button>After</button>`;

// Two buttons are named Close: the one the content draws and the one the footer draws.
const labelOf = (element: Element) => {
  const label = element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
  return label === 'Close' && element.matches('[data-slot="dialog-footer"] > *') ? 'Footer close' : label;
};
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button, input')].find((element) => labelOf(element) === name);
const content = (body: HTMLElement) => body.querySelector('[data-slot="dialog-content"]');
const isOpen = (body: HTMLElement) => {
  const dialog = content(body);
  return !!dialog && !isHidden(dialog);
};

const steps = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  // In a browser the backdrop covers the trigger while the dialog is open. jsdom has no layout.
  click('the trigger', (body) => (isOpen(body) ? null : control('Edit profile')(body))),
  click('Cancel', control('Cancel')),
  click('Save changes', control('Save changes')),
  click('Footer close', control('Footer close')),
  click('Close', control('Close')),
  click('the backdrop', (body) => body.querySelector('[data-slot="dialog-backdrop"]')),
];

// The reference model, from the WAI-ARIA dialog pattern and ui-sdk's dialog docs: a modal dialog
// opens from its trigger with focus on its first control, keeps Tab inside, and every way of
// closing it puts focus back on the trigger. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Edit profile' | 'After' | 'Name' | 'Cancel' | 'Save changes' | 'Footer close' | 'Close';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Edit profile', 'After'];
const INSIDE: readonly Focus[] = ['Name', 'Cancel', 'Save changes', 'Footer close', 'Close'];
const CLOSED: State = { open: false, focus: 'Edit profile' };
const OPENED: State = { open: true, focus: 'Name' };
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? OUTSIDE[0]! : OUTSIDE.at(-1)!;
  return OUTSIDE[OUTSIDE.indexOf(focus) + by] ?? 'page';
};
/** Tab in the dialog wraps around. */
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

const openDialogIsNamed: Invariant = {
  name: 'an open dialog is named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const id = content(body)!.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title?.textContent?.trim() ? undefined : 'the open dialog has no aria-labelledby that points to a title with text';
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'dialog',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openDialogIsNamed],
});

describe('Dialog rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken close: a DialogClose that does not compose the ui-sdk DialogClose', async ({ task }) => {
    const Broken = forkPart(DialogClose, withoutHostDirective(DialogClosePrimitive));
    const result = await explore(exploration(swap(imports, DialogClose, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Edit profile"\}[\s\S]*click Cancel$/);
  });

  it('catches a broken title: a DialogTitle that does not compose the ui-sdk DialogTitle', async ({ task }) => {
    const Broken = forkPart(DialogTitle, withoutHostDirective(DialogTitlePrimitive));
    const result = await explore(exploration(swap(imports, DialogTitle, Broken)));
    catches(task, result, /an open dialog is named by its title/);
  });
});
