import { springToCss } from './spring';
import {
  defaultMotionTokens,
  durationVar,
  easingVar,
  motionLevelVars,
  motionLevels,
  springDurationVar,
  springEasingVar,
  timingVars,
  type DurationName,
  type EasingName,
  type MotionLevel,
  type MotionLevelSpec,
  type MotionTokens,
  type MotionVar,
  type RoleName,
  type SpringName,
} from './tokens';

type Block = readonly (string | Block)[];

function render(selector: string, body: Block, depth = 0): string {
  const pad = '  '.repeat(depth);
  const inner = body.map((item) =>
    typeof item === 'string' ? `${pad}  ${item}` : render(item[0] as string, item.slice(1), depth + 1),
  );
  return `${pad}${selector} {\n${inner.join('\n')}\n${pad}}`;
}

const nest = (selector: string, ...body: string[]): Block => [selector, ...body];
const decls = (vars: Record<string, string>) => Object.entries(vars).map(([k, v]) => `${k}: ${v};`);

/** Movement multiplier: the level's intensity, zeroed under reduced motion. */
const K = 'var(--motion-intensity) * var(--motion-movement)';
const speed = (t: string) => `calc(${t} * var(--motion-speed))`;
const exitOf = (enter: string) =>
  `var(--motion-exit-duration, min(var(--motion-duration-exit), calc(${enter} * var(--motion-exit-ratio))))`;
const exitEase = 'var(--motion-exit-ease, var(--motion-ease-exit))';

const spatialEnter = 'var(--motion-duration, var(--_motion-role-duration, var(--motion-duration-spatial)))';
const effectsEnter = 'var(--motion-duration, var(--motion-duration-effects))';

const fromOpacity = 'var(--_motion-opacity, calc(1 - var(--_motion-moves, 0) * (1 - var(--motion-movement))))';
const fromTransform =
  `translate(calc(var(--_motion-x, 0px) * ${K}), calc(var(--_motion-y, 0px) * ${K})) ` +
  `scale(calc(1 - (1 - var(--_motion-scale, 1)) * ${K}))`;
const fromBlur = `blur(calc(var(--_motion-blur, 0px) * ${K}))`;

const enterTiming = [
  `--_motion-sp-t: ${spatialEnter};`,
  '--_motion-sp-e: var(--motion-ease, var(--_motion-role-ease, var(--motion-ease-spatial)));',
  `--_motion-fx-t: ${effectsEnter};`,
  '--_motion-fx-e: var(--motion-ease, var(--motion-ease-effects));',
];
const exitTiming = [
  `--_motion-sp-t: ${exitOf(spatialEnter)};`,
  `--_motion-sp-e: ${exitEase};`,
  `--_motion-fx-t: ${exitOf(effectsEnter)};`,
  `--_motion-fx-e: ${exitEase};`,
];

/** Which timing each transitioned property uses. Movement is spatial, everything else is effects. */
const driverProps: readonly [property: string, timing: 'sp' | 'fx', delayed: boolean][] = [
  ['opacity', 'fx', true],
  ['transform', 'sp', true],
  ['filter', 'sp', true],
  ...['color', 'background-color', 'border-color', 'outline-color', 'text-decoration-color', 'fill', 'stroke', 'box-shadow'].map(
    (p) => [p, 'fx', false] as [string, 'fx', boolean],
  ),
];

/**
 * The transition shared by motion-presence, motion-effects and motion-press. All three emit the
 * same text, so their order in the stylesheet never matters. They differ only in variables.
 */
