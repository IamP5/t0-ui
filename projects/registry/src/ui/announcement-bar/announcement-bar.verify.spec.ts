// K3 and K4 for announcement-bar.
//
// K3 property: for every combination of variant, align, number of messages, open state and user class
// the bar is a named region only while it is open, one message is there for everyone and the others
// are inert, the look and the user class are on the panel inside the element that folds, and the
// pause button shows exactly when two or more messages take turns. With no motion every message is
// there and no button is.
// K4 property: from every state, Next and the pause button change what the bar says and nothing else
// does, and a close puts focus on the control after the bar.
// Harm when it breaks: a link in a message nobody sees in the Tab order, messages that change with no
// way to stop them (WCAG 2.2.2), or a keyboard user who is thrown to the top of the page.
//
// The fold, the Tab order of the closed bar and the time of the turns need a browser:
// verification/motion/announcement-bar.test.ts covers them.
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, type Exploration } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
  AnnouncementBarPause,
  announcementBarVariants,
  type AnnouncementBarAlign,
  type AnnouncementBarVariant,
} from './announcement-bar';

const imports = [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem, AnnouncementBarPause];
const flag = (on: boolean) => (on ? '' : null);
const ON_THE_BAR = [
  'dark:hover:bg-muted',
  'group-data-[variant=primary]/announcement-bar:focus-visible:border-primary-foreground',
  'group-data-[variant=primary]/announcement-bar:focus-visible:ring-primary-foreground/50',
].join(' ');
const buttonLook = (size: ButtonSize, userClass?: string) =>
  override([buttonVariants({ variant: 'ghost', size }), ON_THE_BAR].join(' '), userClass).split(' ').filter((name) => name !== 'dark:hover:bg-muted/50');

const axes = {
  variant: allOf<AnnouncementBarVariant>()(['default', 'primary']),
  align: allOf<AnnouncementBarAlign>()(['center', 'start']),
  messages: [1, 3],
  open: [true, false],
  defaultPaused: [false, true],
  userClass: [undefined, 'rounded-none border-x-0'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ messages, userClass, ...inputs }: Inputs) => `
  <div t0AnnouncementBar ${attrs({ ...inputs, class: userClass })}>
    <div t0AnnouncementBarContent>
      ${Array.from({ length: messages }, (_, at) => `<div t0AnnouncementBarItem value="${at}">Message ${at}</div>`).join('')}
    </div>
    <button t0AnnouncementBarClose></button>
  </div>`;
/** The same bar with a pause button the app wrote. */
const own = (inputs: Inputs) => template(inputs).replace('<button t0AnnouncementBarClose', '<button t0AnnouncementBarPause></button>$&');

const contract =
  (moves: boolean) =>
  ({ variant, align, messages, open, defaultPaused, userClass }: Inputs): PartContract[] => {
    const rotates = moves && messages > 1;
    const stacked = !moves && messages > 1;
    return [
      {
        part: 'AnnouncementBar',
        selector: '[t0AnnouncementBar]',
        ...(open ? { role: 'region', name: 'Announcement bar' } : {}),
        slot: 'announcement-bar',
        attributes: {
          role: open ? 'region' : null,
          'aria-label': open ? 'Announcement bar' : null,
          'data-open': flag(open),
          'data-closed': flag(!open),
          'data-paused': flag(rotates && defaultPaused),
          'data-stacked': flag(stacked),
          align: null,
        },
        classes: ['motion-fold', 'w-full'],
        absent: ['rounded-none', 'border'],
      },
      { part: 'AnnouncementBar fold', selector: '[t0AnnouncementBar] > *', slot: 'announcement-bar-fold', attributes: { inert: flag(!open) }, classes: ['[align-content:unsafe_end]'] },
      {
        part: 'AnnouncementBar panel',
        selector: '[data-slot="announcement-bar-panel"]',
        attributes: { 'data-variant': variant, 'data-align': align },
        classes: override(announcementBarVariants({ variant, align }), userClass).split(' '),
        absent: userClass ? ['rounded-lg'] : [],
      },
      {
        part: 'AnnouncementBarContent',
        selector: '[t0AnnouncementBarContent]',
        slot: 'announcement-bar-content',
        attributes: { 'aria-live': rotates && !defaultPaused ? 'off' : 'polite', tabindex: null },
        classes: [
          ...'min-w-0 outline-none'.split(' '),
          ...(stacked ? 'grid gap-1' : 'motion-swap grid-cols-1').split(' '),
          ...(align === 'start' ? 'flex-1 justify-items-start text-start' : 'justify-items-center text-center').split(' '),
        ],
        absent: stacked ? ['motion-swap'] : ['gap-1'],
      },
      ...Array.from({ length: messages }, (_, at): PartContract => {
        const out = !stacked && at > 0;
        return {
          part: 'AnnouncementBarItem',
          selector: `[t0AnnouncementBarItem][data-value="${at}"]`,
          slot: 'announcement-bar-item',
          attributes: { inert: flag(out), 'aria-hidden': out ? 'true' : null },
          classes: [
            ...'min-w-0 text-balance [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-3'.split(' '),
            ...(align === 'start'
              ? 'relative has-[>svg:first-child]:ps-5.5 [&>svg]:absolute [&>svg]:start-0 [&>svg]:top-[0.5lh] [&>svg]:-translate-y-1/2'
              : '[&>svg]:me-1.5 [&>svg]:inline [&>svg]:align-text-bottom'
            ).split(' '),
          ],
        };
      }),
      {
        part: 'AnnouncementBarPause',
        selector: '[t0AnnouncementBarPause]:not([hidden])',
        count: rotates ? 1 : 0,
        role: 'button',
        name: 'Pause announcements',
        slot: 'toggle',
        attributes: { type: 'button', 'aria-pressed': String(defaultPaused) },
        classes: buttonLook('icon-xs'),
      },
      {
        part: 'AnnouncementBarClose',
        selector: '[t0AnnouncementBarClose]',
        role: 'button',
        name: 'Close announcements',
        slot: 'button',
        attributes: { type: 'button', 'data-variant': 'ghost', 'data-size': 'icon-xs' },
        classes: buttonLook('icon-xs'),
      },
    ];
  };
