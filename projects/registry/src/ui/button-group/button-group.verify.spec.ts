// K3 for button-group. Property: for every combination of orientation, host element and user class,
// each part has its data-slot, the attributes its children are styled from, its role or none, the
// classes of that combination, and the user class on top. The indicator is hidden from assistive
// technology, has no `data-slot`, and is hidden until the mouse or the focus reaches a ghost button.
// Harm when it breaks: a column of buttons that joins its corners as a row, a child the group's
// selectors no longer reach, a separator a screen reader announces the wrong way round, or a button
// beside an indicator that loses its outer corners.
// Not covered: where the indicator is on the page. verification/motion/button-group.test.ts measures it.
import { Separator as SeparatorPrimitive, type SeparatorOrientation } from '@ui-sdk/angular/separator';
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  ButtonGroup,
  ButtonGroupIndicator,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
  type ButtonGroupOrientation,
} from './button-group';

// `allOf` stops compiling when buttonGroupVariants gains or loses an orientation.
const groupAxes = {
  orientation: [undefined, ...allOf<ButtonGroupOrientation>()(['horizontal', 'vertical'])],
  userClass: [undefined, 'w-full'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;

const groupTemplate = ({ orientation, userClass }: GroupInputs) =>
  `<div t0ButtonGroup ${attrs({ orientation, class: userClass })}><span>One</span><span>Two</span></div>`;

const JOINS = {
  horizontal: ['[&>[data-slot]:not([popover]):not([hidden])]:rounded-e-none', '[&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-s-0'],
  vertical: ['flex-col', '[&>[data-slot]:not([popover]):not([hidden])]:rounded-b-none', '[&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-t-0'],
} as const;

const INDICATED = [
  'data-highlight:relative',
  'data-highlight:isolate',
  'data-highlight:[&>[data-highlight-target]]:bg-transparent!',
  'data-highlight:*:[--motion-press-scale:1]',
];

const groupParts = ({ orientation = 'horizontal', userClass }: GroupInputs): PartContract[] => [
  {
    part: 'ButtonGroup',
    selector: '[data-slot="button-group"]',
    slot: 'button-group',
    // shadcn's button-group.tsx writes `role="group"`, so a screen reader says where the group starts.
    role: 'group',
    attributes: { 'data-orientation': orientation, role: 'group' },
    classes: [...override(buttonGroupVariants({ orientation }), userClass).split(' '), 'group/button-group', ...JOINS[orientation], ...INDICATED, userClass ?? 'w-fit'],
    absent: [...JOINS[orientation === 'horizontal' ? 'vertical' : 'horizontal'], ...(userClass ? ['w-fit'] : [])],
  },
];

const checkGroup = (imports: readonly unknown[]) =>
  checkVariants({ component: 'button-group', axes: groupAxes, imports, template: groupTemplate, parts: groupParts });

const textAxes = {
  element: ['div', 'span', 'label'],
  userClass: [undefined, 'bg-background'],
} as const;
type TextInputs = Combination<typeof textAxes>;

const textTemplate = ({ element, userClass }: TextInputs) =>
  `<${element} t0ButtonGroupText ${attrs({ class: userClass })}>https://</${element}>`;

const textParts = ({ userClass }: TextInputs): PartContract[] => [
  {
    part: 'ButtonGroupText',
    selector: '[data-slot="button-group-text"]',
    slot: 'button-group-text',
    attributes: { role: null },
    classes: [
      'flex',
      'items-center',
      'gap-2',
      'rounded-lg',
      'border',
      userClass ?? 'bg-muted',
      'px-2.5',
      'text-sm',
      'font-medium',
      '[&_svg]:pointer-events-none',
      "[&_svg:not([class*='size-'])]:size-4",
    ],
    absent: userClass ? ['bg-muted'] : [],
  },
];

const checkText = (imports: readonly unknown[]) =>
  checkVariants({ component: 'button-group', axes: textAxes, imports, template: textTemplate, parts: textParts });

const separatorAxes = {
  orientation: [undefined, ...allOf<SeparatorOrientation>()(['horizontal', 'vertical'])],
  decorative: [undefined, false, true],
  userClass: [undefined, 'bg-primary'],
} as const;
type SeparatorInputs = Combination<typeof separatorAxes>;

const separatorTemplate = ({ orientation, decorative, userClass }: SeparatorInputs) =>
  `<div t0ButtonGroupSeparator ${attrs({ orientation, decorative, class: userClass })}></div>`;

// ui-sdk's default orientation is horizontal, where shadcn's ButtonGroupSeparator defaults to vertical.
const separatorParts = ({ orientation = 'horizontal', decorative, userClass }: SeparatorInputs): PartContract[] => [
  {
    part: 'ButtonGroupSeparator',
    // ui-sdk's Separator sets the slot, and its value wins over one written on the part.
    selector: '[data-slot="separator"]',
    role: decorative ? 'none' : 'separator',
    slot: 'separator',
    attributes: {
      role: decorative ? 'none' : 'separator',
      'data-orientation': orientation,
      'aria-orientation': decorative ? null : orientation,
      tabindex: null,
    },
    classes: [
      'relative',
      'shrink-0',
      'self-stretch',
      userClass ?? 'bg-input',
      'data-[orientation=horizontal]:mx-px',
      'data-[orientation=horizontal]:h-px',
      'data-[orientation=horizontal]:w-auto',
      'data-[orientation=vertical]:my-px',
      'data-[orientation=vertical]:h-auto',
      'data-[orientation=vertical]:w-px',
    ],
    absent: ['bg-border', 'data-[orientation=horizontal]:w-full', ...(userClass ? ['bg-input'] : [])],
  },
];

const checkSeparator = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'button-group',
    axes: separatorAxes,
    imports,
    template: separatorTemplate,
    parts: separatorParts,
  });

