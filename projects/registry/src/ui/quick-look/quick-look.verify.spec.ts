// K3 and K4 for quick-look.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a panel assistive tech cannot name, a card whose
// button does not cover it, or a title that has no partner to move to.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user loses focus when
// the panel closes, or a card that never comes back to its place.
// K4 scope: one card with a second button and a panel with two closing buttons, in jsdom. Not
// covered: the motion, the pull of a finger and a controlled `open`, which quick-look.spec.ts and
// verification/motion/quick-look.test.ts test.
import {
  DialogClose as DialogClosePrimitive,
  DialogTitle as DialogTitlePrimitive,
} from '@ui-sdk/angular/dialog';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { Card, type CardSize } from '@/components/ui/card/card';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withoutHostDirective, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookClose,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from './quick-look';

const imports = [Card, QuickLook, QuickLookBackdrop, QuickLookCard, QuickLookClose, QuickLookContent, QuickLookDescription, QuickLookShared, QuickLookTitle, QuickLookTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const contentAxes = {
  size: [undefined, ...allOf<CardSize>()(['default', 'sm'])],
  showCloseButton: [undefined, true, false],
  closeLabel: [undefined, 'Back to the list'],
  userClass: [undefined, 'rounded-none'],
} as const;
const contentTemplate = ({ size, showCloseButton, closeLabel, userClass }: Combination<typeof contentAxes>) => `
  <ng-container t0QuickLook [defaultOpen]="true">
    <div t0Card t0QuickLookCard data-testid="card"><button t0QuickLookTrigger>Kyoto</button></div>
    <div t0QuickLookBackdrop></div>
    <div t0QuickLookContent ${attrs({ size, showCloseButton, closeLabel, class: userClass })}>
      <div t0QuickLookShared="media"></div>
      <h2 t0QuickLookTitle>Kyoto</h2>
      <p t0QuickLookDescription>Five days.</p>
    </div>
  </ng-container>`;
const PANEL = '[data-slot="dialog-content"]';
const contentParts = ({ size, showCloseButton = true, closeLabel, userClass }: Combination<typeof contentAxes>): PartContract[] => [
  { part: 'QuickLookCard', selector: '[data-testid="card"]', attributes: { 'data-away': '' }, classes: ['relative', 'data-away:opacity-0'] },
  {
    part: 'QuickLookContent',
    selector: PANEL,
    role: 'dialog',
    name: 'Kyoto',
    slot: 'dialog-content',
    attributes: { 'aria-modal': 'true', hidden: null },
    classes: ['bg-card', 'fixed', userClass ?? 'rounded-xl'],
    absent: userClass ? ['rounded-xl'] : [],
  },
  {
    part: 'QuickLookContent scroller',
    selector: `${PANEL} > [data-slot="quick-look-scroller"]`,
    slot: 'quick-look-scroller',
    attributes: { 'data-size': size ?? 'default', tabindex: null },
    classes: ['overflow-y-auto', 'overscroll-contain', 'bg-transparent', 'group/card'],
  },
  {
    part: 'QuickLookContent close button',
    selector: `${PANEL} > [data-slot="dialog-close"]:first-child`,
    count: showCloseButton ? 1 : 0,
    role: 'button',
    name: closeLabel ?? 'Close',
    slot: 'dialog-close',
    classes: cn(buttonVariants({ variant: 'secondary', size: 'icon-sm' }), 'absolute top-2 end-2').split(' '),
  },
  { part: 'QuickLookBackdrop', selector: '[data-slot="dialog-backdrop"]', slot: 'dialog-backdrop', attributes: { hidden: null }, classes: ['fixed', 'inset-0', 'data-nested:opacity-0'] },
  { part: 'QuickLookShared', selector: `${PANEL} [data-quick-look="media"]`, attributes: { 'data-quick-look': 'media' } },
  {
    part: 'QuickLookTitle',
    selector: '[data-slot="dialog-title"]',
    role: 'heading',
    name: 'Kyoto',
    slot: 'dialog-title',
    attributes: { 'data-quick-look': 'title' },
    classes: ['font-heading', 'font-medium'],
  },
  {
    part: 'QuickLookDescription',
    selector: '[data-slot="dialog-description"]',
    slot: 'dialog-description',
    attributes: { 'data-quick-look': 'description' },
    classes: ['text-sm', 'text-muted-foreground'],
  },
];

const triggerAxes = { disabled: [undefined, true, false], userClass: [undefined, 'text-center'] } as const;
const triggerTemplate = ({ disabled, userClass }: Combination<typeof triggerAxes>) => `
  <ng-container t0QuickLook>
    <div t0Card t0QuickLookCard data-testid="card"><button t0QuickLookTrigger ${attrs({ disabled, class: userClass })}>Kyoto</button></div>
    <div t0QuickLookContent><h2 t0QuickLookTitle>Kyoto</h2></div>
  </ng-container>`;
const triggerParts = ({ disabled, userClass }: Combination<typeof triggerAxes>): PartContract[] => [
  { part: 'QuickLookCard', selector: '[data-testid="card"]', attributes: { 'data-away': null } },
  {
    part: 'QuickLookTrigger',
    selector: '[data-slot="dialog-trigger"]',
    role: 'button',
    name: 'Kyoto',
    slot: 'dialog-trigger',
    attributes: { 'aria-haspopup': 'dialog', type: 'button', 'data-quick-look': 'title', disabled: disabled ? '' : null },
    classes: ['after:absolute', 'after:inset-0', userClass ?? 'text-start'],
    absent: userClass ? ['text-start'] : [],
  },
];

const closeAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  userClass: [undefined, 'px-9'],
} as const;
const closeTemplate = ({ variant, size, userClass }: Combination<typeof closeAxes>) => `
  <ng-container t0QuickLook [defaultOpen]="true">
    <div t0QuickLookContent [showCloseButton]="false">
      <h2 t0QuickLookTitle>Kyoto</h2>
      <button t0QuickLookClose ${attrs({ variant, size, class: userClass })}>Done</button>
    </div>
  </ng-container>`;
