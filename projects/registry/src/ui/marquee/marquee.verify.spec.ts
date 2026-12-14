// K3 and K4 for marquee.
//
// K3 property: for every combination of direction, fade, start state, hidden button and user class
// the marquee draws its content once for everyone and once more as an inert copy no screen reader
// reads, the named group is the element that clips, and the button that pauses it is there unless
// `hideToggle` takes it out. With no motion there is no copy and no button, and the group scrolls
// and takes focus.
// K4 property: from every state, a press on the button changes `paused` for the whole marquee, the
// button and the track always say the same, and no other key does anything.
// Harm when it breaks: a list read twice, a Tab key that gets lost in the copy, a row that does not
// stop (WCAG 2.2.2), or content cut off with no way to reach it under reduced motion.
//
// Where the row is, the press on a link of the copy and the focus that brings a link into view need
// a layout: verification/motion/marquee.test.ts covers them.
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, type Exploration } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Marquee, MarqueeContent, MarqueeToggle, type MarqueeDirection } from './marquee';

const imports = [Marquee, MarqueeContent, MarqueeToggle];
const flag = (on: boolean) => (on ? '' : null);
const ROOT =
  'rounded-lg has-[[data-slot=marquee-viewport]:focus-visible]:outline-1 has-[[data-slot=marquee-viewport]:focus-visible]:outline-ring has-[[data-slot=marquee-viewport]:focus-visible]:ring-3 has-[[data-slot=marquee-viewport]:focus-visible]:ring-ring/50 flex w-full min-w-0 items-center gap-2 [--marquee-gap:--spacing(8)] data-[orientation=vertical]:h-64 data-[orientation=vertical]:flex-col';

const axes = {
  direction: allOf<MarqueeDirection>()(['start', 'end', 'up', 'down']),
  fade: [undefined, false],
  defaultPaused: [false, true],
  hideToggle: [false, true],
  userClass: [undefined, 'h-40 gap-4'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ userClass, ...inputs }: Inputs) => `
  <div t0Marquee aria-label="Customers" duration="20s" gap="1rem" ${attrs({ ...inputs, class: userClass })}>
    <ng-template t0MarqueeContent><span>Lumen</span><span>Quill</span></ng-template>
  </div>`;