const rule = { component: 'announcement-bar', axes, template, parts: contract(true) };

const controlAxes = {
  size: allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']),
  paused: [false, true],
  named: [false, true],
  userClass: [undefined, 'rounded-full'],
} as const;
type ControlInputs = Combination<typeof controlAxes>;
const controlRule = {
  component: 'announcement-bar',
  axes: controlAxes,
  template: ({ size, paused, named, userClass }: ControlInputs) => `
    <div t0AnnouncementBar [paused]="${paused}">
      <div t0AnnouncementBarContent><div t0AnnouncementBarItem>One</div><div t0AnnouncementBarItem>Two</div></div>
      <button t0AnnouncementBarPause ${attrs({ size, class: userClass, 'aria-label': named ? 'Hold the news' : undefined })}></button>
      <button t0AnnouncementBarClose ${attrs({ size, class: userClass, 'aria-label': named ? 'Hide the news' : undefined })}></button>
    </div>`,
  parts: ({ size, paused, named, userClass }: ControlInputs): PartContract[] => [
    {
      part: 'AnnouncementBarPause',
      selector: '[t0AnnouncementBarPause]',
      role: 'button',
      name: named ? 'Hold the news' : 'Pause announcements',
      slot: 'toggle',
      attributes: { 'aria-pressed': String(paused), 'data-variant': 'ghost', 'data-size': size },
      classes: buttonLook(size, userClass),
    },
    { part: 'AnnouncementBarPause', selector: '[t0AnnouncementBarPause] > span', classes: ['motion-swap'] },
    { part: 'AnnouncementBarPause', selector: 'svg[lucidePause]', attributes: { 'data-swap': paused ? 'out' : null } },
    { part: 'AnnouncementBarPause', selector: 'svg[lucidePlay]', attributes: { 'data-swap': paused ? null : 'out' } },
    {
      part: 'AnnouncementBarClose',
      selector: '[t0AnnouncementBarClose]',
      role: 'button',
      name: named ? 'Hide the news' : 'Close announcements',
      attributes: { 'data-size': size },
      classes: buttonLook(size, userClass),
    },
  ],
};