const driver: Block = [
  ...enterTiming,
  '--_motion-in-delay: var(--motion-delay, 0s);',
  `transition-property: ${driverProps.map(([p]) => p).join(', ')};`,
  `transition-duration: ${driverProps.map(([, t]) => speed(`var(--_motion-${t}-t)`)).join(', ')};`,
  `transition-timing-function: ${driverProps.map(([, t]) => `var(--_motion-${t}-e)`).join(', ')};`,
  `transition-delay: ${driverProps.map(([, , d]) => (d ? 'var(--_motion-in-delay)' : '0s')).join(', ')};`,
  nest('&:is([data-starting-style], [data-ending-style])', `opacity: ${fromOpacity};`, `transform: ${fromTransform};`),
  nest('&[data-ending-style]', ...exitTiming, '--_motion-in-delay: 0s;'),
  nest('&[data-instant]', 'transition-duration: 0s;'),
];

const slideAxes = (sx: number, sy: number) => [`--_motion-sx: ${sx};`, `--_motion-sy: ${sy};`];

export type MotionUtility =
  | 'motion-presence'
  | 'motion-fade'
  | 'motion-zoom'
  | 'motion-slide'
  | 'motion-slide-from-top'
  | 'motion-slide-from-bottom'
  | 'motion-slide-from-left'
  | 'motion-slide-from-right'
  | 'motion-slide-from-start'
  | 'motion-slide-from-end'
  | 'motion-blur'
  | 'motion-effects'
  | 'motion-collapse'
  | 'motion-press'
  | 'motion-indicator'
  | 'motion-stagger'
  | 'motion-enter'
  | 'motion-leave';

export interface MotionUtilityDef {
  /** Per-instance variables this utility reads. Set them on the same element. */
  readonly knobs: readonly MotionVar[];
  readonly body: Block;
}

const timingKnobs: MotionVar[] = ['--motion-duration', '--motion-ease', '--motion-exit-duration', '--motion-exit-ease'];

