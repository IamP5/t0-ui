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

const nest = (selector: string, ...body: Block): Block => [selector, ...body];
const decls = (vars: Record<string, string>) => Object.entries(vars).map(([k, v]) => `${k}: ${v};`);

/** Movement multiplier: the level's intensity, zeroed under reduced motion. */
const K = 'var(--motion-intensity) * var(--motion-movement)';
/** The scale an element starts a grow from. A level can make the movement larger than the element, and below 0 it would be mirrored. */
const shrunk = (from: string) => `max(0, 1 - (1 - ${from}) * ${K})`;
const speed = (t: string) => `calc(${t} * var(--motion-speed))`;
/** The time of a movement that has no fade in it. Under reduced motion it jumps. */
const moving = (t: string) => `calc(${t} * var(--motion-speed) * var(--motion-movement))`;
/** 1 while `factors` is above 0, else 0. A loop and a reveal have nothing to settle to when time stands still, so they ask this. */
const on = (factors: string) => `min(1, ${factors} * 100000)`;
/** The delay of an element in a stagger, from its place in the row, before the speed. */
const staggerDelay = (index: string) => `min(${index} * var(--motion-stagger) * var(--motion-movement), var(--motion-stagger-max))`;
/**
 * The delay of an element: the one the markup writes, the one its `motion-stagger` gives it, or the
 * one of its own `--motion-index`. Every utility that takes a delay reads the index, so a piece that
 * is no child of a `motion-stagger`, such as a letter inside a word, still waits its turn.
 */
const delay = speed(`var(--motion-delay, var(--_motion-stagger-delay, ${staggerDelay('var(--motion-index, 0)')}))`);
const exitOf = (enter: string) =>
  `var(--motion-exit-duration, min(var(--motion-duration-exit), calc(${enter} * var(--motion-exit-ratio))))`;
const exitEase = 'var(--motion-exit-ease, var(--motion-ease-exit))';

const spatialEnter = 'var(--motion-duration, var(--_motion-role-duration, var(--motion-duration-spatial)))';
const effectsEnter = 'var(--motion-duration, var(--motion-duration-effects))';
const morphEnter = 'var(--motion-duration, var(--motion-duration-morph))';
const morphEase = 'var(--motion-ease, var(--motion-ease-morph))';
const collapseEnter = 'var(--motion-duration, var(--motion-duration-collapse))';
const collapseEase = 'var(--motion-ease, var(--motion-ease-collapse))';

const fromOpacity = 'var(--_motion-opacity, calc(1 - var(--_motion-moves, 0) * (1 - var(--motion-movement))))';
const fromTransform =
  `translate(calc(var(--_motion-x, 0px) * ${K}), calc(var(--_motion-y, 0px) * ${K})) ` +
  `scale(${shrunk('var(--_motion-scale, 1)')})`;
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

/**
 * Which timing each transitioned property uses. Movement is spatial, size and shape are morph,
 * everything else is effects. Only motion-morph gives the morph slot a time: beside the other
 * drivers it is 0s, so a popup that takes a new width still takes it at once. `width` and `height`
 * also cover `inline-size` and `block-size`, which the browser resolves to them.
 */
const driverProps: readonly [property: string, timing: 'sp' | 'fx' | 'mo', delayed: boolean][] = [
  ['opacity', 'fx', true],
  ['transform', 'sp', true],
  ['filter', 'sp', true],
  ['scale', 'sp', false],
  ...['translate', 'rotate', 'width', 'height', 'grid-template-rows', 'grid-template-columns', 'clip-path', 'border-radius', 'stroke-dashoffset'].map(
    (p) => [p, 'mo', false] as [string, 'mo', boolean],
  ),
  ...['color', 'background-color', 'border-color', 'outline-color', 'text-decoration-color', 'fill', 'stroke', 'box-shadow'].map(
    (p) => [p, 'fx', false] as [string, 'fx', boolean],
  ),
];

/** A change that has to be there at once. It does not wait for its turn either. */
const instant = (...body: string[]) => nest('&[data-instant]', ...(body.length ? body : ['transition-duration: 0s;', 'transition-delay: 0s;']));

