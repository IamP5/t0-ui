// K3 and K4 for alert-dialog.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a question assistive tech cannot name, a small
// dialog that draws as a default one, or a Cancel that draws as the confirming button.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user is trapped
// outside the question, loses focus when it closes, or closes it without answering by a press
// outside.
// K4 scope: one alert dialog with two answers and one action button, in jsdom. Not covered:
// nested alert dialogs, `dismissible="false"`, a controlled `open`, a pending `(action)`, scroll
// lock, the backdrop really covering the page (the trigger is clicked only while it is closed).
import {
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
} from '@ui-sdk/angular/alert-dialog';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
  type AlertDialogSize,
} from './alert-dialog';

const imports = [
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
];

// ---- K3 ----------------------------------------------------------------------------------

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;

const contentAxes = {
  size: [undefined, ...allOf<AlertDialogSize>()(['default', 'sm'])],
  userClass: [undefined, 'p-6'],
} as const;
const contentTemplate = ({ size, userClass }: Combination<typeof contentAxes>) => `
  <ng-container t0AlertDialog [defaultOpen]="true">
    <button t0AlertDialogTrigger>Delete project</button>
    <div t0AlertDialogBackdrop></div>
    <div t0AlertDialogContent ${attrs({ size, class: userClass })}>
      <div t0AlertDialogHeader>
        <div t0AlertDialogMedia></div>
        <h2 t0AlertDialogTitle>Delete Apollo?</h2>
        <p t0AlertDialogDescription>The project is deleted for everyone.</p>
      </div>
      <div t0AlertDialogFooter><button t0AlertDialogClose>Cancel</button></div>
    </div>
  </ng-container>`;
// ui-sdk counts the dialogs open above this one in `--dialog-stack`.
const STEPS_BACK =
  'data-nested-open:scale-[calc(1-(1-var(--motion-scale-from))*var(--dialog-stack)*var(--motion-intensity)*var(--motion-movement))]';
const contentParts = ({ size = 'default', userClass }: Combination<typeof contentAxes>): PartContract[] => [
  {
    part: 'AlertDialogContent',
    selector: '[data-slot="alert-dialog-content"]',
    role: 'alertdialog',
    name: 'Delete Apollo?',
    slot: 'alert-dialog-content',
    attributes: { 'aria-modal': 'true', 'data-size': size, hidden: null },
    classes: ['group/alert-dialog-content', 'bg-popover', 'data-[size=default]:sm:max-w-sm', 'data-[size=sm]:max-w-xs', STEPS_BACK, userClass ?? 'p-4'],
    absent: userClass ? ['p-4'] : [],
  },
  {
    part: 'AlertDialogBackdrop',
    selector: '[data-slot="alert-dialog-backdrop"]',
    slot: 'alert-dialog-backdrop',
    attributes: { hidden: null },
    classes: ['fixed', 'inset-0', 'isolate', 'bg-black/10', 'data-nested:opacity-0'],
  },
  {
    part: 'AlertDialogHeader',
    selector: '[data-slot="alert-dialog-header"]',
    slot: 'alert-dialog-header',
    classes: ['grid', 'place-items-center', 'text-center', 'sm:group-data-[size=default]/alert-dialog-content:text-start'],
  },
  {
    part: 'AlertDialogMedia',
    selector: '[data-slot="alert-dialog-header"] > [data-slot="alert-dialog-media"]',
    slot: 'alert-dialog-media',
    classes: ['inline-flex', 'size-10', 'rounded-md', 'bg-muted', 'sm:group-data-[size=default]/alert-dialog-content:row-span-2'],
  },
  {
    part: 'AlertDialogTitle',
    selector: '[data-slot="alert-dialog-title"]',
    role: 'heading',
    name: 'Delete Apollo?',
    slot: 'alert-dialog-title',
    classes: ['font-heading', 'text-base', 'font-medium'],
  },
  {
    part: 'AlertDialogDescription',
    selector: '[data-slot="alert-dialog-description"]',
    slot: 'alert-dialog-description',
    classes: ['text-sm', 'text-balance', 'text-muted-foreground'],
  },
  {
    part: 'AlertDialogFooter',
    selector: '[data-slot="alert-dialog-footer"]',
    slot: 'alert-dialog-footer',
    classes: ['flex', 'flex-col-reverse', 'border-t', 'bg-muted/50', 'group-data-[size=sm]/alert-dialog-content:grid-cols-2', 'sm:justify-end'],
  },
];

