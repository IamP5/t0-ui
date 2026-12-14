// K3 and K4 for avatar.
//
// K3 property: for every combination of element, size, image, fallback delay and user class, the
// Avatar renders with data-slot="avatar", a data-size and a loading status that match the inputs,
// the classes shadcn's avatar.tsx gives it and the user class on top. Its image, fallback, badge,
// group and count carry their slots, the same status and their classes.
// Harm: an avatar that draws one size and reports another, a part a consumer cannot style by
// slot, size or status, or a user class that loses to the component's own.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference models, and the invariants hold in each. Harm: initials that stay over a loaded
// photo, an empty circle where a failed photo should fall back, a fallback that flashes before
// its delay, or an avatar button that the keyboard cannot reach or press.
// K4 scope: three fixtures in jsdom, one avatar each. jsdom fetches no image, so the steps stand
// in for the browser: a `load` or an `error` event on the image, possible only while a fetch is
// under way, which is when a browser fires one, and a host flag once the fallback delay has passed. Not covered: a cached image that is complete at once, a
// canceled status change, `srcset`, server markup, hydration, and painted size or overlap.
import { signal, type WritableSignal } from '@angular/core';
import { AvatarFallback as AvatarFallbackPrimitive } from '@ui-sdk/angular/avatar';
import { click, explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, type AvatarSize } from './avatar';
import { scaled } from '../../../testing/timeouts';

const RULE_TIMEOUT_MS = scaled(60_000);

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's avatar.tsx: each part's own list, then its `.cn-*` rule in
// style-nova.css. `.cn-avatar-group` has no rule there.
const SHADCN = {
  avatar:
    'group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten ' +
    'size-8 rounded-full after:rounded-full data-[size=lg]:size-10 data-[size=sm]:size-6',
  image: 'aspect-square size-full object-cover ' + 'rounded-full',
  fallback:
    'flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs ' +
    'bg-muted text-muted-foreground rounded-full ' +
    // These are t0's own: the fallback fades out over an image that has loaded.
    'data-[loading-status=loaded]:absolute data-[loading-status=loaded]:inset-0 data-[loading-status=loaded]:opacity-0 ' +
    'data-[loading-status=loaded]:transition-[opacity,display] data-[loading-status=loaded]:transition-discrete ' +
    'data-[loading-status=loaded]:duration-motion-effects data-[loading-status=loaded]:ease-motion-effects',
  badge:
    'absolute end-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-blend-color ring-2 select-none ' +
    'group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden ' +
    'group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2 ' +
    'group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2 ' +
    'bg-primary text-primary-foreground ring-background',
  group: 'group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background',
  count:
    'relative flex shrink-0 items-center justify-center ring-2 ring-background ' +
    'bg-muted text-muted-foreground size-8 rounded-full text-sm group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3',
} as const;

// `replaced` is every class of the part that the user class of the axis replaces, under any variant.
const withClass = (base: string, replaced: readonly string[], userClass: string | undefined) => ({
  classes: [...base.split(' ').filter((token) => !userClass || !replaced.includes(token)), ...(userClass ? [userClass] : [])],
  absent: userClass ? replaced : [],
});

// `allOf` stops compiling when AvatarSize gains or loses a value, so the product stays full.
const axes = {
  element: ['span', 'button'],
  size: [undefined, ...allOf<AvatarSize>()(['default', 'sm', 'lg'])],
  image: [true, false],
  delay: [undefined, 600],
  userClass: [undefined, 'size-12'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ element, size, image, delay, userClass }: Inputs) =>
  `<${element} t0Avatar aria-label="Ada Lovelace" ${attrs({ size, class: userClass })}>
     ${image ? '<img t0AvatarImage src="/ada.png" alt="" />' : ''}
     <span t0AvatarFallback ${attrs({ delay })}>AL</span>
     <span t0AvatarBadge></span>
   </${element}>`;