/**
 * The transition shared by motion-presence, motion-effects, motion-press and motion-morph. All four
 * emit the same text, so their order in the stylesheet never matters. They differ only in variables.
 *
 * Each also moves by a property of its own, so that they add up on one element: motion-presence
 * writes `transform`, motion-press `scale`, motion-follow and motion-roll `translate` and `rotate`,
 * and motion-shake adds to `translate`.
 */
const driver: Block = [
  ...enterTiming,
  `--_motion-in-delay: ${delay};`,
  `transition-property: ${driverProps.map(([p]) => p).join(', ')};`,
  `transition-duration: ${driverProps.map(([, t]) => (t === 'mo' ? 'var(--_motion-mo-t, 0s)' : speed(`var(--_motion-${t}-t)`))).join(', ')};`,
  `transition-timing-function: ${driverProps.map(([, t]) => (t === 'mo' ? 'var(--_motion-mo-e, linear)' : `var(--_motion-${t}-e)`)).join(', ')};`,
  `transition-delay: ${driverProps.map(([, , d]) => (d ? 'var(--_motion-in-delay)' : '0s')).join(', ')};`,
  nest('&:is([data-starting-style], [data-ending-style])', `opacity: ${fromOpacity};`, `transform: ${fromTransform};`),
  nest('&[data-ending-style]', ...exitTiming, '--_motion-in-delay: 0s;'),
  instant(),
];

/** The states in which ui-sdk, or `InView`, says that an element is not there yet or on its way out. */
const leaving = '&:is([data-ending-style], [data-closed], [data-unchecked])';
const absent = '&:is([data-starting-style], [data-ending-style], [data-closed], [data-unchecked], [data-reveal="pending"])';
/**
 * A utility that draws one shape property in and out, on morph timing. It writes the transition of
 * that property and of opacity, and no other. `shown` and `hidden` are the one declaration that
 * differs between there and not there. Under reduced motion the shape jumps, and `faded` is the
 * opacity of an element that is not there.
 */
const drawn = (property: string, { shape, shown, hidden, faded }: Record<'shape' | 'shown' | 'hidden' | 'faded', string>, ...more: Block[]): Block => [
  `--_motion-shape-t: ${morphEnter};`,
  `--_motion-shape-e: ${morphEase};`,
  `--_motion-fx-t: ${effectsEnter};`,
  `--_motion-in-delay: ${delay};`,
  shape,
  shown,
  `transition-property: ${property}, opacity;`,
  `transition-duration: ${moving('var(--_motion-shape-t)')}, ${speed('var(--_motion-fx-t)')};`,
  'transition-timing-function: var(--_motion-shape-e), var(--motion-ease-effects);',
  'transition-delay: var(--_motion-in-delay);',
  nest(
    leaving,
    `--_motion-shape-t: ${exitOf(morphEnter)};`,
    `--_motion-shape-e: ${exitEase};`,
    `--_motion-fx-t: ${exitOf(effectsEnter)};`,
    '--_motion-in-delay: 0s;',
  ),
  nest(absent, hidden, `opacity: ${faded};`),
  // An element that waits to come into view is gone at once, out of sight, so it draws in from
  // nothing however soon it is there. On paper it is all there.
  nest('&[data-reveal="pending"]', 'transition-duration: 0s;', 'transition-delay: 0s;', nest('@media print', shown, 'opacity: 1;')),
  ...more,
  instant(),
];

/** The look of the state of a motion-swap that is not shown. */
const swappedOut = [
  'visibility: hidden;',
  'opacity: 0;',
  `scale: ${shrunk('var(--motion-swap-scale, var(--motion-scale-from))')};`,
  `filter: blur(calc(var(--motion-blur-from, var(--motion-blur-sm)) * ${K}));`,
];

/**
 * A loop. Its length is 0s when it must not run, and an animation of 0s draws nothing. Its keyframes
 * also multiply by `--_motion-loop`, which is 0 then. Both are read on the element itself, so a
 * speed an ancestor sets inline counts.
 */
const loop = (name: string, duration: string, easing: string, factors: string, wait = ''): string[] => [
  `--_motion-loop: ${on(factors)};`,
  `animation: ${name} calc(var(--motion-duration, ${duration}) * ${factors}) ${easing}${wait} infinite;`,
];
const paused = nest('&[data-paused]', 'animation-play-state: paused;');

/** See the base layer below. The children of a swap and of a fold have no class by which it finds them. */
const FULL_STYLE = 'visibility: inherit;';