export const motionUtilities: Readonly<Record<MotionUtility, MotionUtilityDef>> = {
  'motion-presence': { knobs: [...timingKnobs, '--motion-delay'], body: driver },
  'motion-fade': { knobs: ['--motion-fade-from'], body: ['--_motion-opacity: var(--motion-fade-from, 0);'] },
  'motion-zoom': {
    knobs: ['--motion-zoom-from'],
    body: [
      '--_motion-moves: 1;',
      '--_motion-scale: var(--motion-zoom-from, var(--motion-scale-from));',
      'transform-origin: var(--transform-origin, center);',
    ],
  },
  'motion-slide': {
    knobs: ['--motion-slide-distance'],
    body: [
      '--_motion-moves: 1;',
      '--_motion-d: var(--motion-slide-distance, var(--motion-distance-md));',
      '--_motion-x: calc(var(--_motion-d) * var(--_motion-sx, 0));',
      '--_motion-y: calc(var(--_motion-d) * var(--_motion-sy, 1));',
      // data-side and data-activation-direction are physical, so they need no right-to-left flip.
      nest('&[data-side="top"]', ...slideAxes(0, 1)),
      nest('&[data-side="bottom"]', ...slideAxes(0, -1)),
      nest('&[data-side="left"]', ...slideAxes(1, 0)),
      nest('&[data-side="right"]', ...slideAxes(-1, 0)),
      nest('&[data-activation-direction="right"]', ...slideAxes(1, 0)),
      nest('&[data-activation-direction="right"][data-ending-style]', ...slideAxes(-1, 0)),
      nest('&[data-activation-direction="left"]', ...slideAxes(-1, 0)),
      nest('&[data-activation-direction="left"][data-ending-style]', ...slideAxes(1, 0)),
      nest('&[data-activation-direction="down"]', ...slideAxes(0, 1)),
      nest('&[data-activation-direction="down"][data-ending-style]', ...slideAxes(0, -1)),
      nest('&[data-activation-direction="up"]', ...slideAxes(0, -1)),
      nest('&[data-activation-direction="up"][data-ending-style]', ...slideAxes(0, 1)),
    ],
  },
  'motion-slide-from-top': { knobs: [], body: slideAxes(0, -1) },
  'motion-slide-from-bottom': { knobs: [], body: slideAxes(0, 1) },
  'motion-slide-from-left': { knobs: [], body: slideAxes(-1, 0) },
  'motion-slide-from-right': { knobs: [], body: slideAxes(1, 0) },
  'motion-slide-from-start': { knobs: [], body: [...slideAxes(-1, 0), nest('&:dir(rtl)', '--_motion-sx: 1;')] },
  'motion-slide-from-end': { knobs: [], body: [...slideAxes(1, 0), nest('&:dir(rtl)', '--_motion-sx: -1;')] },
  'motion-blur': {
    knobs: ['--motion-blur-from'],
    body: [
      '--_motion-moves: 1;',
      '--_motion-blur: var(--motion-blur-from, var(--motion-blur-sm));',
      nest('&:is([data-starting-style], [data-ending-style])', `filter: ${fromBlur};`),
    ],
  },
  'motion-effects': {
    knobs: [...timingKnobs, '--motion-delay', '--motion-fade-from'],
    body: [
      '--_motion-opacity: var(--motion-fade-from, 0);',
      '--_motion-role-duration: var(--motion-duration-effects);',
      '--_motion-role-ease: var(--motion-ease-effects);',
      ...driver,
    ],
  },
  'motion-collapse': {
    knobs: [...timingKnobs, '--motion-collapse-height'],
    body: [
      '--_motion-c-t: var(--motion-duration, var(--motion-duration-collapse));',
      '--_motion-c-e: var(--motion-ease, var(--motion-ease-collapse));',
      '--_motion-panel-height: var(--collapsible-panel-height, auto);',
      nest('&[data-slot="accordion-panel"]', '--_motion-panel-height: var(--accordion-panel-height, auto);'),
      'overflow: clip;',
      'height: var(--motion-collapse-height, var(--_motion-panel-height));',
      'transition-property: height, opacity;',
      `transition-duration: calc(var(--_motion-c-t) * var(--motion-speed) * var(--motion-movement)), ${speed('var(--motion-duration-effects)')};`,
      'transition-timing-function: var(--_motion-c-e), var(--motion-ease-effects);',
      // Under reduced motion the height jumps and the panel fades instead.
      nest('&:is([data-starting-style], [data-ending-style])', 'height: 0;', 'opacity: var(--motion-movement);'),
      nest(
        '&[data-ending-style]',
        `--_motion-c-t: ${exitOf('var(--motion-duration, var(--motion-duration-collapse))')};`,
        `--_motion-c-e: ${exitEase};`,
      ),
    ],
  },
  'motion-press': {
    knobs: ['--motion-duration', '--motion-ease', '--motion-press-scale'],
    body: [
      ...driver,
      nest(
        '&:active:not(:disabled, [data-disabled], [aria-disabled="true"])',
        '--_motion-role-duration: var(--motion-duration-press);',
        '--_motion-role-ease: var(--motion-ease-press);',
        `transform: scale(calc(1 - (1 - var(--motion-press-scale, var(--motion-scale-press))) * ${K}));`,
      ),
    ],
  },
  'motion-indicator': {
    knobs: [
      '--motion-duration',
      '--motion-ease',
      '--motion-indicator-left',
      '--motion-indicator-top',
      '--motion-indicator-width',
      '--motion-indicator-height',
    ],
    body: [
      '--_motion-sp-t: var(--motion-duration, var(--motion-duration-spatial));',
      '--_motion-sp-e: var(--motion-ease, var(--motion-ease-spatial));',
      ...decls(Object.fromEntries(['left', 'top', 'width', 'height'].map((p) => [`--_motion-ind-${p}`, `var(--active-tab-${p})`]))),
      nest(
        '&[data-slot="segmented-control-indicator"]',
        ...decls(
          Object.fromEntries(
            ['left', 'top', 'width', 'height'].map((p) => [`--_motion-ind-${p}`, `var(--segmented-control-indicator-${p})`]),
          ),
        ),
      ),
      'position: absolute;',
      'left: 0;',
      'top: 0;',
      'width: var(--motion-indicator-width, var(--_motion-ind-width));',
      'height: var(--motion-indicator-height, var(--_motion-ind-height));',
      'transform: translate(var(--motion-indicator-left, var(--_motion-ind-left)), var(--motion-indicator-top, var(--_motion-ind-top)));',
      'transition-property: transform, width, height;',
      'transition-duration: calc(var(--_motion-sp-t) * var(--motion-speed) * var(--motion-movement));',
      'transition-timing-function: var(--_motion-sp-e);',
      nest('&:not([data-visible])', 'visibility: hidden;'),
      nest('&[data-activation-direction="none"]', 'transition-duration: 0s;'),
    ],
  },
  'motion-stagger': {
    knobs: ['--motion-stagger', '--motion-stagger-max'],
    body: [
      nest(
        '& > *',
        '--motion-delay: min(calc((sibling-index() - 1) * var(--motion-stagger) * var(--motion-speed) * var(--motion-movement)), calc(var(--motion-stagger-max) * var(--motion-speed)));',
      ),
    ],
  },
  'motion-enter': {
    knobs: [...timingKnobs.slice(0, 2), '--motion-delay'],
    body: [
      ...enterTiming,
      `animation: motion-enter-fade ${speed('var(--_motion-fx-t)')} var(--_motion-fx-e) var(--motion-delay, 0s) both, ` +
        `motion-enter-move ${speed('var(--_motion-sp-t)')} var(--_motion-sp-e) var(--motion-delay, 0s) both;`,
    ],
  },
  'motion-leave': {
    knobs: timingKnobs,
    body: [
      ...exitTiming,
      `animation: motion-leave-fade ${speed('var(--_motion-fx-t)')} var(--_motion-fx-e) both, ` +
        `motion-leave-move ${speed('var(--_motion-sp-t)')} var(--_motion-sp-e) both;`,
    ],
  },
};