// The plain-markup parts merge a user class over their own.
const plainAxes = { userClass: [undefined, 'gap-9'] } as const;
const plainTemplate = ({ userClass }: Combination<typeof plainAxes>) => `
  <ng-container t0AlertDialog [defaultOpen]="true">
    <div t0AlertDialogBackdrop ${attrs({ class: userClass })}></div>
    <div t0AlertDialogContent>
      <div t0AlertDialogHeader ${attrs({ class: userClass })}>
        <div t0AlertDialogMedia ${attrs({ class: userClass })}></div>
        <h2 t0AlertDialogTitle ${attrs({ class: userClass })}>Delete Apollo?</h2>
        <p t0AlertDialogDescription ${attrs({ class: userClass })}>The project is deleted for everyone.</p>
      </div>
      <div t0AlertDialogFooter ${attrs({ class: userClass })}><button t0AlertDialogClose>Cancel</button></div>
    </div>
  </ng-container>`;
const plainParts = ({ userClass }: Combination<typeof plainAxes>): PartContract[] => {
  const own = (gap: string) => (userClass ? { classes: [userClass], absent: [gap] } : { classes: [gap] });
  const added = { classes: userClass ? [userClass] : [] };
  return [
    { part: 'AlertDialogBackdrop', selector: '[data-slot="alert-dialog-backdrop"]', ...added },
    { part: 'AlertDialogHeader', selector: '[data-slot="alert-dialog-header"]', ...own('gap-1.5') },
    { part: 'AlertDialogMedia', selector: '[data-slot="alert-dialog-media"]', ...added },
    { part: 'AlertDialogTitle', selector: '[data-slot="alert-dialog-title"]', ...added },
    { part: 'AlertDialogDescription', selector: '[data-slot="alert-dialog-description"]', ...added },
    { part: 'AlertDialogFooter', selector: '[data-slot="alert-dialog-footer"]', ...own('gap-2') },
  ];
};

// The trigger takes the Button look only when it names a variant. A Close is an outline Button
// and an Action a default Button unless they name another.
const styledAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof styledAxes>;
const styled = ({ variant: named, size, userClass }: Styled, fallback?: ButtonVariant) => {
  const variant = named ?? fallback;
  return {
    attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
    classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
    absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
  };
};
const buttonAttrs = (inputs: Styled) => attrs({ variant: inputs.variant, size: inputs.size, class: inputs.userClass });
const triggerTemplate = (inputs: Styled) => `
  <ng-container t0AlertDialog>
    <button t0AlertDialogTrigger ${buttonAttrs(inputs)}>Delete project</button>
    <div t0AlertDialogContent><h2 t0AlertDialogTitle>Delete Apollo?</h2></div>
  </ng-container>`;
const answersTemplate = (inputs: Styled) => `
  <ng-container t0AlertDialog [defaultOpen]="true">
    <div t0AlertDialogContent>
      <h2 t0AlertDialogTitle>Delete Apollo?</h2>
      <button t0AlertDialogClose ${buttonAttrs(inputs)}>Cancel</button>
      <button t0AlertDialogAction ${buttonAttrs(inputs)}>Learn more</button>
    </div>
  </ng-container>`;
const triggerParts = (inputs: Styled): PartContract[] => [
  {
    part: 'AlertDialogTrigger',
    selector: '[data-slot="alert-dialog-trigger"]',
    role: 'button',
    name: 'Delete project',
    slot: 'alert-dialog-trigger',
    ...styled(inputs),
    attributes: { ...styled(inputs).attributes, 'aria-haspopup': 'dialog', type: 'button' },
  },
];
const answersParts = (inputs: Styled): PartContract[] => [
  {
    part: 'AlertDialogClose',
    selector: '[data-slot="alert-dialog-close"]',
    role: 'button',
    name: 'Cancel',
    slot: 'alert-dialog-close',
    ...styled(inputs, 'outline'),
  },
  // ui-sdk's Button writes the slot, so it is `button` where shadcn has `alert-dialog-action`.
  {
    part: 'AlertDialogAction',
    selector: '[t0AlertDialogAction]',
    role: 'button',
    name: 'Learn more',
    slot: 'button',
    ...styled(inputs, 'default'),
    attributes: { ...styled(inputs, 'default').attributes, type: 'button' },
  },
];

