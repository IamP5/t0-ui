// K3 and K4 for toggle-group.
//
// K3 property: for every combination of the group's variant, size, spacing, orientation, value
// and disabled inputs, and of a toggle's own variant, size and disabled inputs, the ToggleGroup
// renders as a named group and each ToggleGroupItem as a named button, with the data attributes
// shadcn's toggle-group.tsx sets, the pressed and disabled state the inputs describe, one tab
// stop, the classes of that variant and size, and the user class on top. With a ToggleGroupIndicator,
// for every combination of value, `multiple`, a disabled toggle and a user class on the indicator, the
// indicator is hidden from assistive tech and shown exactly while a group without `multiple` has a
// pressed toggle, which is then the one marked `data-highlight-target`.
// Harm: a group whose toggles draw as another variant or size than the group asks for, a joined
// bar that keeps its gaps and inner borders, a pressed toggle that reads unpressed, a group
// that assistive tech and agents cannot name, or a pressed toggle that drops its background with no
// indicator behind it.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference models `several`, `one` and `choice`, and the invariants hold in each. Harm: a group that
// takes more than one tab stop or loses focus, an arrow key that presses or does not move, a disabled
// toggle that changes, a single-choice group that keeps two toggles pressed, or an indicator that
// stays behind a toggle that is no longer pressed.
// K4 scope: three fixtures in jsdom, each one uncontrolled group between two plain buttons. One is
// horizontal, `multiple`, looping, with a disabled toggle. The second is vertical, single, not
// deselectable, with `loop` off. The third is single and deselectable with an indicator. Not covered:
// a controlled `value`, a canceled change, a controller, a disabled group, a group inside a toolbar
// or a form, touch and right to left. Where the indicator is on the page, and that the toggles of a
// joined group keep their corners and borders beside it, is measured in a browser by
// verification/motion/toggle-group.test.ts.
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import { toggleVariants, type ToggleSize, type ToggleVariant } from '@/components/ui/toggle/toggle';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { HighlightItem } from '@/lib/highlight';
import { ToggleGroup, ToggleGroupIndicator, ToggleGroupItem } from './toggle-group';
import { scaled } from '../../../testing/timeouts';

// A K3 test renders up to 216 groups, and a K4 test mounts its fixture once per state and step.
// Beside other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = scaled(120_000);

const imports = [ToggleGroup, ToggleGroupIndicator, ToggleGroupItem];

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's toggle-group.tsx with the `.cn-toggle-group` and `.cn-toggle-group-item`
// rules of style-nova.css, orientation written as toggle-group.meta.json records.
const GROUP =
  'group/toggle-group flex w-fit flex-row items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch ' +
  'rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] ' +
  'data-highlight:relative data-highlight:isolate';
const GROUP_GAP = 'gap-[--spacing(var(--gap))]';
const ITEM =
  'shrink-0 focus:z-10 focus-visible:z-10 ' +
  'group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 ' +
  'group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t ' +
  'group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pe-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:ps-1.5 ' +
  'group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:first:rounded-s-lg group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:first:rounded-t-lg ' +
  'group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:last:rounded-e-lg group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:last:rounded-b-lg ' +
  'group-data-highlight/toggle-group:[--motion-press-scale:1] data-highlight-target:data-pressed:not-hover:bg-transparent';

// toggle.verify.spec.ts holds `toggleVariants` to shadcn's toggle.tsx. This rule holds the item to
// the variant and size it must pass on, and names one class of every other value as absent.
const HEIGHTS: Record<ToggleSize, string> = { default: 'h-8', sm: 'h-7', lg: 'h-9' };
const look = (variant: ToggleVariant, size: ToggleSize, userClass?: string) => ({
  classes: override(cn(ITEM, toggleVariants({ variant, size })), userClass).split(' '),
  absent: [
    ...Object.values(HEIGHTS).filter((height) => height !== HEIGHTS[size]),
    ...(variant === 'default' ? ['border', 'border-input'] : []),
    ...(userClass ? ['px-2.5'] : []),
  ],
});

const flag = (on: boolean | undefined) => (on ? '' : null);
const VARIANTS = allOf<ToggleVariant>()(['default', 'outline']);
const SIZES = allOf<ToggleSize>()(['default', 'sm', 'lg']);