const contract =
  (moving: boolean) =>
  ({ direction, fade, defaultPaused, hideToggle, userClass }: Inputs): PartContract[] => {
    const vertical = direction === 'up' || direction === 'down';
    const reverse = direction === 'end' || direction === 'down';
    const orientation = vertical ? 'vertical' : 'horizontal';
    const mask = moving ? (vertical ? 'mask-y-from-92%' : 'mask-x-from-92%') : vertical ? 'scroll-fade-y' : 'scroll-fade-x';
    const row = [
      'flex shrink-0 justify-around gap-(--marquee-gap)',
      vertical ? 'min-h-[100cqh] flex-col pb-(--marquee-gap) only:pb-0' : 'min-w-[100cqw] items-center pe-(--marquee-gap) only:pe-0',
    ].join(' ');
    return [
      {
        part: 'Marquee',
        selector: '[t0Marquee]',
        slot: 'marquee',
        attributes: {
          'aria-label': null,
          'data-orientation': orientation,
          'data-paused': flag(moving && defaultPaused),
          'data-still': flag(!moving),
          style: '--marquee-gap: 1rem;',
        },
        classes: override(ROOT, userClass).split(' '),
        absent: userClass ? ['gap-2'] : [],
      },
      {
        part: 'Marquee',
        selector: '[data-slot="marquee-viewport"]',
        role: 'group',
        name: 'Customers',
        slot: 'marquee-viewport',
        attributes: { tabindex: moving ? null : '0', 'data-orientation': orientation },
        classes: [
          ...'group/marquee-viewport flex-1 outline-none'.split(' '),
          ...(vertical ? '[container-type:size] -mx-1 min-h-0 self-stretch px-1' : '@container -my-1 min-w-0 py-1').split(' '),
          moving ? 'overflow-clip' : vertical ? 'overflow-y-auto' : 'overflow-x-auto',
          ...(fade === false ? [] : [mask]),
        ],
        absent: [...(fade === false ? [mask] : []), ...(moving ? [] : ['overflow-clip'])],
      },
      {
        part: 'Marquee',
        selector: '[data-slot="marquee-track"]',
        attributes: { 'data-orientation': orientation, 'data-paused': flag(defaultPaused), style: '--motion-duration: 20s;' },
        classes: [
          'flex',
          '[&[data-swapped]>:first-child]:order-last',
          ...(vertical ? ['h-max', 'flex-col'] : ['w-max']),
          ...(moving
            ? [
                'motion-marquee',
                'group-focus-within/marquee-viewport:[animation-play-state:paused]',
                'group-hover/marquee-viewport:[animation-play-state:paused]',
              ]
            : []),
          ...(reverse ? ['[animation-direction:reverse]'] : []),
        ],
        absent: [...(moving ? [] : ['motion-marquee']), ...(reverse ? [] : ['[animation-direction:reverse]'])],
      },
      {
        part: 'Marquee',
        selector: '[data-slot="marquee-track"] > [data-slot="marquee-content"]',
        attributes: { inert: null, 'aria-hidden': null },
        classes: row.split(' '),
      },
      {
        part: 'Marquee copy',
        selector: '[data-slot="marquee-track"] > [data-slot="marquee-copy"]',
        count: moving ? 1 : 0,
        attributes: { inert: '', 'aria-hidden': 'true' },
        classes: row.split(' '),
      },
      {
        part: 'MarqueeToggle',
        selector: '[t0MarqueeToggle]:not([hidden])',
        count: moving && !hideToggle ? 1 : 0,
        role: 'button',
        name: 'Pause animation',
        slot: 'toggle',
        attributes: { type: 'button', 'aria-pressed': String(defaultPaused), 'data-variant': 'ghost', 'data-size': 'icon-sm' },
        classes: override(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), undefined).split(' '),
      },
    ];
  };
const rule = { component: 'marquee', axes, template, parts: contract(true) };

const toggleAxes = {
  variant: allOf<ButtonVariant>()(['default', 'outline', 'ghost', 'destructive', 'secondary', 'link']),
  size: allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']),
  name: [undefined, 'Pause the logos'],
  paused: [false, true],
  userClass: [undefined, 'rounded-full'],
} as const;
type ToggleInputs = Combination<typeof toggleAxes>;
const toggleRule = {
  component: 'marquee',
  axes: toggleAxes,
  template: ({ variant, size, name, paused, userClass }: ToggleInputs) => `
    <div t0Marquee aria-label="Customers" [paused]="${paused}">
      <ng-template t0MarqueeContent><span>Lumen</span></ng-template>
      <button t0MarqueeToggle ${attrs({ variant, size, 'aria-label': name, class: userClass })}></button>
    </div>`,
  parts: ({ variant, size, name, paused, userClass }: ToggleInputs): PartContract[] => [
    {
      part: 'MarqueeToggle',
      selector: '[t0MarqueeToggle]',
      role: 'button',
      name: name ?? 'Pause animation',
      slot: 'toggle',
      attributes: { 'aria-pressed': String(paused), 'data-variant': variant, 'data-size': size },
      classes: override(buttonVariants({ variant, size }), userClass).split(' '),
    },
    { part: 'MarqueeToggle', selector: '[t0MarqueeToggle] > span', classes: ['motion-swap'] },
    { part: 'MarqueeToggle', selector: '[t0MarqueeToggle] svg[lucidePause]', attributes: { 'data-swap': paused ? 'out' : null } },
    { part: 'MarqueeToggle', selector: '[t0MarqueeToggle] svg[lucidePlay]', attributes: { 'data-swap': paused ? null : 'out' } },
  ],
};