describe('AlertDialog rules: K3', () => {
  it('K3: the content parts hold their contract for every size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'alert-dialog', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: the plain parts merge a user class over their own', async ({ task }) => {
    holds(task, await checkVariants({ component: 'alert-dialog', axes: plainAxes, imports, template: plainTemplate, parts: plainParts }));
  });

  it('K3: AlertDialogTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'alert-dialog', axes: styledAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: AlertDialogClose and AlertDialogAction hold their contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'alert-dialog', axes: styledAxes, imports, template: answersTemplate, parts: answersParts }));
  });

  it('catches a broken size: an AlertDialogContent that does not write `data-size`', async ({ task }) => {
    const Broken = forkPart(AlertDialogContent, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({
      component: 'alert-dialog',
      axes: contentAxes,
      imports: swap(imports, AlertDialogContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /AlertDialogContent \[size=sm, .*data-size/);
  });

  it('catches a broken default: an AlertDialogClose that is not an outline Button by default', async ({ task }) => {
    const Broken = forkPart(AlertDialogClose, (config) => ({ ...config, providers: [] }));
    const result = await checkVariants({
      component: 'alert-dialog',
      axes: styledAxes,
      imports: swap(imports, AlertDialogClose, Broken),
      template: answersTemplate,
      parts: answersParts,
    });
    catches(task, result, /AlertDialogClose \[variant=unset, .*data-variant is null, expected "outline"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0AlertDialog>
    <button t0AlertDialogTrigger>Delete project</button>
    <div t0AlertDialogBackdrop></div>
    <div t0AlertDialogContent>
      <div t0AlertDialogHeader>
        <h2 t0AlertDialogTitle>Delete Apollo?</h2>
        <p t0AlertDialogDescription>The project is deleted for everyone.</p>
      </div>
      <div t0AlertDialogFooter>
        <button t0AlertDialogClose>Cancel</button>
        <button t0AlertDialogAction>Learn more</button>
        <button t0AlertDialogClose value="confirm">Erase forever</button>
      </div>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button')].find((element) => labelOf(element) === name);
const content = (body: HTMLElement) => body.querySelector('[data-slot="alert-dialog-content"]');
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
  click('the trigger', (body) => (isOpen(body) ? null : control('Delete project')(body))),
  click('Cancel', control('Cancel')),
  click('Learn more', control('Learn more')),
  click('Erase forever', control('Erase forever')),
  click('the backdrop', (body) => body.querySelector('[data-slot="alert-dialog-backdrop"]')),
  clickOutside(),
];

// The reference model, from the WAI-ARIA alert dialog pattern and ui-sdk's alert dialog page: it
// opens from its trigger with focus on Cancel, keeps Tab inside, and never closes on a press
// outside. Escape and each answer close it and put focus back on the trigger. The action button
// is no answer, so it leaves the dialog open. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Delete project' | 'After' | 'Cancel' | 'Learn more' | 'Erase forever';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Delete project', 'After'];
const INSIDE: readonly Focus[] = ['Cancel', 'Learn more', 'Erase forever'];
const CLOSED: State = { open: false, focus: 'Delete project' };
const OPENED: State = { open: true, focus: 'Cancel' };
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
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Delete project' ? OPENED : state;
      if (step === 'press Tab') return { open: false, focus: tabOnPage(state.focus, 1) };
      if (step === 'press Shift+Tab') return { open: false, focus: tabOnPage(state.focus, -1) };
      // A click on the bare page takes focus off the control that had it.
      if (step === 'click outside') return { open: false, focus: 'page' };
      return state;
    }
    if (step === 'press Tab') return { open: true, focus: tabInside(state.focus, 1) };
    if (step === 'press Shift+Tab') return { open: true, focus: tabInside(state.focus, -1) };
    // Enter and Space press the focused button, and only an answer closes.
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'Learn more' ? state : CLOSED;
    if (step === 'click Learn more') return { open: true, focus: 'Learn more' };
    if (step === 'click the backdrop' || step === 'click outside') return state;
    return CLOSED;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return { open: isOpen(body), focus: !active || active === body ? 'page' : (labelOf(active) as Focus) };
  },
};

const openAlertDialogIsNamed: Invariant = {
  name: 'an open alert dialog is an alertdialog named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const dialog = content(body)!;
    if (dialog.getAttribute('role') !== 'alertdialog') return `the open content has role ${dialog.getAttribute('role')}`;
    const id = dialog.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title?.textContent?.trim() ? undefined : 'the open alert dialog has no aria-labelledby that points to a title with text';
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'alert-dialog',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openAlertDialogIsNamed],
});

describe('AlertDialog rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken answer: an AlertDialogClose that does not compose the ui-sdk AlertDialogClose', async ({ task }) => {
    const Broken = forkPart(AlertDialogClose, withoutHostDirective(AlertDialogClosePrimitive));
    const result = await explore(exploration(swap(imports, AlertDialogClose, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Delete project"\}/);
  });

  it('catches a broken title: an AlertDialogTitle that does not compose the ui-sdk AlertDialogTitle', async ({ task }) => {
    const Broken = forkPart(AlertDialogTitle, withoutHostDirective(AlertDialogTitlePrimitive));
    const result = await explore(exploration(swap(imports, AlertDialogTitle, Broken)));
    catches(task, result, /an open alert dialog is an alertdialog named by its title/);
  });
});