describe('AnnouncementBar rules: K3', () => {
  afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

  it('K3: every part holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('K3: a pause button the app wrote shows and goes as the one of the bar does', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, template: own, imports }));
  });

  it('K3: with no motion every message is on show and there is no pause button', async ({ task }) => {
    document.documentElement.style.setProperty('--motion-speed', '0');
    holds(task, await checkVariants({ ...rule, parts: contract(false), imports }));
  });

  it('K3: the buttons hold their contract for every size, state, name and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...controlRule, imports }));
  });

  it('catches a broken name: a closed bar that keeps its aria-label with no role', async ({ task }) => {
    const Broken = forkPart(AnnouncementBar, withHost('[attr.aria-label]', 'ariaLabel()'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, AnnouncementBar, Broken) }), /AnnouncementBar \[.*aria-label is "Announcement bar", expected null/);
  });

  it('catches a broken close: a closed bar whose buttons can still be reached', async ({ task }) => {
    const Broken = forkPart(AnnouncementBar, withTemplate((template) => template.replace(/\[attr\.inert\]="[^"]*"/, '')));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, AnnouncementBar, Broken) }), /AnnouncementBar fold \[.*inert is null, expected ""/);
  });

  it('catches a broken pause button: one that shows with nothing to pause', async ({ task }) => {
    const Broken = forkPart(AnnouncementBarPause, withHost('[hidden]', undefined));
    catches(task, await checkVariants({ ...rule, template: own, imports: swap(imports, AnnouncementBarPause, Broken) }), /AnnouncementBarPause \[.*1 element.* match/);
  });
});

// The messages have no link: the Tab key of user-event goes into an inert element, which no browser
// does. For the same reason there is no Tab once the bar is closed.
interface State {
  focus: string;
  item: number;
  paused: boolean;
  /** Whether the pause button draws the icon that starts the messages again. */
  play: boolean;
  open: boolean;
}
const find = (selector: string) => (body: HTMLElement) => body.querySelector(selector);
const isOpen = (body: HTMLElement) => body.querySelector('[t0AnnouncementBar]')!.hasAttribute('data-open');
const whileOpen = (key: string) => ({ ...press(key), enabled: isOpen });
const NAMES = ['Before', 'Pause announcements', 'Next', 'Close announcements', 'After'];
const exploration = (Root: unknown): Exploration<State> => ({
  component: 'announcement-bar',
  mount: () =>
    mount(
      `<button>Before</button>
      <div t0AnnouncementBar #bar="t0AnnouncementBar" [interval]="9999999">
        <div t0AnnouncementBarContent>
          <div t0AnnouncementBarItem>0</div><div t0AnnouncementBarItem>1</div><div t0AnnouncementBarItem>2</div>
        </div>
        <button id="next" (click)="bar.next()">Next</button>
        <button t0AnnouncementBarClose></button>
      </div>
      <button>After</button>`,
      swap(imports, AnnouncementBar, Root),
    ),
  steps: [
    click('pause', find('[t0AnnouncementBarPause]')),
    click('next', find('#next')),
    whileOpen('Tab'),
    whileOpen('Shift+Tab'),
    whileOpen('Enter'),
    whileOpen('Escape'),
    whileOpen('ArrowRight'),
  ],
  invariants: COMMON,
  model: {
    initial: { focus: 'page', item: 0, paused: false, play: false, open: true },
    next: (state, step) => {
      const order = ['page', ...NAMES];
      const at = order.indexOf(state.focus);
      const use = (name: string): State => {
        if (name === 'Pause announcements') return { ...state, focus: name, paused: !state.paused, play: !state.paused };
        if (name === 'Next') return { ...state, focus: name, item: (state.item + 1) % 3 };
        if (name === 'Close announcements') return { ...state, focus: 'After', open: false };
        return state;
      };
      if (step === 'click pause') return use('Pause announcements');
      if (step === 'click next') return use('Next');
      if (step === 'press Tab') return { ...state, focus: order[(at + 1) % order.length]! };
      if (step === 'press Shift+Tab') return { ...state, focus: order[(at + order.length - 1) % order.length]! };
      if (step === 'press Enter') return use(state.focus);
      return state;
    },
    view: (body) => {
      const active = document.activeElement;
      return {
        focus: active === body || !active ? 'page' : (active.getAttribute('aria-label') ?? active.textContent!.trim()),
        item: Number(body.querySelector('[t0AnnouncementBarItem]:not([inert])')!.textContent),
        paused: body.querySelector('[t0AnnouncementBarPause]')!.getAttribute('aria-pressed') === 'true',
        play: !body.querySelector('svg[lucidePlay]')!.hasAttribute('data-swap'),
        open: isOpen(body),
      };
    },
  },
});

describe('AnnouncementBar rules: K4', () => {
  it('K4: the buttons change the bar and nothing else does, and a close keeps focus on the page', async ({ task }) => {
    holds(task, await explore(exploration(AnnouncementBar)));
  });

  it('catches a broken bar: one whose pause button keeps its icon', async ({ task }) => {
    const Broken = forkPart(AnnouncementBarPause, withTemplate((template) => template.replace("bar.state().paused ? null : 'out'", "'out'")));
    const Around = forkPart(AnnouncementBar, (config) => ({ ...config, imports: swap(config.imports ?? [], AnnouncementBarPause, Broken) }));
    catches(task, await explore(exploration(Around)), /reference model: .*"play":true.*"play":false/);
  });
});