const indicatorAxes = {
  orientation: allOf<ButtonGroupOrientation>()(['horizontal', 'vertical']),
  userClass: [undefined, 'rounded-full bg-primary'],
} as const;
type IndicatorInputs = Combination<typeof indicatorAxes>;

const indicatorTemplate = ({ orientation, userClass }: IndicatorInputs) =>
  `<div t0ButtonGroup ${attrs({ orientation })}><span t0ButtonGroupIndicator ${attrs({ class: userClass })}></span><button data-variant="ghost">One</button></div>`;

const indicatorParts = ({ userClass }: IndicatorInputs): PartContract[] => [
  { part: 'ButtonGroup', selector: '[data-slot="button-group"]', attributes: { 'data-highlight': '' } },
  {
    part: 'ButtonGroupIndicator',
    selector: '[t0ButtonGroupIndicator]',
    attributes: { 'aria-hidden': 'true', 'data-slot': null, role: null, tabindex: null, 'data-visible': null, 'data-hidden': '' },
    classes: [
      ...['-z-10', 'motion-indicator', 'pointer-events-none', 'data-hidden:opacity-0', '[&~[data-variant=ghost]]:rounded-lg!'],
      ...(userClass?.split(' ') ?? ['bg-muted', 'dark:bg-muted/50', 'rounded-(--motion-indicator-radius)']),
    ],
    absent: userClass ? ['bg-muted', 'rounded-(--motion-indicator-radius)'] : [],
  },
];

const checkIndicator = (imports: readonly unknown[]) =>
  checkVariants({ component: 'button-group', axes: indicatorAxes, imports, template: indicatorTemplate, parts: indicatorParts });

describe('ButtonGroup rules', () => {
  it('K3: the group holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkGroup([ButtonGroup]));
  });

  it('K3: the text holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkText([ButtonGroupText]));
  });

  it('K3: the separator holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkSeparator([ButtonGroupSeparator]));
  });

  it('K3: the indicator holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkIndicator([ButtonGroup, ButtonGroupIndicator]));
  });

  it('catches a broken slot: a ButtonGroupIndicator the group counts as one of its controls', async ({ task }) => {
    const Broken = forkPart(ButtonGroupIndicator, withHost('data-slot', 'button-group-indicator'));
    catches(task, await checkIndicator([ButtonGroup, Broken]), /ButtonGroupIndicator \[.*data-slot is "button-group-indicator", expected null/);
  });

  it('catches a broken orientation attribute: a ButtonGroup that does not write `data-orientation`', async ({ task }) => {
    const Broken = forkPart(ButtonGroup, withHost('[attr.data-orientation]', undefined));
    catches(task, await checkGroup([Broken]), /orientation=vertical, .*data-orientation is null, expected "vertical"/);
  });

  it('catches a broken role: a ButtonGroup that a screen reader does not announce as a group', async ({ task }) => {
    const Broken = forkPart(ButtonGroup, withHost('role', undefined));
    catches(task, await checkGroup([Broken]), /ButtonGroup \[.*does not have the role group/);
  });

  it('catches a broken class binding: a ButtonGroup that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ButtonGroup, withHost('[class]', undefined));
    catches(task, await checkGroup([Broken]), /orientation=vertical, .*lacks the class flex-col/);
  });

  it('catches a broken slot: a ButtonGroupText the group selectors cannot reach', async ({ task }) => {
    const Broken = forkPart(ButtonGroupText, withHost('data-slot', undefined));
    catches(task, await checkText([Broken]), /ButtonGroupText/);
  });

  it('catches a broken orientation input: a ButtonGroupSeparator that does not forward `orientation` to the ui-sdk Separator', async ({ task }) => {
    const Broken = forkPart(ButtonGroupSeparator, withoutInput(SeparatorPrimitive, 'orientation'));
    catches(task, await checkSeparator([Broken]), /\[orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken class binding: a ButtonGroupSeparator that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ButtonGroupSeparator, withHost('[class]', undefined));
    catches(task, await checkSeparator([Broken]), /lacks the class bg-input/);
  });
});