const keyframes = [
  render('@keyframes motion-enter-fade', [nest('from', `opacity: ${fromOpacity};`)]),
  render('@keyframes motion-enter-move', [nest('from', `transform: ${fromTransform};`, `filter: ${fromBlur};`)]),
  render('@keyframes motion-leave-fade', [nest('to', `opacity: ${fromOpacity};`)]),
  render('@keyframes motion-leave-move', [nest('to', `transform: ${fromTransform};`, `filter: ${fromBlur};`)]),
];

// shadcn's input-otp caret, with the values of tw-animate-css 1.4.0. A level with no speed holds it lit.
const caretBlink = [
  render('@keyframes caret-blink', [nest('0%, 70%, 100%', 'opacity: 1;'), nest('20%, 50%', 'opacity: 0;')]),
  render('@utility animate-caret-blink', [`animation: caret-blink ${speed('1.25s')} ease-out infinite;`]),
];

// shadcn's `shimmer`, from the tailwind.css of the shadcn package 4.24.1. Two things differ. The
// sweep lasts `--shimmer-duration` times the speed of the motion level. And in place of upstream's
// reduced-motion block the duration is also times --motion-movement: at 0s the animation does
// nothing, the band rests past the end of the text, and the text is drawn in its own color.
// The variables a utility sets for itself are renamed into --_motion-*, as the css-namespace
// convention asks. The ones an app sets, such as --shimmer-duration, keep shadcn's names.
const shimmer = [
  render('@property --shimmer-angle', ['syntax: "<angle>";', 'inherits: true;', 'initial-value: 20deg;']),
  render('@property --shimmer-image', ['syntax: "*";', 'inherits: false;']),
  render('@property --shimmer-text-fill', ['syntax: "*";', 'inherits: false;']),
  render('@keyframes tw-shimmer', [nest('from', 'background-position: 100% 0;'), nest('to', 'background-position: 0 0;')]),
  render('@utility shimmer', [
    '--_motion-shimmer-spread: var(--shimmer-spread, calc(3ch + 40px));',
    '--_motion-shimmer-base: currentColor;',
    '--_motion-shimmer-highlight: var(--shimmer-color, oklch(from currentColor l c h / calc(alpha * 0.2)));',
    'background-image: var(--shimmer-image, linear-gradient(calc(90deg + var(--shimmer-angle)), ' +
      'var(--_motion-shimmer-base) calc(50% - var(--_motion-shimmer-spread)), ' +
      'color-mix(in oklch, var(--_motion-shimmer-highlight), var(--_motion-shimmer-base) 50%) calc(50% - var(--_motion-shimmer-spread) * 0.5), ' +
      'var(--_motion-shimmer-highlight) 50%, ' +
      'color-mix(in oklch, var(--_motion-shimmer-highlight), var(--_motion-shimmer-base) 50%) calc(50% + var(--_motion-shimmer-spread) * 0.5), ' +
      'var(--_motion-shimmer-base) calc(50% + var(--_motion-shimmer-spread))));',
    'background-repeat: no-repeat;',
    'background-size: calc(200% + var(--_motion-shimmer-spread) * 2) 100%;',
    'background-position: 0 0;',
    'background-clip: text;',
    '-webkit-background-clip: text;',
    '-webkit-text-fill-color: var(--shimmer-text-fill, transparent);',
    'animation: tw-shimmer calc(var(--shimmer-duration, 2s) * var(--motion-speed) * var(--motion-movement)) linear infinite;',
    nest(
      '@variant dark',
      '--_motion-shimmer-highlight: var(--shimmer-color, oklch(from currentColor max(0.8, calc(l + 0.4)) c h / calc(alpha + 0.4)));',
    ),
    nest('&:where([dir="rtl"], [dir="rtl"] *)', 'animation-direction: reverse;'),
  ]),
];