describe('Marquee rules: K3', () => {
  afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

  it('K3: every part holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('K3: with no motion the content is a strip that scrolls, with no copy and no button', async ({ task }) => {
    document.documentElement.style.setProperty('--motion-speed', '0');
    holds(task, await checkVariants({ ...rule, parts: contract(false), imports }));
  });

  it('K3: a button of its own takes the place of the one the marquee draws, in every look', async ({ task }) => {
    holds(task, await checkVariants({ ...toggleRule, imports }));
  });

  it('catches a broken copy: one that Tab and a pointer reach', async ({ task }) => {
    const Broken = forkPart(Marquee, withTemplate((template) => template.replace(' inert ', ' ')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, Marquee, Broken) }), /Marquee copy \[.*inert is null, expected ""/);
  });

  it('catches a broken copy: one a screen reader reads', async ({ task }) => {
    const Broken = forkPart(Marquee, withTemplate((template) => template.replace(' aria-hidden="true"', '')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, Marquee, Broken) }), /Marquee copy \[.*aria-hidden is null, expected "true"/);
  });

  it('catches a broken name: a marquee that keeps its aria-label on an element with no role', async ({ task }) => {
    const Broken = forkPart(Marquee, withHost('[attr.aria-label]', 'ariaLabel()'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, Marquee, Broken) }), /Marquee \[.*aria-label is "Customers", expected null/);
  });

  it('catches a broken button: one that shows with nothing to pause', async ({ task }) => {
    document.documentElement.style.setProperty('--motion-speed', '0');
    const Broken = forkPart(MarqueeToggle, withHost('[hidden]', undefined));
    const Around = forkPart(Marquee, (config) => ({ ...config, imports: swap(config.imports ?? [], MarqueeToggle, Broken) }));
    catches(
      task,
      await checkVariants({ ...rule, parts: contract(false), imports: swap(imports, Marquee, Around) }),
      /MarqueeToggle \[.*1 element.* match/,
    );
  });
});

// The content has no link: the Tab key of user-event goes into an inert element, which no browser does.
const button = (body: HTMLElement) => body.querySelector('[t0MarqueeToggle]');
const exploration = (Root: unknown): Exploration<{ focus: string; pressed: boolean; track: boolean }> => ({
  component: 'marquee',
  mount: () =>
    mount(
      `<button>Before</button>
      <div t0Marquee aria-label="Customers">
        <ng-template t0MarqueeContent>Lumen</ng-template>
        <button t0MarqueeToggle></button>
      </div>`,
      [Root, MarqueeContent, MarqueeToggle],
    ),
  steps: [click('toggle', button), press('Tab'), press('Shift+Tab'), press('Space'), press('Enter'), press('Escape'), press('ArrowRight')],
  invariants: COMMON,
  model: {
    initial: { focus: 'page', pressed: false, track: false },
    next: ({ focus, pressed }, step) => {
      const order = ['page', 'Before', 'toggle'];
      const at = order.indexOf(focus);
      const on = (value: boolean, where = focus) => ({ focus: where, pressed: value, track: value });
      if (step === 'click toggle') return on(!pressed, 'toggle');
      if (step === 'press Tab') return on(pressed, order[(at + 1) % order.length]);
      if (step === 'press Shift+Tab') return on(pressed, order[(at + order.length - 1) % order.length]);
      if ((step === 'press Space' || step === 'press Enter') && focus === 'toggle') return on(!pressed);
      return on(pressed);
    },
    view: (body) => {
      const active = document.activeElement;
      return {
        focus: active === body || !active ? 'page' : active === button(body) ? 'toggle' : active.textContent!.trim(),
        pressed: button(body)!.getAttribute('aria-pressed') === 'true',
        track: body.querySelector('[data-slot="marquee-track"]')!.hasAttribute('data-paused'),
      };
    },
  },
});

describe('Marquee rules: K4', () => {
  it('K4: the button pauses the track and starts it again from every state', async ({ task }) => {
    holds(task, await explore(exploration(Marquee)));
  });

  it('catches a broken track: one that goes on while the button says that it is paused', async ({ task }) => {
    const Broken = forkPart(Marquee, withTemplate((template) => template.replace(/\[attr\.data-paused\]="[^"]*"/, '')));
    catches(task, await explore(exploration(Broken)), /reference model: .*"track":true.*"track":false/);
  });
});