const parts = ({ element, size = 'default', image, delay, userClass }: Inputs): PartContract[] => {
  // An image that has a source is loading until the browser says otherwise, and jsdom never does.
  const status = { 'data-loading-status': image ? 'loading' : 'idle' };
  return [
    {
      part: 'Avatar',
      selector: '[data-slot="avatar"]',
      ...(element === 'button' ? { role: 'button', name: 'Ada Lovelace' } : {}),
      slot: 'avatar',
      attributes: { ...status, 'data-size': size },
      ...withClass(SHADCN.avatar, ['size-8', 'data-[size=lg]:size-10', 'data-[size=sm]:size-6'], userClass),
    },
    {
      part: 'AvatarImage',
      selector: '[data-slot="avatar"] > img[data-slot="avatar-image"]',
      count: image ? 1 : 0,
      slot: 'avatar-image',
      // Until it loads, the image is hidden from screen readers.
      attributes: { ...status, 'aria-hidden': 'true' },
      classes: SHADCN.image.split(' '),
    },
    {
      part: 'AvatarFallback',
      selector: '[data-slot="avatar"] > [data-slot="avatar-fallback"]',
      slot: 'avatar-fallback',
      // A fallback with a delay waits before it shows. The ui-sdk Avatar page gives the fallback the
      // loading status and does not say that a waiting one carries none, so it is asserted when shown.
      attributes: delay === undefined ? { ...status, hidden: null } : { hidden: '' },
      classes: SHADCN.fallback.split(' '),
    },
    {
      part: 'AvatarBadge',
      selector: '[data-slot="avatar"] > [data-slot="avatar-badge"]',
      slot: 'avatar-badge',
      classes: SHADCN.badge.split(' '),
    },
  ];
};

// Each part takes a class over its own, also inside a group.
const partAxes = {
  size: axes.size,
  image: [undefined, 'rounded-lg'],
  fallback: [undefined, 'bg-primary'],
  badge: [undefined, 'bg-green-600'],
  group: [undefined, '-space-x-1'],
  count: [undefined, 'size-12'],
} as const;
type PartInputs = Combination<typeof partAxes>;

const partTemplate = ({ size, image, fallback, badge, group, count }: PartInputs) =>
  `<div t0AvatarGroup ${attrs({ class: group })}>
     <span t0Avatar ${attrs({ size })}>
       <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" ${attrs({ class: image })} />
       <span t0AvatarFallback ${attrs({ class: fallback })}>AL</span>
       <span t0AvatarBadge ${attrs({ class: badge })}></span>
     </span>
     <div t0AvatarGroupCount ${attrs({ class: count })}>+3</div>
   </div>`;

const partParts = ({ size = 'default', image, fallback, badge, group, count }: PartInputs): PartContract[] => [
  { part: 'AvatarGroup', selector: '[data-slot="avatar-group"]', slot: 'avatar-group', ...withClass(SHADCN.group, ['-space-x-2'], group) },
  { part: 'Avatar', selector: '[data-slot="avatar-group"] > [data-slot="avatar"]', slot: 'avatar', attributes: { 'data-size': size }, classes: SHADCN.avatar.split(' ') },
  { part: 'AvatarImage', selector: '[data-slot="avatar-image"]', slot: 'avatar-image', attributes: { alt: 'Ada Lovelace' }, ...withClass(SHADCN.image, ['rounded-full'], image) },
  { part: 'AvatarFallback', selector: '[data-slot="avatar-fallback"]', slot: 'avatar-fallback', ...withClass(SHADCN.fallback, ['bg-muted'], fallback) },
  { part: 'AvatarBadge', selector: '[data-slot="avatar-badge"]', slot: 'avatar-badge', ...withClass(SHADCN.badge, ['bg-primary'], badge) },
  { part: 'AvatarGroupCount', selector: '[data-slot="avatar-group"] > [data-slot="avatar-group-count"]', slot: 'avatar-group-count', ...withClass(SHADCN.count, ['size-8', 'group-has-data-[size=lg]/avatar-group:size-10', 'group-has-data-[size=sm]/avatar-group:size-6'], count) },
];

const all = [Avatar, AvatarImage, AvatarFallback, AvatarBadge, AvatarGroup, AvatarGroupCount];