// shadcn's `scroll-fade` family, from the same file, renamed the same way. The animations run on a scroll
// timeline, so `1ms` is not a time and no motion level scales it. An app sets shadcn's names, such as
// `--scroll-fade-size` and `--scroll-fade-mask`, and they win. A utility that shadcn has write one of those
// names writes a `--_motion-` twin here, which is read where the app's name is absent, because the
// css-namespace convention lets motion.css declare no other name.
type FadeEdge = 't' | 'b' | 's' | 'e';
interface FadeSpec {
  /** The edge that fades in as the content scrolls away from it. */
  readonly start?: FadeEdge;
  /** The edge that fades out as the content reaches it. */
  readonly end?: FadeEdge;
  readonly to: 'bottom' | 'right';
  readonly axis: 'y' | 'x' | 'inline';
  /** The gradient direction under `dir="rtl"`, for the utilities that follow the writing direction. */
  readonly rtl?: 'left';
}
const fadeEdges: readonly FadeEdge[] = ['t', 'b', 's', 'e'];
const fadeSize = 'var(--scroll-fade-size, var(--_motion-scroll-fade-set, min(12%, calc(var(--spacing) * 10))))';
const fadeEdgeSize = (edge: FadeEdge) => `var(--scroll-fade-${edge}-size, var(--_motion-scroll-fade-set-${edge}, ${fadeSize}))`;
const fadeReveal = 'var(--scroll-fade-reveal, calc(var(--spacing) * 24))';
function scrollFadeUtility(name: string, { start, end, to, axis, rtl }: FadeSpec): string {
  const edges = [start, end].filter((edge) => edge !== undefined);
  // A utility of two edges keeps its gradient in its own variable, so `scroll-fade-none` and a utility of one
  // edge can replace it. A utility of one edge writes the variable `scroll-fade-none` writes, as shadcn's does.
  const image = start && end ? `--_motion-scroll-fade-${to === 'bottom' ? 'block' : 'inline'}` : '--_motion-scroll-fade-mask';
  const mask = `var(--scroll-fade-mask, ${start && end ? `var(--_motion-scroll-fade-mask, var(${image}))` : `var(${image})`})`;
  const gradient = (direction: string) =>
    `${image}: linear-gradient(to ${direction}, ` +
    `${start ? `transparent 0, #000 var(--_motion-scroll-fade-${start}, 0px)` : '#000 0'}, ` +
    `${end ? `#000 calc(100% - var(--_motion-scroll-fade-${end}, 0px)), transparent 100%` : '#000 100%'});`;
  return render(`@utility ${name}`, [
    ...edges.map((edge) => `--_motion-scroll-fade-size-${edge}: ${fadeEdgeSize(edge)};`),
    gradient(to),
    ...(rtl ? [nest('&:where([dir="rtl"], [dir="rtl"] *)', gradient(rtl))] : []),
    `-webkit-mask-image: ${mask};`,
    `mask-image: ${mask};`,
    '-webkit-mask-composite: source-in;',
    'mask-composite: intersect;',
    '-webkit-mask-repeat: no-repeat;',
    'mask-repeat: no-repeat;',
    nest(
      '@supports (animation-timeline: scroll())',
      `animation: ${edges.map((edge) => `scroll-fade-reveal-${edge} 1ms ease-in-out`).join(', ')};`,
      `animation-timeline: ${edges.map(() => `scroll(self ${axis})`).join(', ')};`,
      `animation-range: ${edges.map((edge) => (edge === start ? `0 ${fadeReveal}` : `calc(100% - ${fadeReveal}) 100%`)).join(', ')};`,
      'animation-fill-mode: both;',
    ),
    nest(
      '@supports not (animation-timeline: scroll())',
      ...edges.map((edge) => `--_motion-scroll-fade-${edge}: var(--_motion-scroll-fade-size-${edge});`),
    ),
  ]);
}
/** Every `scroll-fade` utility that takes no value, in the order motion.css holds them. */
export const scrollFadeUtilities = {
  'scroll-fade': { start: 't', end: 'b', to: 'bottom', axis: 'y' },
  'scroll-fade-y': { start: 't', end: 'b', to: 'bottom', axis: 'y' },
  'scroll-fade-x': { start: 's', end: 'e', to: 'right', axis: 'inline', rtl: 'left' },
  'scroll-fade-t': { start: 't', to: 'bottom', axis: 'y' },
  'scroll-fade-b': { end: 'b', to: 'bottom', axis: 'y' },
  'scroll-fade-l': { start: 's', to: 'right', axis: 'x' },
  'scroll-fade-r': { end: 'e', to: 'right', axis: 'x' },
  'scroll-fade-s': { start: 's', to: 'right', axis: 'inline', rtl: 'left' },
  'scroll-fade-e': { end: 'e', to: 'right', axis: 'inline', rtl: 'left' },
} as const satisfies Record<string, FadeSpec>;
/** The `scroll-fade` utilities that also take a size, such as `scroll-fade-8` and `scroll-fade-b-[10%]`. */
export const scrollFadeSizeUtilities = ['scroll-fade', ...fadeEdges.map((edge) => `scroll-fade-${edge}` as const)] as const;
const scrollFade = [
  ...fadeEdges.map((edge) =>
    render(`@property --_motion-scroll-fade-${edge}`, ['syntax: "<length-percentage>";', 'inherits: false;', 'initial-value: 0px;']),
  ),
  ...['--scroll-fade-mask', '--_motion-scroll-fade-mask'].map((name) => render(`@property ${name}`, ['syntax: "*";', 'inherits: false;'])),
  // A start edge grows from nothing as the content scrolls away from it. An end edge shrinks to nothing.
  ...fadeEdges.map((edge) => {
    const [none, full] = [`--_motion-scroll-fade-${edge}: 0px;`, `--_motion-scroll-fade-${edge}: var(--_motion-scroll-fade-size-${edge}, ${fadeSize});`];
    const grows = edge === 't' || edge === 's';
    return render(`@keyframes scroll-fade-reveal-${edge}`, [nest('from', grows ? none : full), nest('to', grows ? full : none)]);
  }),
  ...Object.entries(scrollFadeUtilities).map(([name, spec]) => scrollFadeUtility(name, spec)),
  ...scrollFadeSizeUtilities.map((name) => {
    const size = `--_motion-scroll-fade-set${name.slice('scroll-fade'.length)}`;
    return render(`@utility ${name}-*`, [`${size}: calc(var(--spacing) * --value(integer));`, `${size}: --value([length], [percentage]);`]);
  }),
  render('@utility scroll-fade-none', ['--_motion-scroll-fade-mask: none;']),
];