const slideAxes = (sx: number, sy: number) => [`--_motion-sx: ${sx};`, `--_motion-sy: ${sy};`];
const fixedAxes = (sx: number, sy: number) => [...slideAxes(sx, sy), '--_motion-travel: 1;'];
const exitTravel = 'var(--_motion-travel, var(--motion-exit-travel))';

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
  | 'motion-leave'
  | 'motion-morph'
  | 'motion-fold'
  | 'motion-wipe'
  | 'motion-draw'
  | 'motion-reveal'
  | 'motion-swap'
  | 'motion-swap-out'
  | 'motion-shake'
  | 'motion-pop'
  | 'motion-pulse'
  | 'motion-spin'
  | 'motion-marquee'
  | 'motion-roll'
  | 'motion-follow';

// What composes on one element: the drivers with each other, with motion-follow, and with one of the
// utilities that run an animation. The other utilities that write a transition (motion-fold, -wipe,
// -draw, -reveal, -roll, -swap, -collapse and -indicator) need an element with no driver on it.
// motion-collapse takes motion-fade beside it all the same: motion-fade only sets a variable.
export interface MotionUtilityDef {
  /** Per-instance variables this utility reads. Set them on the same element. */
  readonly knobs: readonly MotionVar[];
  readonly body: Block;
}

const timingKnobs: MotionVar[] = ['--motion-duration', '--motion-ease', '--motion-exit-duration', '--motion-exit-ease'];
const delayKnobs: MotionVar[] = ['--motion-delay', '--motion-index'];