describe('Avatar rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of element, size, image, delay and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'avatar', axes, imports: all, template, parts }));
  });

  it('K3: each part takes a user class over its own, in every size', async ({ task }) => {
    holds(task, await checkVariants({ component: 'avatar', axes: partAxes, imports: all, template: partTemplate, parts: partParts }));
  });

  it('catches a broken size hook: an Avatar that does not bind `data-size` to the host', async ({ task }) => {
    const Broken = forkPart(Avatar, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({ component: 'avatar', axes, imports: swap(all, Avatar, Broken), template, parts });
    catches(task, result, /Avatar \[element=span, size=unset, .*data-size is null, expected "default"/);
  });

  it('catches a broken delay input: an AvatarFallback that does not forward `delay` to the ui-sdk AvatarFallback', async ({ task }) => {
    const Broken = forkPart(AvatarFallback, withoutInput(AvatarFallbackPrimitive, 'delay'));
    const result = await checkVariants({ component: 'avatar', axes, imports: swap(all, AvatarFallback, Broken), template, parts });
    catches(task, result, /AvatarFallback \[.*delay=600, .*hidden is null, expected ""/);
  });

  it('catches a broken slot: an AvatarBadge that does not set its data-slot', async ({ task }) => {
    const Broken = forkPart(AvatarBadge, withHost('data-slot', undefined));
    const result = await checkVariants({ component: 'avatar', axes: partAxes, imports: swap(all, AvatarBadge, Broken), template: partTemplate, parts: partParts });
    catches(task, result, /AvatarBadge \[.*0 elements match/);
  });

  it('catches a broken class binding: an AvatarGroupCount that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(AvatarGroupCount, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'avatar', axes: partAxes, imports: swap(all, AvatarGroupCount, Broken), template: partTemplate, parts: partParts });
    catches(task, result, /AvatarGroupCount \[.*lacks the class bg-muted/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Status = 'idle' | 'loading' | 'loaded' | 'error';
type Shows = 'image' | 'fallback' | 'nothing' | 'image and fallback';
type Focus = 'page' | 'Before' | 'Open Ada' | 'After';

const avatar = (body: HTMLElement) => body.querySelector('[data-slot="avatar"]');
const image = (body: HTMLElement) => body.querySelector<HTMLImageElement>('[data-slot="avatar-image"]');
const fallback = (body: HTMLElement) => body.querySelector('[data-slot="avatar-fallback"]');
const flagged = (body: HTMLElement, name: string) => body.querySelector(`[${name}="true"]`) !== null;
const showsOf = (body: HTMLElement): Shows => {
  const picture = image(body);
  const initials = fallback(body);
  const shown = [picture && !isHidden(picture) ? 'image' : '', initials && !isHidden(initials) ? 'fallback' : ''].filter(Boolean);
  return (shown.join(' and ') || 'nothing') as Shows;
};

// jsdom fetches no image and the explorer fakes the clock, so the fixture's host stands in for
// both: `fetching` is true from the moment an image gets a source until the browser answers, and
// `waited` once the fallback's delay has passed. A step changes the host the way the browser or
// an app would, then lets Angular render.
interface Host {
  readonly src: WritableSignal<string>;
  readonly shown: WritableSignal<boolean>;
  readonly fetching: WritableSignal<boolean>;
  readonly waited: WritableSignal<boolean>;
  readonly opened: WritableSignal<boolean>;
}
let host: Host;
let mounted: Mounted;
const render = (fixture: string, imports: readonly unknown[], delay: boolean) => async () => {
  host = { src: signal('/ada.png'), shown: signal(true), fetching: signal(true), waited: signal(!delay), opened: signal(false) };
  mounted = await mount(`<div [attr.data-fetching]="fetching()" [attr.data-waited]="waited()">${fixture}</div>`, imports, { ...host });
};
const step = (name: string, enabled: (body: HTMLElement) => boolean, run: (body: HTMLElement) => void | Promise<void>): Step => ({
  name,
  enabled,
  run: async (_user, body) => {
    await run(body);
    mounted.fixture.detectChanges();
  },
});
const fetching = (body: HTMLElement) => flagged(body, 'data-fetching');
const present = (body: HTMLElement) => image(body) !== null;

const DELAY_MS = 600;
// A browser fires `load` or `error` once for each fetch, so each is a step only while one is under way.
const loads = step('the image loads', fetching, (body) => {
  host.fetching.set(false);
  image(body)!.dispatchEvent(new Event('load'));
});
const fails = step('the image fails', fetching, (body) => {
  host.fetching.set(false);
  image(body)!.dispatchEvent(new Event('error'));
});
const changesSource = step('the source changes', present, () => {
  host.fetching.set(true);
  host.src.update((src) => (src === '/ada.png' ? '/ada-2.png' : '/ada.png'));
});
const leaves = step('the image leaves the page', present, () => {
  host.fetching.set(false);
  host.shown.set(false);
});
const returns = step('the image returns', (body) => !present(body), () => {
  host.fetching.set(true);
  host.shown.set(true);
});
const delayPasses = step('the delay passes', (body) => !flagged(body, 'data-waited'), async (body) => {
  await wait(DELAY_MS).run(undefined as never, body);
  host.waited.set(true);
});

// The reference model, from the ui-sdk Avatar page. An image with a source is `loading`, then
// `loaded` or `error`. One that loads replaces the fallback, and one that fails keeps it. Removing
// the image brings the fallback back and the status is `idle`. A new source on a loaded image
// keeps the previous image, and its status, until the next one loads or fails. A fallback with a
// delay waits that long before it shows, and without one it shows at once. From HTML: Tab walks
// the buttons in order, and Enter, Space and a click press the avatar when it is a button.
interface State {
  readonly status: Status;
  readonly shows: Shows;
  readonly fetching: boolean;
  readonly waited: boolean;
  readonly focus: Focus;
  readonly opened: boolean;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Open Ada', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'page';
};
const model = (delay: boolean): Model<State> => {
  const settle = (state: State): State => ({ ...state, shows: state.status === 'loaded' ? 'image' : state.waited ? 'fallback' : 'nothing' });
  return {
    initial: { status: 'loading', shows: delay ? 'nothing' : 'fallback', fetching: true, waited: !delay, focus: 'page', opened: false },
    next(state, name) {
      switch (name) {
        case 'the image loads':
          return settle({ ...state, status: 'loaded', fetching: false });
        case 'the image fails':
          return settle({ ...state, status: 'error', fetching: false });
        case 'the source changes':
          return settle({ ...state, status: state.status === 'loaded' ? 'loaded' : 'loading', fetching: true });
        case 'the image leaves the page':
          return settle({ ...state, status: 'idle', fetching: false });
        case 'the image returns':
          return settle({ ...state, status: 'loading', fetching: true });
        case 'the delay passes':
          return settle({ ...state, waited: true });
        case 'press Tab':
          return { ...state, focus: tab(state.focus, 1) };
        case 'press Shift+Tab':
          return { ...state, focus: tab(state.focus, -1) };
        case 'press Enter':
        case 'press Space':
          return state.focus === 'Open Ada' ? { ...state, opened: true } : state;
        case 'click the avatar':
          return { ...state, focus: 'Open Ada', opened: true };
        default:
          throw new Error(`HARNESS: the avatar model does not know the step "${name}".`);
      }
    },
    view(body) {
      const active = body.ownerDocument.activeElement;
      return {
        status: avatar(body)?.getAttribute('data-loading-status') as Status,
        shows: showsOf(body),
        fetching: fetching(body),
        waited: flagged(body, 'data-waited'),
        focus: !active || active === body ? 'page' : ((active.getAttribute('aria-label') ?? active.textContent?.trim()) as Focus),
        opened: flagged(body, 'data-opened'),
      };
    },
  };
};

// The ui-sdk Avatar page gives every part the loading status. A fallback that still waits for its
// delay is hidden and carries none, so the invariant reads the parts that show.
const partsAgree: Invariant = {
  name: 'the avatar and each part of it that shows report the same loading status',
  check: ({ body }) => {
    const expected = avatar(body)?.getAttribute('data-loading-status');
    for (const part of [image(body), fallback(body)]) {
      if (!part || isHidden(part)) continue;
      const says = part.getAttribute('data-loading-status');
      if (says !== expected) return `the avatar says "${expected}" and its ${part.getAttribute('data-slot')} says "${says}"`;
    }
    return undefined;
  },
};

const picture = `
  @if (shown()) {
    <img t0AvatarImage [src]="src()" alt="Ada Lovelace" />
  }`;
const loadingFixture = `<span t0Avatar>${picture}<span t0AvatarFallback>AL</span></span>`;
const delayFixture = `<span t0Avatar>${picture}<span t0AvatarFallback [delay]="${DELAY_MS}">AL</span></span>`;
const buttonFixture = `
  <button type="button">Before</button>
  <button t0Avatar type="button" aria-label="Open Ada" [attr.data-opened]="opened()" (click)="opened.set(true)">
    <img t0AvatarImage [src]="src()" alt="" />
    <span t0AvatarFallback>AL</span>
  </button>
  <button type="button">After</button>`;

const exploration = (fixture: string, delay: boolean, steps: readonly Step[]) => (imports: readonly unknown[]) => ({
  component: 'avatar',
  mount: render(fixture, imports, delay),
  steps,
  model: model(delay),
  invariants: [...COMMON, partsAgree],
});
const loading = exploration(loadingFixture, false, [loads, fails, changesSource, leaves, returns]);
const delayed = exploration(delayFixture, true, [loads, fails, changesSource, leaves, returns, delayPasses]);
const button = exploration(buttonFixture, false, [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  click('the avatar', avatar),
  loads,
  fails,
]);

describe('Avatar rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: an image that loads, fails, changes or leaves agrees with the model in every reachable state', async ({ task }) => {
    holds(task, await explore(loading(all)));
  });

  it('K4: a fallback with a delay agrees with the model in every reachable state', async ({ task }) => {
    holds(task, await explore(delayed(all)));
  });

  it('K4: an avatar that is a button keeps focus and takes Enter, Space and a click in every reachable state', async ({ task }) => {
    holds(task, await explore(button(all)));
  });

  it('catches a broken delay: an AvatarFallback that does not forward `delay` to the ui-sdk AvatarFallback', async ({ task }) => {
    const Broken = forkPart(AvatarFallback, withoutInput(AvatarFallbackPrimitive, 'delay'));
    catches(task, await explore(delayed(swap(all, AvatarFallback, Broken))), /reference model: the model expects \{[^}]*"shows":"nothing"[^}]*\}, the page shows \{[^}]*"shows":"fallback"/);
  });
});