// shadcn's `no-scrollbar`, from the same file, unchanged. It moves nothing. It is here because
// motion.css is the one stylesheet of utilities that every app of the registry imports.
const noScrollbar = render('@utility no-scrollbar', [
  '-ms-overflow-style: none;',
  'scrollbar-width: none;',
  nest('&::-webkit-scrollbar', 'display: none;'),
]);

const globalKnobs = ['--motion-speed', '--motion-intensity', '--motion-movement'];

/** Every variable a utility sets or reads per element. None of them inherit. */
function localVars(): string[] {
  const names = new Set<string>();
  for (const def of Object.values(motionUtilities)) {
    def.knobs.forEach((k) => names.add(k));
    JSON.stringify(def.body).replace(/--_motion-[a-z-]+/g, (m) => (names.add(m), m));
  }
  ['--motion-stagger', '--motion-stagger-max'].forEach((k) => names.delete(k));
  return [...names].sort();
}

const ms = (n: number) => `${+n.toFixed(2)}ms`;
const px = (n: number) => `${n}px`;
const bezier = ([a, b, c, d]: readonly number[]) => `cubic-bezier(${a}, ${b}, ${c}, ${d})`;

function checkTokens(t: MotionTokens): void {
  const fail = (path: string, v: unknown) => {
    throw new RangeError(`motion token ${path} is out of range: ${String(v)}`);
  };
  const positive = (path: string, v: number) => (Number.isFinite(v) && v > 0) || fail(path, v);
  Object.entries(t.duration).forEach(([k, v]) => positive(`duration.${k}`, v));
  Object.entries(t.spring).forEach(([k, s]) => {
    positive(`spring.${k}.duration`, s.duration);
    if (!(s.bounce >= -1 && s.bounce < 1)) fail(`spring.${k}.bounce`, s.bounce);
  });
  Object.entries(t.easing).forEach(([k, [x1, , x2]]) => {
    if (!(x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1)) fail(`easing.${k}`, [x1, x2]);
  });
  if (!(t.springRest > 0 && t.springRest < 0.1)) fail('springRest', t.springRest);
  if (!(t.exitRatio > 0 && t.exitRatio <= 1)) fail('exitRatio', t.exitRatio);
  if (!(t.scale.from > 0 && t.scale.from <= 1)) fail('scale.from', t.scale.from);
  if (!(t.scale.press > 0 && t.scale.press <= 1)) fail('scale.press', t.scale.press);
}