// The group's look: what it sets on itself and hands to every toggle.
const groupAxes = {
  variant: [undefined, ...VARIANTS],
  size: [undefined, ...SIZES],
  spacing: [undefined, 0, 2],
  orientation: [undefined, 'horizontal', 'vertical'],
  userClass: [undefined, 'gap-9'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;

const groupTemplate = ({ variant, size, spacing, orientation, userClass }: GroupInputs) =>
  `<div t0ToggleGroup aria-label="Text formatting" ${attrs({ variant, size, spacing, orientation, class: userClass })}>
     <button t0ToggleGroupItem value="bold">Bold</button>
     <button t0ToggleGroupItem value="italic">Italic</button>
   </div>`;

const groupParts = ({ variant, size, spacing = 2, orientation = 'horizontal', userClass }: GroupInputs): PartContract[] => [
  {
    part: 'ToggleGroup',
    selector: '[data-slot="toggle-group"]',
    role: 'group',
    name: 'Text formatting',
    slot: 'toggle-group',
    attributes: {
      'data-variant': variant ?? null,
      'data-size': size ?? null,
      'data-spacing': String(spacing),
      'data-orientation': orientation,
      'data-disabled': null,
      style: `--gap: ${spacing};`,
    },
    classes: [...GROUP.split(' '), userClass ?? GROUP_GAP],
    absent: userClass ? [GROUP_GAP] : [],
  },
  ...(['Bold', 'Italic'] as const).map(
    (name): PartContract => ({
      part: 'ToggleGroupItem',
      selector: `[data-slot="toggle"][value="${name.toLowerCase()}"]`,
      role: 'button',
      name,
      slot: 'toggle',
      attributes: {
        type: 'button',
        'data-variant': variant ?? 'default',
        'data-size': size ?? 'default',
        'data-spacing': String(spacing),
        'data-orientation': orientation,
      },
      ...look(variant ?? 'default', size ?? 'default'),
    }),
  ),
];

// A toggle's own look: it counts only where the group sets none.
const itemAxes = {
  groupVariant: [undefined, 'outline'],
  groupSize: [undefined, 'lg'],
  variant: [undefined, ...VARIANTS],
  size: [undefined, ...SIZES],
  userClass: [undefined, 'px-9'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;

const itemTemplate = ({ groupVariant, groupSize, variant, size, userClass }: ItemInputs) =>
  `<div t0ToggleGroup aria-label="View" ${attrs({ variant: groupVariant, size: groupSize })}>
     <button t0ToggleGroupItem value="list" ${attrs({ variant, size, class: userClass })}>List</button>
   </div>`;

const itemParts = ({ groupVariant, groupSize, variant = 'default', size = 'default', userClass }: ItemInputs): PartContract[] => [
  {
    part: 'ToggleGroupItem',
    selector: '[data-slot="toggle"]',
    role: 'button',
    name: 'List',
    slot: 'toggle',
    attributes: { 'data-variant': groupVariant ?? variant, 'data-size': groupSize ?? size, 'data-spacing': '2' },
    ...look(groupVariant ?? variant, groupSize ?? size, userClass),
  },
];

// A toggle with no group around it is a plain toggle, as shadcn's item is outside its context.
const aloneAxes = {
  variant: [undefined, ...VARIANTS],
  size: [undefined, ...SIZES],
  defaultPressed: [false, true],
  disabled: [false, true],
} as const;
type AloneInputs = Combination<typeof aloneAxes>;

const aloneTemplate = ({ variant, size, defaultPressed, disabled }: AloneInputs) =>
  `<button t0ToggleGroupItem ${attrs({ variant, size, defaultPressed, disabled })}>Pin</button>`;

const aloneParts = ({ variant = 'default', size = 'default', defaultPressed, disabled }: AloneInputs): PartContract[] => [
  {
    part: 'ToggleGroupItem',
    selector: '[data-slot="toggle"]',
    role: 'button',
    name: 'Pin',
    slot: 'toggle',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      'data-spacing': null,
      'data-orientation': null,
      'aria-pressed': String(defaultPressed),
      'data-pressed': flag(defaultPressed),
      disabled: flag(disabled),
      'data-disabled': flag(disabled),
      tabindex: null,
    },
    ...look(variant, size),
  },
];

// The group's state: which toggles are pressed, which are disabled, and which one is the tab stop.
// ui-sdk refuses a group that gets both `value` and `defaultValue`, so the two inputs are one axis.
const NAMES = ['bold', 'italic', 'underline'] as const;
type Name = (typeof NAMES)[number];
// Written as template text: `attrs` cannot quote an array.
const VALUES: Record<string, { on: readonly Name[]; inputs: string }> = {
  unset: { on: [], inputs: '' },
  'defaultValue=italic': { on: ['italic'], inputs: `[defaultValue]="['italic']"` },
  'value=underline': { on: ['underline'], inputs: `[value]="['underline']"` },
  'value=none': { on: [], inputs: `[value]="[]"` },
};
const stateAxes = {
  multiple: [false, true],
  value: ['unset', 'defaultValue=italic', 'value=underline', 'value=none'],
  disabled: [false, true],
  italicDisabled: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;

const stateTemplate = ({ multiple, value, disabled, italicDisabled }: StateInputs) =>
  `<div t0ToggleGroup aria-label="Text formatting" ${attrs({ multiple, disabled })} ${VALUES[value]!.inputs}>
     <button t0ToggleGroupItem value="bold">Bold</button>
     <button t0ToggleGroupItem value="italic" ${attrs({ disabled: italicDisabled })}>Italic</button>
     <button t0ToggleGroupItem value="underline">Underline</button>
   </div>`;

const stateParts = ({ value, disabled, italicDisabled }: StateInputs): PartContract[] => {
  const { on } = VALUES[value]!;
  const off = (name: Name) => disabled || (italicDisabled && name === 'italic');
  // The ui-sdk Toggle page: Tab enters on the first enabled pressed toggle, or the first enabled
  // toggle. A disabled group keeps its tab stop, and the page does not say on which toggle. ui-sdk
  // puts it on the first one, pressed or not, and the contract records that.
  const reachable = NAMES.filter((name) => !off(name));
  const stop = reachable.find((name) => on.includes(name)) ?? reachable[0] ?? NAMES[0];
  return [
    {
      part: 'ToggleGroup',
      selector: '[data-slot="toggle-group"]',
      role: 'group',
      name: 'Text formatting',
      slot: 'toggle-group',
      attributes: { 'data-disabled': flag(disabled), 'data-orientation': 'horizontal', tabindex: null },
    },
    ...NAMES.map(
      (name): PartContract => ({
        part: 'ToggleGroupItem',
        selector: `[data-slot="toggle"][value="${name}"]`,
        role: 'button',
        name: name[0]!.toUpperCase() + name.slice(1),
        slot: 'toggle',
        attributes: {
          'aria-pressed': String(on.includes(name)),
          'data-pressed': flag(on.includes(name)),
          // In a group a disabled toggle stays focusable, so it says so in ARIA and is never natively disabled.
          'aria-disabled': off(name) ? 'true' : null,
          'data-disabled': flag(off(name)),
          disabled: null,
          tabindex: name === stop ? '0' : '-1',
        },
      }),
    ),
  ];
};

// The indicator: shown while one toggle is the pressed one, and off with `multiple`.
const INDICATOR =
  "bg-muted -z-10 has-[~[data-highlight-target][data-disabled]]:opacity-50 group-data-[orientation=horizontal]/toggle-group:[&:first-child+[data-spacing='0']]:rounded-s-lg group-data-[orientation=vertical]/toggle-group:[&:first-child+[data-spacing='0']]:rounded-t-lg " +
  "group-data-[orientation=horizontal]/toggle-group:[&:first-child+[data-spacing='0'][data-variant=outline]]:border-s group-data-[orientation=vertical]/toggle-group:[&:first-child+[data-spacing='0'][data-variant=outline]]:border-t " +
  'motion-indicator pointer-events-none data-hidden:opacity-0';
const CORNERS = 'rounded-(--motion-indicator-radius)';
const indicatorAxes = {
  value: ['unset', 'defaultValue=italic', 'value=underline', 'value=none'],
  multiple: [false, true],
  italicDisabled: [false, true],
  userClass: [undefined, 'rounded-full bg-primary'],
} as const;
type IndicatorInputs = Combination<typeof indicatorAxes>;

const indicatorTemplate = ({ value, multiple, italicDisabled, userClass }: IndicatorInputs) =>
  `<div t0ToggleGroup aria-label="Text formatting" ${attrs({ multiple })} ${VALUES[value]!.inputs}>
     <span t0ToggleGroupIndicator ${attrs({ class: userClass })}></span>
     <button t0ToggleGroupItem value="bold">Bold</button>
     <button t0ToggleGroupItem value="italic" ${attrs({ disabled: italicDisabled })}>Italic</button>
     <button t0ToggleGroupItem value="underline">Underline</button>
   </div>`;

const indicatorParts = ({ value, multiple, userClass }: IndicatorInputs): PartContract[] => {
  const [on] = multiple ? [] : VALUES[value]!.on;
  return [
    {
      part: 'ToggleGroup',
      selector: '[data-slot="toggle-group"]',
      role: 'group',
      name: 'Text formatting',
      attributes: { 'data-highlight': flag(!multiple) },
    },
    {
      part: 'ToggleGroupIndicator',
      selector: '[data-slot="toggle-group-indicator"]',
      slot: 'toggle-group-indicator',
      attributes: {
        'aria-hidden': 'true',
        role: null,
        tabindex: null,
        'data-visible': flag(on !== undefined),
        // It is hidden by `data-hidden` while the group works and nothing is pressed, and by the missing `data-visible` with `multiple`.
        'data-hidden': flag(!multiple && on === undefined),
        'data-variant': on === undefined ? null : 'default',
      },
      classes: userClass ? [...INDICATOR.split(' ').slice(1), ...userClass.split(' ')] : [...INDICATOR.split(' '), CORNERS],
      absent: userClass ? ['bg-muted', CORNERS] : [],
    },
    ...NAMES.map(
      (name): PartContract => ({
        part: 'ToggleGroupItem',
        selector: `[data-slot="toggle"][value="${name}"]`,
        role: 'button',
        name: name[0]!.toUpperCase() + name.slice(1),
        attributes: { 'aria-pressed': String(VALUES[value]!.on.includes(name)), 'data-highlight-target': flag(name === on) },
      }),
    ),
  ];
};

describe('ToggleGroup rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: the group and its toggles hold their contract for every variant, size, spacing and orientation', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle-group', axes: groupAxes, imports, template: groupTemplate, parts: groupParts }));
  });

  it('K3: a toggle holds its contract for every variant and size of its own and of its group', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle-group', axes: itemAxes, imports, template: itemTemplate, parts: itemParts }));
  });

  it('K3: a toggle outside a group holds the contract of a plain toggle', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle-group', axes: aloneAxes, imports, template: aloneTemplate, parts: aloneParts }));
  });

  it('K3: the group and its toggles hold their contract for every value and disabled state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle-group', axes: stateAxes, imports, template: stateTemplate, parts: stateParts }));
  });

  it('K3: the indicator holds its contract for every value, `multiple`, a disabled toggle and a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle-group', axes: indicatorAxes, imports, template: indicatorTemplate, parts: indicatorParts }));
  });

  it('catches a broken item: a ToggleGroupItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(ToggleGroupItem, withoutHostDirective(HighlightItem));
    const result = await checkVariants({ component: 'toggle-group', axes: indicatorAxes, imports: swap(imports, ToggleGroupItem, Broken), template: indicatorTemplate, parts: indicatorParts });
    catches(task, result, /ToggleGroupIndicator \[value=defaultValue=italic, multiple=false, .*data-visible is null, expected ""/);
  });

  it('catches a broken spacing: a ToggleGroup that does not write `data-spacing` on its host', async ({ task }) => {
    const Broken = forkPart(ToggleGroup, withHost('[attr.data-spacing]', undefined));
    const result = await checkVariants({ component: 'toggle-group', axes: groupAxes, imports: swap(imports, ToggleGroup, Broken), template: groupTemplate, parts: groupParts });
    catches(task, result, /ToggleGroup \[.*spacing=0, .*data-spacing is null, expected "0"/);
  });

  it('catches a broken orientation: a ToggleGroup that does not forward `orientation` to the ui-sdk ToggleGroup', async ({ task }) => {
    const Broken = forkPart(ToggleGroup, withoutInput(ToggleGroupPrimitive, 'orientation'));
    const result = await checkVariants({ component: 'toggle-group', axes: groupAxes, imports: swap(imports, ToggleGroup, Broken), template: groupTemplate, parts: groupParts });
    catches(task, result, /orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken class binding: a ToggleGroupItem that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ToggleGroupItem, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'toggle-group', axes: itemAxes, imports: swap(imports, ToggleGroupItem, Broken), template: itemTemplate, parts: itemParts });
    catches(task, result, /ToggleGroupItem \[.*lacks the class shrink-0/);
  });

  it('catches a broken variant: a ToggleGroupItem that does not write the variant it draws on its host', async ({ task }) => {
    const Broken = forkPart(ToggleGroupItem, withHost('[attr.data-variant]', 'variant()'));
    const result = await checkVariants({ component: 'toggle-group', axes: itemAxes, imports: swap(imports, ToggleGroupItem, Broken), template: itemTemplate, parts: itemParts });
    catches(task, result, /groupVariant=outline, .*data-variant is "default", expected "outline"/);
  });

  it('catches a broken disabled input: a ToggleGroup that does not forward `disabled` to the ui-sdk ToggleGroup', async ({ task }) => {
    const Broken = forkPart(ToggleGroup, withoutInput(ToggleGroupPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'toggle-group', axes: stateAxes, imports: swap(imports, ToggleGroup, Broken), template: stateTemplate, parts: stateParts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const nameOf = (element: Element) => element.textContent?.trim() ?? '';
const toggles = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="toggle"]')];
const toggleNamed = (name: string) => (body: HTMLElement) => toggles(body).find((element) => nameOf(element) === name);
const isOn = (name: string, body: HTMLElement) => toggleNamed(name)(body)?.getAttribute('aria-pressed') === 'true';
const focusOf = (body: HTMLElement) => {
  const active = body.ownerDocument.activeElement;
  return !active || active === body ? 'page' : nameOf(active);
};
const stopOf = (body: HTMLElement) => nameOf(toggles(body).find((element) => element.getAttribute('tabindex') === '0') ?? body);

const keys = ['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Enter'];
const stepsFor = (names: readonly string[]) => [...keys.map(press), ...names.map((name) => click(name, toggleNamed(name)))];

// What both models share, from the keyboard table of the ui-sdk Toggle page and the WAI-ARIA
// toolbar pattern it follows: the group is one tab stop, Tab enters on the toggle focused last,
// the arrow keys of the group's orientation move focus without pressing, Home and End go to the
// ends, and a disabled toggle stays reachable. `page` is focus outside every control.
interface Place<T extends string> {
  readonly focus: 'page' | 'Before' | 'After' | T;
  /** The toggle that holds the group's tab stop. */
  readonly stop: T;
}
const inGroup = <T extends string>(names: readonly T[], focus: string): focus is T => names.includes(focus as T);

function move<T extends string>(place: Place<T>, step: string, names: readonly T[], rules: { next: string; previous: string; loop: boolean }): Place<T> {
  const { focus, stop } = place;
  if (step === 'press Tab') {
    if (focus === 'page') return { focus: 'Before', stop };
    if (focus === 'Before') return { focus: stop, stop };
    return { focus: focus === 'After' ? 'page' : 'After', stop };
  }
  if (step === 'press Shift+Tab') {
    if (focus === 'page') return { focus: 'After', stop };
    if (focus === 'After') return { focus: stop, stop };
    return { focus: focus === 'Before' ? 'page' : 'Before', stop };
  }
  if (step.startsWith('click ')) {
    const name = step.replace(/^click /, '') as T;
    return { focus: name, stop: name };
  }
  if (!inGroup(names, focus)) return place;
  const at = names.indexOf(focus);
  const last = names.length - 1;
  const to = (index: number): Place<T> => {
    const wrapped = rules.loop ? (index + names.length) % names.length : Math.min(Math.max(index, 0), last);
    return { focus: names[wrapped]!, stop: names[wrapped]! };
  };
  if (step === `press ${rules.next}`) return to(at + 1);
  if (step === `press ${rules.previous}`) return to(at - 1);
  if (step === 'press Home') return to(0);
  if (step === 'press End') return to(last);
  return place;
}
const presses = (step: string) => step === 'press Space' || step === 'press Enter';

// Several pressed at once, horizontal, looping. Italic is disabled: it takes focus and no press.
const SEVERAL = ['Bold', 'Italic', 'Underline'] as const;
type Several = (typeof SEVERAL)[number];
const severalFixture = `
  <button type="button">Before</button>
  <div t0ToggleGroup aria-label="Text formatting" multiple [defaultValue]="['underline']">
    <button t0ToggleGroupItem value="bold">Bold</button>
    <button t0ToggleGroupItem value="italic" disabled>Italic</button>
    <button t0ToggleGroupItem value="underline">Underline</button>
  </div>
  <button type="button">After</button>`;

interface SeveralState extends Place<Several> {
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
}
const several: Model<SeveralState> = {
  // Tab enters on the first enabled pressed toggle.
  initial: { focus: 'Underline', stop: 'Underline', bold: false, italic: false, underline: true },
  next(state, step) {
    const place = move(state, step, SEVERAL, { next: 'ArrowRight', previous: 'ArrowLeft', loop: true });
    const target = step.startsWith('click ') ? place.focus : presses(step) ? state.focus : undefined;
    if (target === 'Bold') return { ...state, ...place, bold: !state.bold };
    if (target === 'Underline') return { ...state, ...place, underline: !state.underline };
    return place === state ? state : { ...state, ...place };
  },
  view: (body) => ({
    focus: focusOf(body) as SeveralState['focus'],
    stop: stopOf(body) as Several,
    bold: isOn('Bold', body),
    italic: isOn('Italic', body),
    underline: isOn('Underline', body),
  }),
};

// One pressed at a time, vertical, `loop` off, not deselectable: once a toggle is pressed, one stays pressed.
const ONE = ['Start', 'Center', 'End'] as const;
type One = (typeof ONE)[number];
const oneFixture = `
  <button type="button">Before</button>
  <div t0ToggleGroup aria-label="Alignment" orientation="vertical" [loop]="false" [deselectable]="false">
    <button t0ToggleGroupItem value="start">Start</button>
    <button t0ToggleGroupItem value="center">Center</button>
    <button t0ToggleGroupItem value="end">End</button>
  </div>
  <button type="button">After</button>`;

interface OneState extends Place<One> {
  readonly value: One | 'none';
}
const one: Model<OneState> = {
  // Nothing is pressed, so Tab enters on the first toggle.
  initial: { focus: 'Start', stop: 'Start', value: 'none' },
  next(state, step) {
    const place = move(state, step, ONE, { next: 'ArrowDown', previous: 'ArrowUp', loop: false });
    const target = step.startsWith('click ') ? place.focus : presses(step) ? state.focus : undefined;
    if (target && inGroup(ONE, target)) return { ...place, value: target };
    return place === state ? state : { ...state, ...place };
  },
  view: (body) => ({
    focus: focusOf(body) as OneState['focus'],
    stop: stopOf(body) as One,
    value: ONE.find((name) => isOn(name, body)) ?? 'none',
  }),
};

// One pressed at a time or none, with an indicator behind the pressed one.
const CHOICE = ['Week', 'Month'] as const;
type Choice = (typeof CHOICE)[number];
const choiceFixture = `
  <button type="button">Before</button>
  <div t0ToggleGroup aria-label="Range" [defaultValue]="['week']">
    <span t0ToggleGroupIndicator></span>
    <button t0ToggleGroupItem value="week">Week</button>
    <button t0ToggleGroupItem value="month">Month</button>
  </div>
  <button type="button">After</button>`;

interface ChoiceState extends Place<Choice> {
  readonly value: Choice | 'none';
  /** The toggle the indicator is behind. */
  readonly behind: string;
}
const choice: Model<ChoiceState> = {
  initial: { focus: 'Week', stop: 'Week', value: 'Week', behind: 'Week' },
  next(state, step) {
    const place = move(state, step, CHOICE, { next: 'ArrowRight', previous: 'ArrowLeft', loop: true });
    const target = step.startsWith('click ') ? place.focus : presses(step) ? state.focus : undefined;
    if (target && inGroup(CHOICE, target)) {
      const value = state.value === target ? 'none' : target;
      return { ...place, value, behind: value };
    }
    return place === state ? state : { ...state, ...place };
  },
  view: (body) => ({
    focus: focusOf(body) as ChoiceState['focus'],
    stop: stopOf(body) as Choice,
    value: CHOICE.find((name) => isOn(name, body)) ?? 'none',
    behind: shownBehind(body),
  }),
};
/** What the indicator says it is behind: `none` while it is hidden, and both facts where they disagree. */
function shownBehind(body: HTMLElement): string {
  const indicator = body.querySelector('[data-slot="toggle-group-indicator"]');
  const shown = !!indicator && indicator.hasAttribute('data-visible') && !indicator.hasAttribute('data-hidden');
  const marked = toggles(body).filter((element) => element.hasAttribute('data-highlight-target')).map(nameOf).join(' and ') || 'none';
  return shown === (marked !== 'none') ? marked : `${marked}, with the indicator ${shown ? 'shown' : 'hidden'}`;
}

const pressedAgrees: Invariant = {
  name: 'aria-pressed and data-pressed agree on every toggle',
  check: ({ body }) => {
    for (const element of toggles(body)) {
      const said = element.getAttribute('aria-pressed');
      if (said !== 'true' && said !== 'false') return `${nameOf(element)} has aria-pressed="${said}"`;
      if ((said === 'true') !== element.hasAttribute('data-pressed')) {
        return `${nameOf(element)} has aria-pressed="${said}" and ${element.hasAttribute('data-pressed') ? 'has' : 'lacks'} data-pressed`;
      }
    }
    return undefined;
  },
};

// COMMON's one-tab-stop invariant reads the composite roles. A toggle group has the `group` role, so it gets its own.
const groupIsOneTabStop: Invariant = {
  name: 'a toggle group is one tab stop, on a toggle and never on the group',
  check: ({ body }) => {
    for (const group of body.querySelectorAll('[data-slot="toggle-group"]')) {
      if (group.hasAttribute('tabindex')) return `the group has tabindex="${group.getAttribute('tabindex')}"`;
      const stops = [...group.querySelectorAll('[data-slot="toggle"]')].map((element) => element.getAttribute('tabindex'));
      if (stops.filter((stop) => stop === '0').length !== 1 || stops.some((stop) => stop !== '0' && stop !== '-1')) {
        return `the toggles have tabindex ${stops.join(', ')}, expected one 0 and -1 on the rest`;
      }
    }
    return undefined;
  },
};

const singleKeepsOne: Invariant = {
  name: 'a group without `multiple` has at most one pressed toggle',
  check: ({ body }) => {
    for (const group of body.querySelectorAll('[data-slot="toggle-group"]:not([multiple])')) {
      const on = [...group.querySelectorAll('[aria-pressed="true"]')].map(nameOf);
      if (on.length > 1) return `${on.join(' and ')} are pressed together`;
    }
    return undefined;
  },
};

const exploration = <S>(fixture: string, names: readonly string[], model: Model<S>, parts: readonly unknown[] = imports) => ({
  component: 'toggle-group',
  mount: () => mount(fixture, parts),
  // Focus starts in the group, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps: stepsFor(names),
  model,
  invariants: [...COMMON, pressedAgrees, groupIsOneTabStop, singleKeepsOne],
});

describe('ToggleGroup rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state of a group that presses several agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(exploration(severalFixture, SEVERAL, several)));
  });

  it('K4: every reachable state of a vertical group that presses one agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(exploration(oneFixture, ONE, one)));
  });

  it('K4: every reachable state of a group with an indicator agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(exploration(choiceFixture, CHOICE, choice)));
  });

  it('catches a broken indicator: a ToggleGroupItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(ToggleGroupItem, withoutHostDirective(HighlightItem));
    const result = await explore(exploration(choiceFixture, CHOICE, choice, swap(imports, ToggleGroupItem, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"behind":"Week"\}, the page shows \{[^}]*"behind":"none"/);
  });

  it('catches a broken `multiple`: a ToggleGroup that does not forward `multiple` to the ui-sdk ToggleGroup', async ({ task }) => {
    const Broken = forkPart(ToggleGroup, withoutInput(ToggleGroupPrimitive, 'multiple'));
    const result = await explore(exploration(severalFixture, SEVERAL, several, swap(imports, ToggleGroup, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"bold":true[^}]*"underline":true\}, the page shows \{[^}]*"underline":false/);
  });

  it('catches a broken orientation: a ToggleGroup that does not forward `orientation` to the ui-sdk ToggleGroup', async ({ task }) => {
    const Broken = forkPart(ToggleGroup, withoutInput(ToggleGroupPrimitive, 'orientation'));
    const result = await explore(exploration(oneFixture, ONE, one, swap(imports, ToggleGroup, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Center"[^}]*\}, the page shows \{"focus":"Start"/);
  });

  // The `disabled` the fork no longer takes stays on the button as the native attribute, so the
  // toggle leaves the arrow keys, which a disabled toggle in a group must not.
  it('catches a broken disabled toggle: a ToggleGroupItem that does not forward `disabled` to the ui-sdk Toggle', async ({ task }) => {
    const Broken = forkPart(ToggleGroupItem, withoutInput(TogglePrimitive, 'disabled'));
    const result = await explore(exploration(severalFixture, SEVERAL, several, swap(imports, ToggleGroupItem, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Italic"[^}]*\}, the page shows \{"focus":"Underline"/);
  });
});