export const motionUtilities: Readonly<Record<MotionUtility, MotionUtilityDef>> = {
  'motion-presence': { knobs: [...timingKnobs, ...delayKnobs], body: driver },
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
    knobs: ['--motion-slide-distance', '--motion-exit-travel'],
    body: [
      '--_motion-moves: 1;',
      '--_motion-d: calc(var(--motion-slide-distance, var(--motion-distance-md)) * var(--_motion-out, 1));',
      '--_motion-x: calc(var(--_motion-d) * var(--_motion-sx, 0));',
      '--_motion-y: calc(var(--_motion-d) * var(--_motion-sy, 1));',
      // A popup gives way by part of the distance it came in by. Two panels that trade places, and a
      // fixed direction, cover all of it: motion-slide-from-* writes the same 1.
      nest('&[data-ending-style]', `--_motion-out: ${exitTravel};`),
      nest('&[data-activation-direction]', '--_motion-travel: 1;'),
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
  'motion-slide-from-top': { knobs: [], body: fixedAxes(0, -1) },
  'motion-slide-from-bottom': { knobs: [], body: fixedAxes(0, 1) },
  'motion-slide-from-left': { knobs: [], body: fixedAxes(-1, 0) },
  'motion-slide-from-right': { knobs: [], body: fixedAxes(1, 0) },
  'motion-slide-from-start': { knobs: [], body: [...fixedAxes(-1, 0), nest('&:dir(rtl)', '--_motion-sx: 1;')] },
  'motion-slide-from-end': { knobs: [], body: [...fixedAxes(1, 0), nest('&:dir(rtl)', '--_motion-sx: -1;')] },
  'motion-blur': {
    knobs: ['--motion-blur-from'],
    body: [
      '--_motion-moves: 1;',
      '--_motion-blur: var(--motion-blur-from, var(--motion-blur-sm));',
      nest('&:is([data-starting-style], [data-ending-style])', `filter: ${fromBlur};`),
    ],
  },
  'motion-effects': {
    knobs: [...timingKnobs, ...delayKnobs, '--motion-fade-from'],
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
      // The opacity is for `motion-fade` beside it. It runs as long as the height and at an even
      // pace, so the edge has passed most of the text before the text is solid.
      `--_motion-c-t: ${collapseEnter};`,
      `--_motion-c-e: ${collapseEase};`,
      '--_motion-panel-height: var(--collapsible-panel-height, auto);',
      nest('&[data-slot="accordion-panel"]', '--_motion-panel-height: var(--accordion-panel-height, auto);'),
      'overflow: clip;',
      'height: var(--motion-collapse-height, var(--_motion-panel-height));',
      'transition-property: height, opacity;',
      `transition-duration: ${moving('var(--_motion-c-t)')}, ${speed('var(--_motion-c-t)')};`,
      'transition-timing-function: var(--_motion-c-e), var(--motion-ease-linear);',
      // Under reduced motion the height jumps and the panel fades in instead.
      nest('&:is([data-starting-style], [data-ending-style])', 'height: 0;', 'opacity: var(--_motion-opacity, var(--motion-movement));'),
      nest(
        '&[data-ending-style]',
        `--_motion-c-t: ${exitOf(collapseEnter)};`,
        `--_motion-c-e: ${exitEase};`,
        'transition-timing-function: var(--_motion-c-e), var(--motion-ease-effects);',
      ),
      // One panel of an accordion closes as another opens. On one curve the two heights add up, so
      // what is below them moves straight to its place. The one that opens is measured
      // first and starts a frame later, so the one that closes waits for it.
      nest(
        '&[data-slot="accordion-panel"][data-ending-style]',
        `--_motion-c-t: var(--motion-exit-duration, ${collapseEnter});`,
        `--_motion-c-e: var(--motion-exit-ease, ${collapseEase});`,
        `transition-delay: calc(16ms * ${on('var(--motion-speed)')});`,
      ),
    ],
  },
  'motion-press': {
    knobs: ['--motion-duration', '--motion-ease', '--motion-press-scale'],
    body: [
      ...driver,
      nest(
        // A trigger that opens a popup keeps its size: ui-sdk places the popup from the box of the
        // trigger, and a press would shrink that box. Every such trigger has aria-haspopup, the
        // popover's and the dialog's too. A tooltip's and a hover card's has none, and does scale.
        '&:active:not(:disabled, [data-disabled], [aria-disabled="true"], [aria-haspopup])',
        '--_motion-role-duration: var(--motion-duration-press);',
        '--_motion-role-ease: var(--motion-ease-press);',
        `scale: ${shrunk('var(--motion-press-scale, var(--motion-scale-press))')};`,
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
      // Morph timing: the indicator also changes its size, and it runs to the end of a track or of a
      // joined group, where a spring that passes its target would draw it outside the box.
      `--_motion-sp-t: ${morphEnter};`,
      `--_motion-sp-e: ${morphEase};`,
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
      `transition-duration: ${moving('var(--_motion-sp-t)')};`,
      'transition-timing-function: var(--_motion-sp-e);',
      nest('&:not([data-visible])', 'visibility: hidden;'),
      nest('&[data-activation-direction="none"]', 'transition-duration: 0s;'),
    ],
  },
  'motion-stagger': {
    knobs: ['--motion-stagger', '--motion-stagger-max', '--motion-index'],
    body: [
      // An index the markup writes counts in every browser. Where the browser can count siblings
      // itself the markup needs none. Elsewhere a child with no index does not wait, and the rest of
      // its motion still runs: an unknown function would take the whole animation with it.
      nest('& > *', `--_motion-stagger-delay: ${staggerDelay('var(--motion-index, 0)')};`),
      nest(
        '@supports (z-index: sibling-index())',
        nest('& > *', `--_motion-stagger-delay: ${staggerDelay('(var(--motion-index, sibling-index() - 1))')};`),
      ),
    ],
  },
  'motion-enter': {
    knobs: [...timingKnobs.slice(0, 2), ...delayKnobs],
    body: [
      ...enterTiming,
      `--_motion-in-delay: ${delay};`,
      `animation: motion-enter-fade ${speed('var(--_motion-fx-t)')} var(--_motion-fx-e) var(--_motion-in-delay) both, ` +
        `motion-enter-move ${speed('var(--_motion-sp-t)')} var(--_motion-sp-e) var(--_motion-in-delay) both;`,
    ],
  },
  'motion-leave': {
    knobs: timingKnobs,
    body: [
      ...exitTiming,
      `--_motion-out: ${exitTravel};`,
      `animation: motion-leave-fade ${speed('var(--_motion-fx-t)')} var(--_motion-fx-e) both, ` +
        `motion-leave-move ${speed('var(--_motion-sp-t)')} var(--_motion-sp-e) both;`,
    ],
  },
  'motion-morph': {
    knobs: [...timingKnobs, ...delayKnobs],
    body: [
      // Already times the speed and the movement, so the driver can write the slot in few bytes.
      `--_motion-mo-t: ${moving(morphEnter)};`,
      `--_motion-mo-e: ${morphEase};`,
      nest('&[data-ending-style]', `--_motion-mo-t: ${moving(exitOf(morphEnter))};`, `--_motion-mo-e: ${exitEase};`),
      ...driver,
    ],
  },
  'motion-fold': {
    knobs: timingKnobs,
    body: [
      // For a part whose height nothing measures. It folds its one child by a grid row while the
      // element has no data-open. The plain rule is the closed state, so it has the exit timing.
      `--_motion-c-t: ${exitOf(collapseEnter)};`,
      `--_motion-c-e: ${exitEase};`,
      `--_motion-fold-t: ${moving('var(--_motion-c-t)')};`,
      'display: grid;',
      'grid-template-rows: 0fr;',
      'transition-property: grid-template-rows;',
      'transition-duration: var(--_motion-fold-t);',
      'transition-timing-function: var(--_motion-c-e);',
      nest(':where(&) > *', FULL_STYLE, 'min-width: 0;', 'min-height: 0;', 'overflow: clip;', `transition: opacity ${speed('var(--motion-duration-effects)')} var(--motion-ease-effects);`),
      nest('&[data-open]', `--_motion-c-t: ${collapseEnter};`, `--_motion-c-e: ${collapseEase};`, 'grid-template-rows: 1fr;'),
      // Hidden once the fold is shut, so what is inside leaves the tab order and the screen reader.
      // The time is a variable of the parent that no child inherits by itself, so the child asks.
      // Under reduced motion the fold jumps, and the child fades in.
      nest(
        '&:not([data-open]) > *',
        '--_motion-fold-t: inherit;',
        'visibility: hidden;',
        'opacity: var(--motion-movement);',
        'transition: visibility 0s linear var(--_motion-fold-t);',
      ),
      instant('--_motion-c-t: 0s;'),
    ],
  },
  'motion-wipe': {
    knobs: [...timingKnobs, ...delayKnobs, '--motion-wipe-amount'],
    body: drawn(
      'clip-path',
      {
        shape: 'clip-path: inset(0 var(--_motion-wipe) 0 0);',
        shown: '--_motion-wipe: calc((1 - var(--motion-wipe-amount, 1)) * 100%);',
        hidden: '--_motion-wipe: 100%;',
        faded: 'var(--motion-movement)',
      },
      nest('&:dir(rtl)', 'clip-path: inset(0 0 0 var(--_motion-wipe));'),
    ),
  },
  'motion-draw': {
    knobs: [...timingKnobs, ...delayKnobs, '--motion-draw-amount'],
    body: drawn(
      'stroke-dashoffset',
      // The gap is longer than the path, so the next dash never shows at its end. A round cap would
      // leave a dot at the start of a path that is not drawn, so that path is also transparent.
      {
        shape: 'stroke-dasharray: 1 2;',
        shown: 'stroke-dashoffset: calc((1 - var(--motion-draw-amount, 1)) * 1px);',
        hidden: 'stroke-dashoffset: 1px;',
        faded: '0',
      },
    ),
  },
  'motion-reveal': {
    knobs: ['--motion-duration', '--motion-ease', ...delayKnobs, '--motion-reveal-distance'],
    body: [
      ...enterTiming,
      'transition-property: opacity, translate;',
      `transition-duration: ${speed('var(--_motion-fx-t)')}, ${speed('var(--_motion-sp-t)')};`,
      'transition-timing-function: var(--_motion-fx-e), var(--_motion-sp-e);',
      `transition-delay: ${delay};`,
      // Where time stands still nothing would bring the element back, so it is never hidden: at the
      // level none, under an inline speed of 0, and on paper.
      nest(
        '&[data-reveal="pending"]',
        `--_motion-pending: ${on('var(--motion-speed)')};`,
        'opacity: calc(1 - var(--_motion-pending));',
        `translate: 0 calc(var(--motion-reveal-distance, var(--motion-distance-lg)) * ${K} * var(--_motion-pending));`,
        'transition-duration: 0s;',
        'transition-delay: 0s;',
        nest('@media print', 'opacity: 1;', 'translate: none;'),
      ),
      instant(),
    ],
  },
  'motion-swap': {
    knobs: ['--motion-duration', '--motion-ease'],
    body: [
      ...enterTiming,
      'display: inline-grid;',
      'place-items: center;',
      nest(':where(&) > *', FULL_STYLE),
      nest(
        '& > *',
        ...['sp-t', 'sp-e', 'fx-t', 'fx-e'].map((name) => `--_motion-${name}: inherit;`),
        'grid-area: 1 / 1;',
        'transition-property: opacity, visibility, scale, filter;',
        `transition-duration: ${['fx', 'fx', 'sp', 'sp'].map((t) => speed(`var(--_motion-${t}-t)`)).join(', ')};`,
        `transition-timing-function: ${['fx', 'fx', 'sp', 'sp'].map((t) => `var(--_motion-${t}-e)`).join(', ')};`,
      ),
      nest('& > :is([inert], [data-swap="out"])', ...swappedOut),
      nest('&[data-instant] > *', 'transition-duration: 0s;'),
    ],
  },
  // The state of a motion-swap that is not shown, for a variant: `dark:motion-swap-out`.
  'motion-swap-out': { knobs: ['--motion-swap-scale', '--motion-blur-from'], body: swappedOut },
  'motion-shake': {
    knobs: ['--motion-duration', '--motion-ease', '--motion-shake-distance'],
    body: [
      `--_motion-shake: calc(var(--motion-shake-distance, var(--motion-distance-sm)) * ${K});`,
      `animation: motion-shake ${speed('var(--motion-duration, var(--motion-duration-slower))')} var(--motion-ease, var(--motion-ease-in-out));`,
      'animation-composition: add;',
    ],
  },
  'motion-pop': {
    knobs: ['--motion-duration', '--motion-ease', ...delayKnobs, '--motion-pop-from'],
    body: [
      ...enterTiming.slice(0, 2),
      `--_motion-pop: ${shrunk('var(--motion-pop-from, var(--motion-scale-pop))')};`,
      `animation: motion-pop ${speed('var(--_motion-sp-t)')} var(--_motion-sp-e) ${delay} backwards;`,
    ],
  },
  'motion-pulse': {
    knobs: ['--motion-duration', ...delayKnobs, '--motion-pulse-from'],
    body: [
      ...loop('motion-pulse', 'var(--motion-loop-duration)', 'var(--motion-ease-in-out)', 'var(--motion-speed) * var(--motion-movement)', ` ${delay}`),
      paused,
    ],
  },
  'motion-spin': {
    // A spinner says that work goes on, so it turns under reduced motion too. One turn takes 1s, as
    // Tailwind's animate-spin.
    knobs: ['--motion-duration'],
    body: [...loop('motion-spin', 'var(--motion-loop-duration) / 1.5', 'linear', 'var(--motion-speed)'), paused],
  },
  'motion-marquee': {
    knobs: ['--motion-duration', '--motion-marquee-distance'],
    body: [
      // The track holds its content twice, so half of it is one round.
      '--_motion-travel-x: calc(var(--motion-marquee-distance, 50%) * -1);',
      '--_motion-travel-y: 0px;',
      ...loop('motion-marquee', 'var(--motion-loop-duration) * 20', 'linear', 'var(--motion-speed) * var(--motion-movement)'),
      nest('&:dir(rtl)', '--_motion-travel-x: var(--motion-marquee-distance, 50%);'),
      nest(
        '&[data-orientation="vertical"]',
        '--_motion-travel-x: 0px;',
        '--_motion-travel-y: calc(var(--motion-marquee-distance, 50%) * -1);',
      ),
      paused,
    ],
  },
  'motion-roll': {
    knobs: ['--motion-duration', '--motion-ease', ...delayKnobs, '--motion-roll-index', '--motion-roll-count'],
    body: [
      // A column of equal rows that shows one of them. Morph timing, because a digit that overshoots
      // shows its neighbour.
      'translate: 0 calc(var(--motion-roll-index, 0) / var(--motion-roll-count, 10) * -100%);',
      'transition-property: translate;',
      `transition-duration: ${moving(morphEnter)};`,
      `transition-timing-function: ${morphEase};`,
      `transition-delay: ${delay};`,
      instant(),
    ],
  },
  'motion-follow': {
    knobs: ['--motion-duration', '--motion-ease', '--motion-x', '--motion-y', '--motion-rotate'],
    body: [
      'translate: var(--motion-x, 0px) var(--motion-y, 0px);',
      'rotate: var(--motion-rotate, 0deg);',
      // The slot of the driver for translate and rotate. Tailwind writes a driver after this utility,
      // so beside motion-press the driver's transition holds, and this time reaches it.
      `--_motion-mo-t: ${moving('var(--motion-duration, var(--motion-duration-spatial))')};`,
      '--_motion-mo-e: var(--motion-ease, var(--motion-ease-spatial));',
      'transition-property: translate, rotate;',
      'transition-duration: var(--_motion-mo-t);',
      'transition-timing-function: var(--_motion-mo-e);',
      // While a pointer holds it, or a script moves it every frame, a transition would lag behind.
      nest('&:is([data-dragging], [data-settling], [data-instant])', '--_motion-mo-t: 0s;'),
    ],
  },
};

const keyframes = [
  render('@keyframes motion-enter-fade', [nest('from', `opacity: ${fromOpacity};`)]),
  render('@keyframes motion-enter-move', [nest('from', `transform: ${fromTransform};`, `filter: ${fromBlur};`)]),
  render('@keyframes motion-leave-fade', [nest('to', `opacity: ${fromOpacity};`)]),
  render('@keyframes motion-leave-move', [nest('to', `transform: ${fromTransform};`, `filter: ${fromBlur};`)]),
  render('@keyframes motion-shake', [
    nest('20%, 60%', 'translate: calc(var(--_motion-shake) * -1);'),
    nest('40%, 80%', 'translate: var(--_motion-shake);'),
  ]),
  render('@keyframes motion-pop', [nest('from', 'scale: var(--_motion-pop);')]),
  render('@keyframes motion-pulse', [nest('50%', 'opacity: calc(1 - (1 - var(--motion-pulse-from, 0.5)) * var(--_motion-loop));')]),
  render('@keyframes motion-spin', [nest('to', 'rotate: calc(360deg * var(--_motion-loop));')]),
  render('@keyframes motion-marquee', [
    nest('to', 'translate: calc(var(--_motion-travel-x) * var(--_motion-loop)) calc(var(--_motion-travel-y) * var(--_motion-loop));'),
  ]),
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

/** Knobs that are tokens: an ancestor may set them, so they inherit. */
const inheritedKnobs = ['--motion-stagger', '--motion-stagger-max', '--motion-exit-travel'];

/** Every variable a utility sets or reads per element. None of them inherit. */
function localVars(): string[] {
  const names = new Set<string>();
  for (const def of Object.values(motionUtilities)) {
    def.knobs.forEach((k) => names.add(k));
    JSON.stringify(def.body).replace(/--_motion-[a-z-]+/g, (m) => (names.add(m), m));
  }
  inheritedKnobs.forEach((k) => names.delete(k));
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
  if (!(t.scale.pop > 0 && t.scale.pop <= 1)) fail('scale.pop', t.scale.pop);
  if (!(t.exitTravel >= 0 && t.exitTravel <= 1)) fail('exitTravel', t.exitTravel);
  positive('hold', t.hold);
  positive('loop', t.loop);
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
    ...motionLevelVars('default', levels, tokens),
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
    '--motion-scale-pop': String(tokens.scale.pop),
    ...Object.fromEntries(Object.entries(tokens.blur).map(([k, v]) => [`--motion-blur-${k}`, px(v)])),
    '--motion-stagger': ms(tokens.stagger.step),
    '--motion-stagger-max': ms(tokens.stagger.max),
    '--motion-exit-ratio': String(tokens.exitRatio),
    '--motion-exit-travel': String(tokens.exitTravel),
    '--motion-hold-duration': ms(tokens.hold),
    '--motion-loop-duration': ms(tokens.loop),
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
    ...levelNames.map((level) => [`[data-motion="${level}"]`, ...decls(motionLevelVars(level, levels, tokens))]),
    nest('[data-motion="reduced"]', '--motion-movement: 0;'),
    nest('[data-motion="full"]', '--motion-movement: 1;'),
    // While a color that an element inherits changes, WebKit gives the element the new color by a short
    // way, which draws an animation at its start and starts a transition again on every frame. It takes
    // the long way for an element that says where its visibility comes from. `inherit` is what it
    // already had. motion-swap and motion-fold write the same for the children that they move.
    nest(':where([class*="motion-"])', FULL_STYLE),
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