/** Render motion.css: tokens, levels, reduced motion, the Tailwind theme mapping, and every utility. */
export function compileMotion(
  tokens: MotionTokens = defaultMotionTokens,
  levels: Readonly<Record<MotionLevel, MotionLevelSpec>> = motionLevels,
): string {
  checkTokens(tokens);
  const springs = Object.keys(tokens.spring) as SpringName[];
  const compiled = Object.fromEntries(
    springs.map((name) => [name, springToCss(tokens.spring[name], { rest: tokens.springRest })]),
  );
  const roles = Object.keys(tokens.role) as RoleName[];

  const rootVars: Record<string, string> = {
    '--motion-movement': '1',
    ...motionLevelVars('default', levels),
    ...Object.fromEntries((Object.keys(tokens.duration) as DurationName[]).map((n) => [durationVar(n), ms(tokens.duration[n])])),
    ...Object.fromEntries((Object.keys(tokens.easing) as EasingName[]).map((n) => [easingVar(n), bezier(tokens.easing[n])])),
    ...Object.fromEntries(springs.flatMap((n) => [
      [springDurationVar(n), ms(compiled[n]!.durationMs)],
      [springEasingVar(n), compiled[n]!.easing],
    ])),
    ...Object.fromEntries(roles.flatMap((r) => {
      const t = timingVars(tokens.role[r]);
      return [[`--motion-duration-${r}`, t.duration], [`--motion-ease-${r}`, t.easing]];
    })),
    ...Object.fromEntries(Object.entries(tokens.distance).map(([k, v]) => [`--motion-distance-${k}`, px(v)])),
    '--motion-scale-from': String(tokens.scale.from),
    '--motion-scale-press': String(tokens.scale.press),
    ...Object.fromEntries(Object.entries(tokens.blur).map(([k, v]) => [`--motion-blur-${k}`, px(v)])),
    '--motion-stagger': ms(tokens.stagger.step),
    '--motion-stagger-max': ms(tokens.stagger.max),
    '--motion-exit-ratio': String(tokens.exitRatio),
  };

  const timeVars = Object.keys(rootVars).filter((k) => k.startsWith('--motion-duration-'));
  const easeVars = Object.keys(rootVars).filter((k) => k.startsWith('--motion-ease-'));
  const themeVars: Record<string, string> = {
    ...Object.fromEntries(easeVars.map((k) => [`--ease-motion-${k.slice('--motion-ease-'.length)}`, `var(${k})`])),
    ...Object.fromEntries(timeVars.map((k) => [`--transition-duration-motion-${k.slice('--motion-duration-'.length)}`, speed(`var(${k})`)])),
    '--default-transition-duration': speed('var(--motion-duration-effects)'),
    '--default-transition-timing-function': 'var(--motion-ease-effects)',
  };

  const property = (name: string, syntax: string, inherits: boolean, initial?: string) =>
    render(`@property ${name}`, [`syntax: "${syntax}";`, `inherits: ${inherits};`, ...(initial ? [`initial-value: ${initial};`] : [])]);

  const levelNames = Object.keys(levels) as MotionLevel[];
  // In the base layer, so app CSS and utilities on the same element override tokens and levels.
  const base: Block = [
    [':root', ...decls(rootVars)],
    ['@supports not (transition-timing-function: linear(0, 1))', nest(':root', ...springs.map((n) => `${springEasingVar(n)}: var(${easingVar('decelerate')});`))],
    ['@media (prefers-reduced-motion: reduce)', nest(':root', '--motion-movement: 0;')],
    ...levelNames.map((level) => [`[data-motion="${level}"]`, ...decls(motionLevelVars(level, levels))]),
    nest('[data-motion="reduced"]', '--motion-movement: 0;'),
    nest('[data-motion="full"]', '--motion-movement: 1;'),
  ];
  const sections = [
    '/* Generated by packages/theme/scripts/generate-motion.ts from packages/theme/src/motion. Do not edit by hand. */',
    ...globalKnobs.map((k) => property(k, '<number>', true, '1')),
    ...localVars().map((k) => property(k, '*', false)),
    render('@layer base', base),
    render('@theme inline', decls(themeVars)),
    ...keyframes,
    ...Object.entries(motionUtilities).map(([name, def]) => render(`@utility ${name}`, def.body)),
    ...caretBlink,
    ...shimmer,
    ...scrollFade,
    noScrollbar,
  ];
  return `${sections.join('\n\n')}\n`;
}