const closeParts = ({ variant, size, userClass }: Combination<typeof closeAxes>): PartContract[] => [
  {
    part: 'QuickLookClose',
    selector: '[data-slot="dialog-close"]',
    role: 'button',
    name: 'Done',
    slot: 'dialog-close',
    attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
    classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
  },
];

const contentRule = (parts: readonly unknown[]) =>
  checkVariants({ component: 'quick-look', axes: contentAxes, imports: parts, template: contentTemplate, parts: contentParts });

describe('QuickLook rules: K3', () => {
  it('K3: the parts of an open quick look hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await contentRule(imports));
  });

  it('K3: QuickLookTrigger holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'quick-look', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: QuickLookClose holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'quick-look', axes: closeAxes, imports, template: closeTemplate, parts: closeParts }));
  });

  it('catches a broken close button input: a QuickLookContent that ignores `showCloseButton`', async ({ task }) => {
    const Broken = forkPart(
      QuickLookContent,
      withTemplate((template) => template.replace('@if (showCloseButton())', '@if (true)')),
    );
    catches(task, await contentRule(swap(imports, QuickLookContent, Broken)), /QuickLookContent close button \[.*showCloseButton=false, .*1 elements match .*, expected 0/);
  });

  it('catches a broken size: a QuickLookContent that draws every panel at the default size', async ({ task }) => {
    const Broken = forkPart(
      QuickLookContent,
      withTemplate((template) => template.replace('[attr.data-size]="size()"', 'data-size="default"')),
    );
    catches(task, await contentRule(swap(imports, QuickLookContent, Broken)), /QuickLookContent scroller \[size=sm, .*data-size/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0QuickLook>
    <div t0Card t0QuickLookCard data-testid="card">
      <h3><button t0QuickLookTrigger>Kyoto</button></h3>
      <button>Like it</button>
    </div>
    <div t0QuickLookBackdrop></div>
    <div t0QuickLookContent>
      <h2 t0QuickLookTitle>Kyoto</h2>
      <button t0QuickLookClose>Done</button>
    </div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const control = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => labelOf(element) === name);
const isOpen = (body: HTMLElement) => {
  const panel = body.querySelector(PANEL);
  return !!panel && !isHidden(panel);
};

const steps = [
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  // In a browser the backdrop covers the page while the panel is open. jsdom has no layout.
  click('the trigger', (body) => (isOpen(body) ? null : control('Kyoto')(body))),
  click('Like it', (body) => (isOpen(body) ? null : control('Like it')(body))),
  click('Done', control('Done')),
  click('Close', control('Close')),
  click('the backdrop', (body) => body.querySelector('[data-slot="dialog-backdrop"]')),
];

// The reference model is that of a modal dialog. The close button is first in it. `page` is focus
// outside every control.
type Focus = 'page' | 'Before' | 'Kyoto' | 'Like it' | 'After' | 'Close' | 'Done';
interface State {
  readonly open: boolean;
  /** Whether the place of the card is empty. */
  readonly away: boolean;
  readonly focus: Focus;
}
const OUTSIDE: readonly Focus[] = ['Before', 'Kyoto', 'Like it', 'After'];
const INSIDE: readonly Focus[] = ['Close', 'Done'];
const closed = (focus: Focus): State => ({ open: false, away: false, focus });
const opened = (focus: Focus): State => ({ open: true, away: true, focus });
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? OUTSIDE[0]! : OUTSIDE.at(-1)!;
  return OUTSIDE[OUTSIDE.indexOf(focus) + by] ?? 'page';
};

const model: Model<State> = {
  initial: closed('Kyoto'),
  next(state, step) {
    if (!state.open) {
      if (step === 'click the trigger') return opened('Close');
      if (step === 'click Like it') return closed('Like it');
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Kyoto' ? opened('Close') : state;
      if (step === 'press Tab') return closed(tabOnPage(state.focus, 1));
      if (step === 'press Shift+Tab') return closed(tabOnPage(state.focus, -1));
      return state;
    }
    // Two buttons, so a Tab either way goes to the other one.
    if (step === 'press Tab' || step === 'press Shift+Tab') return opened(INSIDE[1 - INSIDE.indexOf(state.focus)]!);
    return closed('Kyoto');
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      open: isOpen(body),
      away: body.querySelector('[data-testid="card"]')!.hasAttribute('data-away'),
      focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
    };
  },
};

const isNamed: Invariant = {
  name: 'an open panel is named by its title',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const id = body.querySelector(PANEL)!.getAttribute('aria-labelledby');
    const title = id ? body.ownerDocument.getElementById(id) : null;
    return title?.matches('h2') ? undefined : 'the open panel has no aria-labelledby that points to its title';
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'quick-look',
  mount: () => mount(fixture, parts),
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, isNamed],
});

describe('QuickLook rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken close: a QuickLookClose that does not compose the ui-sdk DialogClose', async ({ task }) => {
    const Broken = forkPart(QuickLookClose, withoutHostDirective(DialogClosePrimitive));
    catches(task, await explore(exploration(swap(imports, QuickLookClose, Broken))), /reference model[\s\S]*click Done$/);
  });

  it('catches a broken title: a QuickLookTitle that does not compose the ui-sdk DialogTitle', async ({ task }) => {
    const Broken = forkPart(QuickLookTitle, withoutHostDirective(DialogTitlePrimitive));
    catches(task, await explore(exploration(swap(imports, QuickLookTitle, Broken))), /an open panel is named by its title/);
  });
});
