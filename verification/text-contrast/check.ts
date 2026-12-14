// Checks that every text color a registry part draws reaches WCAG AA (4.5:1) on the surface
// under it, for every built-in palette in light and dark, in every state its classes describe.
// How to read and maintain it: .claude/skills/verify-text-contrast/SKILL.md.
//
//   pnpm exec tsx verification/text-contrast/check.ts                  compare with findings/nova/*.json
//   pnpm exec tsx verification/text-contrast/check.ts --style <style>  the tree of another style, against
//                                                                      findings/<style>/*.json
//   pnpm exec tsx verification/text-contrast/check.ts --style all      every style, one after the other
//   pnpm exec tsx verification/text-contrast/check.ts --only <name>    one component's fragment
//   pnpm exec tsx verification/text-contrast/check.ts --pairs          also list every pair measured
//   pnpm exec tsx verification/text-contrast/check.ts --menu-accent bold
//                                                                      measure every palette with the bold
//                                                                      menu accent, against the same findings
//   pnpm exec tsx verification/text-contrast/check.ts --record         rewrite findings/<style>/*.json
//   pnpm exec tsx verification/text-contrast/check.ts --record --only <name>
//                                                                      rewrite findings/<style>/<name>.json
//   pnpm exec tsx verification/text-contrast/check.ts --prove          apply every recorded mutation
//                                                                      in memory; each must be caught
//
// A component is written once and drawn in eight styles (scripts/styles.ts), and each style gives
// its `cn-*` names other colors. The check reads one tree of projects/registry/styles at a time.
// The models, their mutations and their `confirmed` fingerprints are written against the nova
// tree, the one the docs draw. Another style is held to the same models, and `--prove` breaks its
// style file instead: see `proveStyle`.
//
// Exit 0: the pairs below 4.5:1 are exactly the recorded ones. Exit 1: they differ, or `--prove`
// met a mutation the check did not catch. Exit 2: the check no longer describes the sources.
// With `--style all`, the worst of the eight.
import { ensureTrees, moved, readStyleMap, styledSource } from '../../scripts/style-trees';
import {
  DOCS_STYLE,
  STYLES,
  isStyle,
  styleCssPath,
  treeUiDir,
  type StyleName,
} from '../../scripts/styles';
import { SOURCE_UI_DIR } from '../ui-dir';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as importedEngine from '../../packages/theme/src';
import type { ColorToken, ThemeMode } from '../../packages/theme/src';
import {
  BLACK,
  WHITE,
  contrast,
  mixOklab,
  mixOklch,
  over,
  parseChannel,
  parseOklch,
  relativeOklch,
  toRgb,
  withAlpha,
  type Lab,
  type Rgb,
} from './color';
import { checkCascade, loadCascade, type Cascade } from './cascade';
import { loadEngine, type Engine } from './engine';
import {
  ENGINE_CONFIRMED,
  ENGINE_FILES,
  ENGINE_MUTATIONS,
  FINDINGS_DIR,
  READER_MUTATIONS,
  caseOwner,
  loadFragments,
  pairsNamed,
  type Container,
  type Fragment,
  type Mutation,
  type Part,
} from './model';
import {
  alternatives,
  colorClasses,
  colorLiterals,
  hostAxes,
  mentions,
  newReading,
  readComponentFile,
  readFromDisk,
  splitVariants,
  type ColorClass,
  type ComponentFile,
  type Paint,
  type SourceReader,
} from './source';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
/** The style whose tree the check reads. One process reads one style at a time: `useStyle` moves it. */
let STYLE: StyleName = DOCS_STYLE;
/**
 * What every measured palette has beside its base color and its accent. The charts are the
 * accent's, as they were before a preset had a chart color. `--menu-accent bold` measures the
 * bold menu accent, which draws `accent` as `primary` (compileTheme): the run compares with the
 * findings of the subtle one, so it reports the pairs that only the bold accent brings below AA.
 */
let MEASURED: { readonly menuAccent?: 'subtle' | 'bold' } = {};
let UI_DIR = join(REPO, treeUiDir(STYLE));
export function useStyle(style: StyleName): void {
  STYLE = style;
  UI_DIR = join(REPO, treeUiDir(style));
}
/** The models are written against this style's tree: their mutations and fingerprints are its text. */
const isReference = () => STYLE === DOCS_STYLE;
const THEME_DIR = join(REPO, 'packages/theme/src');
const MODES: readonly ThemeMode[] = ['light', 'dark'];
/** WCAG AA for text. The check's own number: the engine's MIN_TEXT_CONTRAST is code under test. */
const AA = 4.5;

const short = (path: string) => relative(UI_DIR, path);
const inUi = (path: string) => !relative(UI_DIR, path).startsWith('..');
const fragmentPath = (name: string) => `verification/text-contrast/model/${name}.ts`;
const findingsDir = () => join(FINDINGS_DIR, STYLE);
const findingsPath = (name: string) => join(findingsDir(), `${name}.json`);
/** The findings of the style in hand, as a path from the repo root. */
const findingsShown = (name?: string) =>
  `verification/text-contrast/findings/${STYLE}/${name === undefined ? '' : `${name}.json`}`;

interface Choice {
  readonly label: string;
  readonly raw: string;
  readonly colors: readonly ColorClass[];
}

// ---- Tailwind variants -------------------------------------------------------------------

/**
 * `selection:` colors the part's `::selection` and that of everything inside it. It is not a
 * state of the part: its background lies under selected text only, and its text color is the
 * color of selected text only.
 */
const SELECTION = 'selection';
/** Variants that move a class onto a descendant or pseudo-element. */
const targets = (variant: string) =>
  ['*', '**', 'file', 'placeholder', 'before', 'after', SELECTION].includes(variant) ||
  /^\[&[_>+~]/.test(variant);
/** Text a person cannot select, so no `selection:` background is ever drawn under it. */
const neverSelected = (target: string) => ['placeholder', 'file'].includes(target.split(':')[0]!);
/**
 * A variant that holds only while the part is disabled, such as `disabled:` or
 * `group-data-disabled/field:`. One that negates the condition holds while the part is enabled:
 * `not-…`, `:not(…)` in a selector, and `disabled=false`. A form that is not plainly the first
 * kind is a state like any other, so it is measured.
 */
const whileDisabled = (variant: string) =>
  variant.includes('disabled') &&
  !/(^|[-:[(])not-/.test(variant) &&
  !variant.includes(':not(') &&
  !/disabled=["']?false/.test(variant);
/** Disabled controls are exempt from WCAG contrast, so their classes never apply here. */
const exempt = (cls: ColorClass) => cls.variants.some(whileDisabled);
const isIcon = (target: string) => /svg|icon/.test(target);

/**
 * A class a parent writes for a child it names. By `data-slot`: `*:data-[slot=x]:bg-…`, or
 * `[&>[data-slot=x]:hover]:bg-…` with pseudo-classes after the slot. By element:
 * `*:[button]:bg-…`, which Tailwind compiles to `:is(.parent > *):is(button)`.
 */
interface ChildSelector {
  readonly by: 'slot' | 'element';
  /** The child's `data-slot`, or its element name. */
  readonly name: string;
  /** The variants before the selector, which are states of the parent. */
  readonly pre: readonly string[];
  /** The pseudo-classes after the slot, such as `:is(button,a):hover`. A state of the child. */
  readonly cond: string;
  /** The variants after the slot of a `*:data-[slot=x]:hover:` class. States of the child, as its own `hover:` is. */
  readonly post: readonly string[];
  /** `**:data-[slot=x]:`: the class is for a part with that slot at any depth inside this one. */
  readonly deep: boolean;
}

/** A class that names a child in a form the check does not place. The caller must report it. */
interface Unread {
  /** What is wrong, to follow the class in a message. */
  readonly unread: string;
}

const STAR_SLOT = /^data-\[slot=([\w-]+)\]$/;
const CHILD_SLOT = /^\[&>\[data-slot=([\w-]+)\]((?::[\w-]+(?:\([^()[\]]*\))?)*)\]$/;
const STAR_ELEMENT = /^\[([a-z][a-z0-9]*)\]$/;

/** How `cls` names a child, whatever the other classes of the part do. */
function childSelector(cls: ColorClass): ChildSelector | Unread | undefined {
  const at = cls.variants.findIndex(targets);
  if (at === -1) return undefined;
  const rest = cls.variants.slice(at);
  // An icon is not text. The caller lists it as not measured.
  if (isIcon(rest.join(':'))) return undefined;
  const pre = cls.variants.slice(0, at);
  // `*:data-[slot=x]:` names a child and `**:data-[slot=x]:` a part at any depth. The variants
  // after the slot are states of that part, so none of them may name yet another element.
  const star =
    rest.length >= 2 && (rest[0] === '*' || rest[0] === '**') && !rest.slice(2).some(targets)
      ? STAR_SLOT.exec(rest[1]!)
      : null;
  if (star)
    return {
      by: 'slot',
      name: star[1]!,
      pre,
      cond: '',
      post: rest.slice(2),
      deep: rest[0] === '**',
    };
  const child = rest.length === 1 ? CHILD_SLOT.exec(rest[0]!) : null;
  if (child) return { by: 'slot', name: child[1]!, pre, cond: child[2]!, post: [], deep: false };
  const element = rest.length === 2 && rest[0] === '*' ? STAR_ELEMENT.exec(rest[1]!) : null;
  if (element) return { by: 'element', name: element[1]!, pre, cond: '', post: [], deep: false };
  return /data-slot|data-\[slot/.test(rest.join(':'))
    ? {
        unread:
          'names a part by its data-slot in a form the check does not place. It reads *:data-[slot=x]: and **:data-[slot=x]:, with states of that part after the slot, and [&>[data-slot=x]]:, with pseudo-classes after the slot.',
      }
    : undefined;
}

/**
 * The classes of one part that color a child it names, with how each names it.
 *
 * A class that names children by element is one of them only when the part gives those children
 * a background, which changes the surface under their text. The part's text colors for the same
 * children then go with it. With no such background, `*:[a]:text-…` stays a text color of the
 * part's own content, measured on the part's surface.
 */
function childSelectors(colors: readonly ColorClass[]): Map<ColorClass, ChildSelector | Unread> {
  const read = new Map<ColorClass, ChildSelector | Unread>();
  for (const cls of colors) {
    const selector = childSelector(cls);
    if (selector) read.set(cls, selector);
  }
  const byElement = (selector: ChildSelector | Unread): selector is ChildSelector =>
    !('unread' in selector) && selector.by === 'element';
  const filled = new Set<string>();
  for (const [cls, selector] of read)
    if (byElement(selector) && cls.property === 'bg' && !exempt(cls)) filled.add(selector.name);
  for (const [cls, selector] of read)
    if (byElement(selector) && !filled.has(selector.name)) read.delete(cls);
  // Any other class for those children would be measured on the part's surface, not on theirs.
  for (const cls of colors) {
    const at = cls.variants.findIndex(targets);
    if (read.has(cls) || at === -1 || exempt(cls)) continue;
    const target = cls.variants.slice(at).join(':');
    const tag = [...filled].find((name) =>
      new RegExp(`(^|[^\\w-])${name}($|[^\\w-])`).test(target),
    );
    if (tag !== undefined)
      read.set(cls, {
        unread: `names the <${tag}> children of the part in a form the check does not place, and the part gives those children a background. It reads *:[${tag}]: with no variant after it. Write the class in that form, or put it on the child.`,
      });
  }
  return read;
}

/** A class the part above writes for this part, with how it names it. */
interface Given {
  readonly cls: ColorClass;
  readonly selector: ChildSelector;
  /** Where the part that writes the class is in the chain. A `**:` class comes from any part above. */
  readonly from: number;
}

interface Chosen {
  readonly part: Part;
  /** The part's `data-slot`: the fragment's `slot`, or the one its own `host` sets. */
  readonly slot: string | undefined;
  readonly choice: Choice;
  readonly under: readonly { readonly when: string; readonly choice: Choice }[];
  /** `data-<axis>` values the host writes from the cva variant picked, such as variant -> ghost. */
  readonly axes: ReadonlyMap<string, string>;
  /** Color classes the part above writes for this part's `data-slot` or element. */
  readonly given: readonly Given[];
  /** The classes this part writes for a child it names. */
  readonly handed: ReadonlyMap<ColorClass, ChildSelector | Unread>;
}

// ---- Pseudo-elements ---------------------------------------------------------------------

/**
 * Utilities a `::before` or `::after` can carry and stay a hairline beside the text: a size of
 * one pixel, flex sizing, margins that are not negative, a radius and a color.
 */
const LINE_UTILITY =
  /^(h-px|w-px|min-[wh]-0|flex-(1|auto|none)|grow|grow-0|shrink|shrink-0|self-(auto|start|end|center|stretch)|m[trblxyse]?-(\d+(\.\d+)?|px|auto)|rounded(-[a-z]+)?|bg-.+)$/;

/**
 * Whether the `::before` or `::after` that a class colors is a line beside the text and not a
 * surface under it: the part is a flex container, so the pseudo-element is a flex item in flow,
 * it is one pixel thick, and no class on it can move or stretch it over the text. Returns why not
 * when that cannot be decided from the classes in `raw`.
 */
function besideText(pseudo: string, raw: string): { readonly beside: true } | string {
  const plain = raw
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => c.replace(/^!|!$/g, ''));
  if (!plain.includes('flex') && !plain.includes('inline-flex'))
    return 'the part is not a flex container, so the pseudo-element is not a flex item beside the text';
  const on = plain
    .map((c) => splitVariants(c))
    .filter((parts) => parts.slice(0, -1).includes(pseudo));
  const misplaced = on.find((parts) => parts.at(-2) !== pseudo);
  if (misplaced) return `${misplaced.join(':')} has a variant after ${pseudo}:`;
  const unknown = on.find((parts) => !LINE_UTILITY.test(parts.at(-1)!));
  if (unknown) return `${unknown.join(':')} may move or stretch it over the text`;
  if (!on.some((parts) => ['h-px', 'w-px'].includes(parts.at(-1)!)))
    return `it has no ${pseudo}:h-px or ${pseudo}:w-px, so it is not a hairline`;
  return { beside: true };
}

const STRIP_THICKNESS: Readonly<Record<string, number>> = { px: 1, '0.5': 2, '1': 4 };

/**
 * Whether the `::before` or `::after` that a class colors is a strip along one edge of the part,
 * inside its padding, so no text lies on it: sera's Alert draws its accent that way, with
 * `after:absolute after:-inset-y-px after:-start-px after:w-0.5`. The part is positioned, the
 * strip is `absolute`, it spans one axis, it starts at or one pixel outside one edge of the other
 * axis, it is at most 4px thick, and the part's padding on that side is at least as wide. Returns
 * why not when the classes in `raw` do not decide that.
 */
function edgeStrip(pseudo: string, raw: string): { readonly strip: true } | string {
  const plain = raw
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => c.replace(/^!|!$/g, ''));
  const on = plain
    .map((c) => splitVariants(c))
    .filter((parts) => parts.slice(0, -1).includes(pseudo));
  const misplaced = on.find((parts) => parts.at(-2) !== pseudo || parts.length !== 2);
  if (misplaced) return `${misplaced.join(':')} has another variant than ${pseudo}:`;
  const own = on.map((parts) => parts.at(-1)!);
  if (!own.includes('absolute') || !plain.some((c) => POSITIONED.includes(c)))
    return 'it is not an absolute box of a positioned part';
  for (const [span, edges, size, pads] of [
    [
      /^-?inset-y-(0|px)$/,
      /^-?(start|left|end|right)-(0|px)$/,
      /^w-(px|0\.5|1)$/,
      /^p[xsel]?-(\d+(\.\d+)?)$/,
    ],
    [/^-?inset-x-(0|px)$/, /^-?(top|bottom)-(0|px)$/, /^h-(px|0\.5|1)$/, /^p[ytb]?-(\d+(\.\d+)?)$/],
  ] as const) {
    const thickness = own.map((c) => size.exec(c)?.[1]).find((value) => value !== undefined);
    const edge = own.filter((c) => edges.test(c));
    if (!own.some((c) => span.test(c)) || edge.length !== 1 || thickness === undefined) continue;
    // `start-px` puts it one pixel inside the edge, which the padding must also hold.
    const inward = edge[0]!.startsWith('-') || edge[0]!.endsWith('-0') ? 0 : 1;
    const other = own.find(
      (c) =>
        c !== 'absolute' &&
        !span.test(c) &&
        !edges.test(c) &&
        !size.test(c) &&
        !/^(rounded(-[a-z0-9]+)?|bg-.+)$/.test(c),
    );
    if (other !== undefined) return `${pseudo}:${other} may move or stretch it over the text`;
    const padding = Math.min(
      ...plain
        .map((c) => pads.exec(c)?.[1])
        .filter((value) => value !== undefined)
        .map((value) => Number(value) * 4),
    );
    if (!(padding >= STRIP_THICKNESS[thickness]! + inward))
      return `the part has no padding class that keeps its text clear of a strip ${STRIP_THICKNESS[thickness]! + inward}px deep`;
    return { strip: true };
  }
  return 'it is not a strip along one edge: it needs a span (inset-y-0), one edge (start-0) and a thickness of at most 4px (w-1), or the same across';
}

/**
 * Utilities a `::before` or `::after` can carry and be a surface the check places: `absolute`,
 * insets that are not negative, a size, a z-index and a radius. None of them moves it out of a
 * positioned part or lets what is under it show through, as an opacity or a blend mode would.
 */
const SURFACE_UTILITY =
  /^(absolute|(inset(-[xy])?|top|right|bottom|left|start|end)-(\d+(\.\d+)?|px)|(w|h|size)-(\d+(\.\d+)?|px|full)|-?z-\d+|z-auto|rounded(-[a-z]+)?)$/;
const POSITIONED = ['relative', 'absolute', 'fixed', 'sticky'];

/**
 * Whether the `::before` or `::after` that a class colors is a box inside the part that the
 * part's text may lie on: it is `absolute`, the part is positioned, so the part is its containing
 * block, and every other class on it is in `SURFACE_UTILITY` or is one of `colors`, the color
 * classes the reader measures. Returns why not when the classes in `raw` do not decide that. The
 * caller asks for an opaque color, so the text on it is on that color or hidden by it.
 */
function surfaceOfPart(
  pseudo: string,
  raw: string,
  colors: readonly ColorClass[],
): { readonly surface: true } | string {
  const strip = (c: string) => c.replace(/^!|!$/g, '');
  const plain = raw.split(/\s+/).filter(Boolean).map(strip);
  const on = plain
    .map((c) => splitVariants(c))
    .filter((parts) => parts.slice(0, -1).includes(pseudo));
  const misplaced = on.find((parts) => parts.at(-2) !== pseudo);
  if (misplaced) return `${misplaced.join(':')} has a variant after ${pseudo}:`;
  const read = new Set(colors.map((c) => strip(c.raw)));
  const unknown = on.find(
    (parts) => !SURFACE_UTILITY.test(parts.at(-1)!) && !read.has(parts.join(':')),
  );
  if (unknown)
    return `${unknown.join(':')} may move it out of the part or let what is under it show through`;
  if (!on.some((parts) => parts.at(-1) === 'absolute'))
    return `it has no ${pseudo}:absolute, so the classes do not say where it lies`;
  if (!plain.some((c) => POSITIONED.includes(c)))
    return 'the part is not positioned (relative), so the pseudo-element can lie outside it';
  return { surface: true };
}

/** `before` or `after` when `cls` is a background on that pseudo-element of the part itself. */
function pseudoOf(cls: ColorClass): 'before' | 'after' | undefined {
  if (cls.property !== 'bg' || cls.paint.kind === 'transparent' || exempt(cls)) return undefined;
  const at = cls.variants.findIndex(targets);
  const target = at === -1 ? '' : cls.variants.slice(at).join(':');
  return target === 'before' || target === 'after' ? target : undefined;
}

/** A state of one part in the chain, such as `1:data-highlighted`. */
type Atom = string;

/** `in-data-[slot=x]:` holds when an ancestor has that `data-slot`. */
const IN_SLOT = /^in-data-\[slot=([\w-]+)\]$/;
/** `[[data-slot=x]>&]:` holds when the parent has that `data-slot`. */
const PARENT_SLOT = /^\[\[data-slot=([\w-]+)\]>&\]$/;
/** The `data-slot` a variant needs on a part above, which the chain decides. */
const slotAbove = (variant: string) => (IN_SLOT.exec(variant) ?? PARENT_SLOT.exec(variant))?.[1];

/**
 * A variant on the part at `index`, as a state of the chain. `holds` is set when the chain
 * decides the variant, so it is not a state to try both ways.
 */
function atomOf(
  variant: string,
  index: number,
  chain: readonly Chosen[],
): { readonly atom: Atom; readonly holds?: boolean } {
  // `data-[variant=x]:` on a part whose host writes `data-variant` from the cva variant picked.
  const decided = (j: number, inner: string): { readonly holds?: boolean } => {
    const data = /^data-\[([\w-]+)=([\w-]+)\]$/.exec(inner);
    const value = data ? chain[j]!.axes.get(data[1]!) : undefined;
    return value === undefined ? {} : { holds: value === data![2] };
  };
  const group = /^group-(.+)\/([\w-]+)$/.exec(variant);
  if (group) {
    for (let j = index - 1; j >= 0; j--) {
      if (chain[j]!.choice.raw.split(/\s+/).includes(`group/${group[2]}`))
        return { atom: `${j}:${group[1]}`, ...decided(j, group[1]!) };
    }
  }
  const inSlot = IN_SLOT.exec(variant);
  if (inSlot) {
    const above = chain.slice(0, index);
    const unknown = above.find((c) => c.slot === undefined);
    if (unknown)
      throw new Error(
        `model: the check cannot tell whether ${variant} on ${chain[index]!.part.file} ${chain[index]!.part.cls} holds inside ${unknown.part.file} ${unknown.part.cls}, whose host sets no data-slot. Give that part its \`slot\` in the fragment that lists it.`,
      );
    return { atom: `${index}:${variant}`, holds: above.some((c) => c.slot === inSlot[1]) };
  }
  const parentSlot = PARENT_SLOT.exec(variant);
  if (parentSlot) {
    const parent = chain[index - 1];
    if (parent && parent.slot === undefined)
      throw new Error(
        `model: the check cannot tell whether ${variant} on ${chain[index]!.part.file} ${chain[index]!.part.cls} holds right inside ${parent.part.file} ${parent.part.cls}, whose host sets no data-slot. Give that part its \`slot\` in the fragment that lists it.`,
      );
    return { atom: `${index}:${variant}`, holds: parent?.slot === parentSlot[1] };
  }
  return { atom: `${index}:${variant}`, ...decided(index, variant) };
}

interface Candidate {
  readonly cls: ColorClass;
  readonly atoms: readonly Atom[];
  readonly dark: boolean;
  /** States that turn the class off: another `data-slot` on a part named by its slot. */
  readonly unless?: readonly Atom[];
  /** The part above writes the class for this part's element, as `*:[button]:` does. */
  readonly byElement?: boolean;
}

/** Tailwind's compiled CSS, which decides between a class for a child element and the child's own. */
let cascade: Cascade | undefined;
/** Where the check's reading of that CSS differs from the stylesheet Tailwind builds. */
let cascadeProblems: readonly string[] = [];

/**
 * The classes that can win the cascade: active ones not beaten by an active class with more
 * variants. Tailwind emits a class with a superset of variants later, so it wins. Classes whose
 * variants are not nested are all returned, and the caller checks each.
 */
function winners(
  candidates: readonly Candidate[],
  state: ReadonlySet<Atom>,
  mode: ThemeMode,
): ColorClass[] {
  const active = candidates.filter(
    (c) =>
      (!c.dark || mode === 'dark') &&
      c.atoms.every((a) => state.has(a)) &&
      !c.unless?.some((a) => state.has(a)),
  );
  const key = (c: Candidate) => [...c.atoms, ...(c.dark ? ['dark'] : [])];
  // A class the part above writes for this element is one more rule on the same element, and
  // its selector shares no variant with the element's own classes. One declaration wins, and
  // the specificity and the order of the rules Tailwind compiles say which.
  const handed = active.filter((c) => c.byElement);
  if (handed.length > 0) {
    if (!cascade) throw new Error('the check did not load the compiled stylesheet');
    // The element's own classes as tailwind-merge leaves them: the later of two with one key.
    const own = new Map<string, Candidate>();
    for (const c of active) if (!c.byElement) own.set(key(c).sort().join(' '), c);
    const contenders = [...own.values(), ...handed];
    const top = cascade.winner(
      contenders.map((c) => c.cls.raw),
      handed[0]!.cls.property,
    );
    return [contenders.find((c) => c.cls.raw === top)!.cls];
  }
  const beats = (x: Candidate, y: Candidate) => {
    const kx = key(x);
    const ky = key(y);
    return kx.length > ky.length && ky.every((a) => kx.includes(a));
  };
  const maximal = active.filter((c) => !active.some((d) => beats(d, c)));
  // Same variants: the later class wins, as tailwind-merge and the stylesheet both have it.
  const last = new Map<string, Candidate>();
  for (const c of maximal) last.set(key(c).sort().join(' '), c);
  return [...last.values()].map((c) => c.cls);
}

// ---- Measuring ---------------------------------------------------------------------------

interface Theme {
  readonly palette: string;
  readonly mode: ThemeMode;
  readonly color: (token: ColorToken) => Lab;
  readonly surface: (container: Container) => Rgb;
}

function themes(engine: Engine): Theme[] {
  const all: Theme[] = [];
  for (const baseColor of engine.BASE_COLORS) {
    for (const accent of engine.ACCENTS) {
      const compiled = engine.compileTheme({ ...engine.DEFAULT_PRESET, baseColor, accent, chartColor: accent, ...MEASURED });
      for (const mode of MODES) {
        const parsed = new Map<ColorToken, Lab>();
        for (const token of engine.COLOR_TOKENS)
          parsed.set(token, parseOklch(compiled[mode][token]));
        const color = (token: ColorToken) => parsed.get(token)!;
        // Same stacking as surfaceColor() in contrast.ts: page over the canvas, the rest over the page.
        const page = over(color('background'), toRgb(mode === 'light' ? WHITE : BLACK));
        all.push({
          palette: `${baseColor}/${accent}`,
          mode,
          color,
          surface: (c) => (c.surface === 'background' ? page : over(color(c.surface), page)),
        });
      }
    }
  }
  return all;
}

function resolvePaint(paint: Paint, theme: Theme): Lab | undefined {
  switch (paint.kind) {
    case 'transparent':
      return undefined;
    case 'system':
      throw new Error('a CSS system color has no value the check can compute');
    case 'unknown':
      throw new Error(`var(${paint.variable}) has no value the check can compute`);
    case 'token':
      return withAlpha(theme.color(paint.token), paint.alpha);
    case 'fixed':
      return withAlpha(paint.color === 'black' ? BLACK : WHITE, paint.alpha);
    case 'mix':
      return (paint.space === 'oklab' ? mixOklab : mixOklch)(
        theme.color(paint.first),
        theme.color(paint.second),
        paint.share,
      );
    case 'relative':
      return relativeOklch(theme.color(paint.origin), paint.to);
  }
}

interface Pair {
  /** The fragment whose root reaches this pair. */
  readonly owner: string;
  readonly where: string;
  readonly text: string;
  readonly on: string;
  readonly mode: ThemeMode;
  min: number;
  minPalette: string;
  readonly failing: string[];
}

/** One pair below 4.5:1, as findings/<name>.json stores it. */
interface Finding {
  readonly where: string;
  readonly text: string;
  readonly on: string;
  readonly mode: ThemeMode;
  /** Palettes below 4.5:1. */
  readonly palettes: number;
  readonly worst: number;
  readonly worstPalette: string;
}

interface Owned extends Finding {
  readonly owner: string;
}

/** A way the check fails to describe the code. `owner` is the component it belongs to, if any. */
interface Problem {
  readonly owner: string | undefined;
  readonly text: string;
}

const pairId = (f: Pick<Finding, 'where' | 'text' | 'on' | 'mode'>) =>
  `${f.where} | ${f.text} | ${f.on} | ${f.mode}`;
const idOf = (f: Owned) => `${f.owner} | ${pairId(f)}`;
const utility = (raw: string) => splitVariants(raw.split(' ')[0]!).pop()!;

// ---- The theme engine --------------------------------------------------------------------

/** The check's color math against the engine's, and against two known values. */
function checkColorMath(engine: Engine): string[] {
  const problems: string[] = [];
  const white = toRgb(WHITE);
  const black = toRgb(BLACK);
  if (Math.abs(contrast(white, black) - 21) > 1e-6)
    problems.push('color math: black on white is not 21:1.');
  const red = toRgb(parseOklch('oklch(0.627955 0.257683 29.2339)'));
  if (Math.abs(contrast(red, black) - (0.2126 + 0.05) / 0.05) > 0.01)
    problems.push('color math: sRGB red on black is not 5.25:1.');
  // `oklch(from <origin> 0.93 calc(c * 0.4) calc(h + 10))` of a color whose channels are known.
  const relative = relativeOklch(parseOklch('oklch(0.5 0.2 30)'), {
    l: parseChannel('0.93', 'l'),
    c: parseChannel('calc(c * 0.4)', 'c'),
    h: parseChannel('calc(h + 10)', 'h'),
    alpha: undefined,
  });
  const expected = parseOklch('oklch(0.93 0.08 40)');
  if (
    Math.abs(relative.L - expected.L) > 1e-9 ||
    Math.abs(relative.a - expected.a) > 1e-9 ||
    Math.abs(relative.b - expected.b) > 1e-9
  )
    problems.push('color math: a relative oklch() color does not give the channels it names.');
  for (const baseColor of engine.BASE_COLORS) {
    for (const accent of engine.ACCENTS) {
      const compiled = engine.compileTheme({ ...engine.DEFAULT_PRESET, baseColor, accent, chartColor: accent, ...MEASURED });
      for (const mode of MODES) {
        for (const [text, surface] of engine.CONTRAST_PAIRS) {
          const theirs = engine.contrastRatio(compiled[mode][text], compiled[mode][surface]);
          const under = toRgb(parseOklch(compiled[mode][surface]));
          const ours = contrast(over(parseOklch(compiled[mode][text]), under), under);
          if (Math.abs(theirs - ours) > 1e-6) {
            problems.push(
              `color math: ${baseColor}/${accent} ${mode} ${text} on ${surface} reads ${ours.toFixed(4)} here and ${theirs.toFixed(4)} in contrast.ts.`,
            );
            return problems;
          }
        }
      }
    }
  }
  return problems;
}

interface Compiled {
  readonly themes: readonly Theme[];
  readonly mathProblems: readonly string[];
}

const compiledBy = new Map<Engine, Compiled>();
function compiledFor(engine: Engine): Compiled {
  let compiled = compiledBy.get(engine);
  if (!compiled)
    compiledBy.set(
      engine,
      (compiled = { themes: themes(engine), mathProblems: checkColorMath(engine) }),
    );
  return compiled;
}

function fingerprintOf(paths: Iterable<string>, read: SourceReader = readFromDisk): string {
  const hash = createHash('sha256');
  for (const path of [...new Set(paths)].map((p) => relative(REPO, p)).sort())
    hash.update(`${path}\0${read(join(REPO, path))}\0`);
  return hash.digest('hex').slice(0, 12);
}

// ---- One run -----------------------------------------------------------------------------

interface RunOptions {
  /** Check this fragment and the sources in ui/<only>/ and nothing else. */
  readonly only?: string;
  /** Reads component sources. `--prove` passes one that returns a broken copy of one file. */
  readonly read?: SourceReader;
  readonly engine?: Engine;
}

type Outcome = 'PASS' | 'UNCHANGED' | 'FAIL' | 'OUT OF STEP';

interface Result {
  readonly outcome: Outcome;
  readonly palettes: number;
  readonly pairs: readonly Pair[];
  readonly measurements: number;
  readonly skippedIcons: readonly string[];
  /** Backgrounds on a `::before` or `::after` that is a line beside the text. */
  readonly lines: readonly string[];
  /** `text-[CanvasText]` on the `bg-[Canvas]` of the same element. The browser picks both. */
  readonly systemPairs: readonly string[];
  readonly problems: readonly string[];
  readonly found: readonly Owned[];
  readonly recorded: readonly Owned[];
  /** Fragment name to the hash of every source file its model reads. */
  readonly fingerprints: ReadonlyMap<string, string>;
}

const EXIT: Record<Outcome, number> = { PASS: 0, UNCHANGED: 0, FAIL: 1, 'OUT OF STEP': 2 };

function readRecorded(name: string): Owned[] {
  const path = findingsPath(name);
  if (!existsSync(path)) return [];
  return (JSON.parse(readFileSync(path, 'utf8')) as Finding[]).map((f) => ({ ...f, owner: name }));
}

function diff(found: readonly Owned[], recorded: readonly Owned[]) {
  const recordedById = new Map(recorded.map((f) => [idOf(f), f]));
  const foundIds = new Set(found.map(idOf));
  return {
    recordedById,
    open: found.filter((f) => recordedById.has(idOf(f))),
    fresh: found.filter((f) => !recordedById.has(idOf(f))),
    gone: recorded.filter((f) => !foundIds.has(idOf(f))),
    moved: found.filter((f) => {
      const before = recordedById.get(idOf(f));
      return (
        before &&
        (before.palettes !== f.palettes ||
          before.worst !== f.worst ||
          before.worstPalette !== f.worstPalette)
      );
    }),
  };
}

export function run(fragments: readonly Fragment[], options: RunOptions = {}): Result {
  const { only, read = readFromDisk, engine = importedEngine } = options;
  const { themes: allThemes, mathProblems } = compiledFor(engine);
  const scope = only === undefined ? fragments : fragments.filter((f) => f.name === only);

  const problems: Problem[] = [...mathProblems, ...cascadeProblems].map((text) => ({
    owner: undefined,
    text,
  }));
  const pairs = new Map<string, Pair>();
  const skippedIcons = new Set<string>();
  const lines = new Set<string>();
  const systemPairs = new Set<string>();
  let measurements = 0;

  /** No palette gives the class a color that lets what is under it show through. */
  const opaque = (cls: ColorClass) =>
    cls.paint.kind !== 'system' &&
    allThemes.every(
      (theme) =>
        (cls.variants.includes('dark') && theme.mode !== 'dark') ||
        (resolvePaint(cls.paint, theme)?.alpha ?? 0) >= 1 - 1e-9,
    );
  /**
   * What a background on a `::before` or `::after` of the part is. A line beside the text is not
   * measured. A surface is one more layer over the part's own background, which the text of the
   * part and of the parts inside it may lie on. Anything else is why the check reads neither.
   */
  const pseudoFill = (
    cls: ColorClass,
    pseudo: 'before' | 'after',
    choice: Choice,
  ): 'line' | 'surface' | { readonly unread: string } => {
    const line = besideText(pseudo, choice.raw);
    if (typeof line !== 'string') return 'line';
    if (typeof edgeStrip(pseudo, choice.raw) !== 'string') return 'line';
    const surface = surfaceOfPart(pseudo, choice.raw, choice.colors);
    const why =
      typeof surface === 'string'
        ? surface
        : opaque(cls)
          ? undefined
          : `${cls.raw} is not opaque in every palette, so it could tint the text under it`;
    if (why === undefined) return 'surface';
    return {
      unread: `puts a background on the part's ::${pseudo}, and the check cannot tell that it stays beside the text: ${line}. Nor can it measure the text on it: ${why}. The check accepts a ${pseudo}: hairline (h-px or w-px) that is a flex item of the part, a strip of at most 4px along one edge inside the part's padding, and an opaque ${pseudo}: surface that is absolute inside a positioned part, which it measures the text on.`,
    };
  };

  /** The component the work in hand belongs to: a fragment, or a folder under ui/. */
  let owner = '';
  const problem = (text: string) => problems.push({ owner, text });
  /** Runs `work` for one component. source.ts throws on a class or a shape it cannot read. */
  const forOwner = (name: string, work: () => void): void => {
    owner = name;
    try {
      work();
    } catch (error) {
      problem((error as Error).message);
    }
  };

  // ---- Sources ---------------------------------------------------------------------------

  const files = new Map<string, ComponentFile>();
  const touched = new Map<string, Set<string>>();
  const lookup = (path: string): ComponentFile => {
    if (inUi(path)) touched.set(owner, (touched.get(owner) ?? new Set()).add(path));
    let file = files.get(path);
    if (!file) files.set(path, (file = readComponentFile(path, UI_DIR, read)));
    return file;
  };

  /** The top-level names and string literals that a modeled or excused member reads. */
  const used = newReading();
  /** The same for every member the coverage pass follows, modeled or not. */
  const followedAnywhere = newReading();
  /** `in-data-[slot=x]:` color classes of modeled parts, and the ones some chain turned on. */
  const slotClasses = new Map<string, { readonly file: string; readonly slot: string }>();
  const slotReached = new Set<string>();

  function choices(file: string, cls: string, member: string): Choice[] {
    const path = join(UI_DIR, file);
    if (!existsSync(path)) {
      problem(`model: ${fragmentPath(owner)} names ${file}, which does not exist.`);
      return [];
    }
    const source = lookup(path);
    const expr = source.classes.get(cls)?.members.get(member);
    if (!expr) {
      problem(`model: ${file} has no ${cls}.${member}. Update ${fragmentPath(owner)}.`);
      return [];
    }
    const seen = new Set<string>();
    const all = alternatives(expr, source, lookup, used);
    // A const followed into a file outside ui/ makes that file one of the fragment's sources.
    for (const name of used.names) {
      const from = name.split('#')[0]!;
      if (!inUi(from)) touched.set(owner, (touched.get(owner) ?? new Set()).add(from));
    }
    return all
      .filter(
        (alt) =>
          !seen.has(`${alt.label}\n${alt.classes}`) && seen.add(`${alt.label}\n${alt.classes}`),
      )
      .map((alt) => ({ label: alt.label, raw: alt.classes, colors: colorClasses(alt.classes) }));
  }

  // ---- Measuring -------------------------------------------------------------------------

  function measure(
    where: string,
    textDesc: string,
    text: Paint | ColorToken,
    layers: readonly ColorClass[],
    container: Container,
    mode: ThemeMode,
    /** The `bg-[Canvas]` written beside a `text-[CanvasText]` ink, under the same variants. */
    canvas?: ColorClass,
  ): void {
    const on = [...[...layers].reverse().map((l) => l.raw), container.name].join(' over ');
    const id = `${owner} | ${where} | ${textDesc} | ${on} | ${mode}`;
    if (pairs.has(id)) return;
    // A system color has no value here. CSS defines Canvas and CanvasText as a background and
    // the text on it, so that one pair is accepted unmeasured, and only where the text lies
    // right on the background. Any other meeting of a system color and a color stops the check.
    const refuse = (why: string) =>
      problem(
        `${where}: ${textDesc} on ${on} ${why}. The check accepts text-[CanvasText] right on the bg-[Canvas] the same element writes under the same variants, as a pair the browser picks and the check does not measure. It cannot measure a system color against any other color.`,
      );
    if (typeof text !== 'string' && text.kind === 'system') {
      const under = layers.findLast((l) => l.paint.kind !== 'transparent');
      if (under !== undefined && under === canvas)
        systemPairs.add(`${where}: ${textDesc} on ${under.raw}`);
      else refuse(`draws a CSS system color on ${under ? under.raw : `the ${container.name}`}`);
      return;
    }
    if (layers.some((l) => l.paint.kind === 'system')) {
      // A layer with no alpha above the system color hides it. Tokens can carry alpha, so this
      // is asked of every palette.
      const shows = allThemes.some((theme) => {
        if (theme.mode !== mode) return false;
        let seen = false;
        for (const layer of layers) {
          if (layer.paint.kind === 'system') seen = true;
          else if ((resolvePaint(layer.paint, theme)?.alpha ?? 0) >= 1 - 1e-9) seen = false;
        }
        return seen;
      });
      if (shows) {
        refuse('draws a theme color on a CSS system color');
        return;
      }
    }
    const pair: Pair = {
      owner,
      where,
      text: textDesc,
      on,
      mode,
      min: Infinity,
      minPalette: '',
      failing: [],
    };
    pairs.set(id, pair);
    for (const theme of allThemes) {
      if (theme.mode !== mode) continue;
      let surface = theme.surface(container);
      for (const layer of layers) {
        // Hidden by an opaque layer above it, as checked before the loop.
        if (layer.paint.kind === 'system') continue;
        const color = resolvePaint(layer.paint, theme);
        if (color) surface = over(color, surface);
      }
      const ink = typeof text === 'string' ? theme.color(text) : resolvePaint(text, theme);
      if (!ink) throw new Error(`${where}: text cannot be transparent (${textDesc})`);
      const ratio = contrast(over(ink, surface), surface);
      measurements++;
      if (ratio < pair.min) {
        pair.min = ratio;
        pair.minPalette = theme.palette;
      }
      if (ratio < AA) pair.failing.push(theme.palette);
    }
  }

  const describe = (c: Chosen) => {
    const member = c.part.member && c.part.member !== 'classes' ? `.${c.part.member}` : '';
    const element = c.part.element === undefined ? '' : ` <${c.part.element}>`;
    return `${c.part.file} ${c.part.cls}${member}${element}${c.choice.label ? ` [${c.choice.label}]` : ''}`;
  };

  /** Measures the last part of `chain` in every state of the chain, in every container. */
  function measureChain(
    chain: readonly Chosen[],
    containers: readonly Container[],
    impossible: Fragment['impossible'],
  ): void {
    const leafIndex = chain.length - 1;
    const leaf = chain[leafIndex]!;
    // A part that takes its colors from the part above reads differently for each variant of it.
    const giver = leaf.given.length > 0 ? chain[leafIndex - 1] : undefined;
    const where = giver?.choice.label
      ? `${describe(leaf)} in ${giver.part.cls} [${giver.choice.label}]`
      : describe(leaf);

    /** States the chain decides, which hold in every state tried. */
    const held = new Set<Atom>();
    /** `classes` on the part at `i`, without the ones the chain rules out. */
    const candidates = (
      classes: readonly ColorClass[],
      i: number,
      variantsOf: (cls: ColorClass) => readonly string[] = (cls) => cls.variants,
    ): Candidate[] =>
      classes.flatMap((cls) => {
        const variants = variantsOf(cls).filter((v) => v !== 'dark');
        const atoms = variants.map((v) => atomOf(v, i, chain));
        const slot = variants.map(slotAbove).find((s) => s !== undefined);
        const id = `${chain[i]!.part.file} ${chain[i]!.part.cls}: ${cls.raw}`;
        if (slot !== undefined) slotClasses.set(id, { file: chain[i]!.part.file, slot });
        if (atoms.some((a) => a.holds === false)) return [];
        if (slot !== undefined) slotReached.add(id);
        for (const a of atoms) if (a.holds) held.add(a.atom);
        return [{ cls, atoms: atoms.map((a) => a.atom), dark: variantsOf(cls).includes('dark') }];
      });

    /**
     * The classes the part above writes for the part at `i`. Each has the state "is that child"
     * on top of its own variants. One that names the child by its `data-slot` beats a class of
     * the part with no variant, as the selector's higher specificity does, and against a class
     * with other variants both are measured. A `data-[slot=y]:` class of the part itself holds
     * when the element has another slot, as a ui-sdk primitive on it can give it, and the selector
     * then misses the element. One that names the child by its element is decided in winners().
     */
    const given = (i: number, property: ColorClass['property']): Candidate[] =>
      chain[i]!.given.flatMap(({ cls, selector, from }) => {
        if (cls.property !== property) return [];
        const writer = chain[from]!.part;
        const variants = selector.pre.filter((v) => v !== 'dark');
        const pre = variants.map((v) => atomOf(v, from, chain));
        // A state of the child after the slot is the state its own `hover:` reads.
        const post = selector.post.map((v) => atomOf(v, i, chain));
        if (post.some((a) => a.holds === false)) return [];
        const above = variants.map(slotAbove).find((s) => s !== undefined);
        const id = `${writer.file} ${writer.cls}: ${cls.raw}`;
        if (above !== undefined) slotClasses.set(id, { file: writer.file, slot: above });
        if (pre.some((a) => a.holds === false)) return [];
        if (above !== undefined) slotReached.add(id);
        for (const a of pre) if (a.holds) held.add(a.atom);
        const byElement = selector.by === 'element';
        const child = byElement ? `${i}:>${selector.name}` : `${i}:>[data-slot=${selector.name}]`;
        held.add(child);
        const cond = selector.cond ? [`${i}:${selector.cond}`] : [];
        const otherSlots = byElement
          ? []
          : chain[i]!.choice.colors.flatMap((own) =>
              own.variants.filter(
                (v) => STAR_SLOT.test(v) && STAR_SLOT.exec(v)![1] !== selector.name,
              ),
            );
        return [
          {
            cls,
            atoms: [...pre.map((a) => a.atom), child, ...cond, ...post.map((a) => a.atom)],
            dark: selector.pre.includes('dark'),
            unless: [...new Set(otherSlots)].map((v) => `${i}:${v}`),
            byElement,
          },
        ];
      });

    const own = chain.map((c, i) => {
      const plain = c.choice.colors.filter((cls) => !exempt(cls) && !cls.variants.some(targets));
      return {
        bg: [
          ...candidates(
            plain.filter((cls) => cls.property === 'bg'),
            i,
          ),
          ...given(i, 'bg'),
        ],
        text: [
          ...candidates(
            plain.filter((cls) => cls.property === 'text'),
            i,
          ),
          ...given(i, 'text'),
        ],
        under: c.under.map((u) => ({
          when: `${i}:${u.when}`,
          bg: candidates(
            u.choice.colors.filter((cls) => cls.property === 'bg' && !exempt(cls)),
            i,
          ),
        })),
        // The surfaces the part's `::before` and `::after` draw, in the states of the part.
        pseudo: (['before', 'after'] as const).map((pseudo) =>
          candidates(
            c.choice.colors.filter(
              (cls) => pseudoOf(cls) === pseudo && pseudoFill(cls, pseudo, c.choice) === 'surface',
            ),
            i,
            (cls) => cls.variants.slice(0, cls.variants.indexOf(pseudo)),
          ),
        ),
      };
    });

    // What the browser paints on selected text. `selection:` reaches the part and everything
    // inside it, so the leaf takes it from itself or from a part above.
    const selecting = chain.flatMap((c, i) => {
      const read = c.choice.colors.filter((cls) => {
        if (exempt(cls) || !cls.variants.includes(SELECTION)) return false;
        if (cls.variants.at(-1) === SELECTION && !cls.variants.slice(0, -1).some(targets))
          return true;
        problem(
          `${describe(c)}: ${cls.raw} writes selection: in a form the check does not read. It reads selection: as the last variant of a class on the part itself.`,
        );
        return false;
      });
      const of = (property: ColorClass['property']) =>
        candidates(
          read.filter((cls) => cls.property === property),
          i,
          (cls) => cls.variants.slice(0, -1),
        );
      return read.length > 0 ? [{ index: i, bg: of('bg'), text: of('text') }] : [];
    });
    if (selecting.length > 1)
      problem(
        `${where}: ${selecting.map((s) => describe(chain[s.index]!)).join(' and ')} write selection: colors, one inside the other. The order of their rules in the stylesheet decides which one selected text takes, and the check does not read that order.`,
      );
    const selection = selecting.length === 1 ? selecting[0] : undefined;

    /** The `bg-[Canvas]` each `text-[CanvasText]` of the chain is written beside. */
    const canvasOf = new Map<ColorClass, ColorClass>();
    for (const { choice } of chain) {
      for (const text of choice.colors) {
        if (text.property !== 'text' || text.paint.kind !== 'system') continue;
        const beside = choice.colors.find(
          (bg) =>
            bg.property === 'bg' &&
            bg.paint.kind === 'system' &&
            bg.variants.join(':') === text.variants.join(':'),
        );
        if (beside) canvasOf.set(text, beside);
      }
    }

    // Classes the leaf puts on a descendant or pseudo-element: links, placeholder, file button.
    const inner = new Map<string, Candidate[]>();
    for (const cls of leaf.choice.colors) {
      const at = cls.variants.findIndex(targets);
      if (at === -1 || exempt(cls) || cls.variants.includes(SELECTION)) continue;
      const target = cls.variants.slice(at).join(':');
      const selector = leaf.handed.get(cls);
      if (selector && 'unread' in selector) {
        problem(`${where}: ${cls.raw} ${selector.unread}`);
        continue;
      }
      // walk() hands the class to the child with that slot, which is measured with it.
      if (selector) continue;
      if (isIcon(target)) {
        skippedIcons.add(`${where}: ${cls.raw}`);
        continue;
      }
      if (cls.property === 'bg') {
        if (cls.paint.kind === 'transparent') continue;
        if (target === 'before' || target === 'after') {
          // A surface is a layer of `own`, measured under the text below.
          const fill = pseudoFill(cls, target, leaf.choice);
          if (fill === 'line') lines.add(`${where}: ${cls.raw}`);
          else if (fill !== 'surface') problem(`${where}: ${cls.raw} ${fill.unread}`);
          continue;
        }
        problem(
          `${where}: ${cls.raw} puts a background on an inner element in a form the check does not place. It reads *:[element]: and *:data-[slot=x]:, alone or behind [[data-slot=p]>&]:, and measures the background on the children of the part in ${fragmentPath(owner)} that have that element or slot. Write the class in one of those forms in ${leaf.part.file}, or put the background on the child.`,
        );
        continue;
      }
      const onHost = candidates([cls], leafIndex, (c) => c.variants.slice(0, at));
      inner.set(target, [...(inner.get(target) ?? []), ...onHost]);
    }

    const atoms = new Set<Atom>();
    for (const part of own) {
      for (const c of [...part.bg, ...part.text, ...part.pseudo.flat()])
        c.atoms.forEach((a) => atoms.add(a));
      for (const u of part.under) {
        atoms.add(u.when);
        for (const c of u.bg) c.atoms.forEach((a) => atoms.add(a));
      }
    }
    for (const list of inner.values()) for (const c of list) c.atoms.forEach((a) => atoms.add(a));
    for (const c of [...(selection?.bg ?? []), ...(selection?.text ?? [])])
      c.atoms.forEach((a) => atoms.add(a));
    const atomList = [...atoms].filter((a) => !held.has(a));
    if (atomList.length > 16) throw new Error(`${where}: too many states to enumerate`);

    for (const mode of MODES) {
      for (let bits = 0; bits < 1 << atomList.length; bits++) {
        const state = new Set([...held, ...atomList.filter((_, i) => bits & (1 << i))]);
        if (
          chain.some((_, i) => impossible.some((set) => set.every((v) => state.has(`${i}:${v}`))))
        )
          continue;

        // Every stack of layers the cascade can produce, bottom first.
        let stacks: ColorClass[][] = [[]];
        const push = (candidates: readonly Candidate[]) => {
          const won = winners(candidates, state, mode);
          if (won.length > 0) stacks = stacks.flatMap((s) => won.map((w) => [...s, w]));
        };
        for (const part of own) {
          for (const u of part.under) if (state.has(u.when)) push(u.bg);
          push(part.bg);
          // The text lies beside the pseudo-element or on it, so both stacks are measured.
          for (const surfaces of part.pseudo) {
            const drawn = winners(surfaces, state, mode);
            stacks = stacks.flatMap((s) => [s, ...drawn.map((w) => [...s, w])]);
          }
        }

        // The leaf's text color, or the nearest one above it.
        const inkOf = (cls: ColorClass, i: number) => ({
          desc: i === leafIndex ? cls.raw : `${cls.raw} from ${chain[i]!.part.cls}`,
          paint: cls.paint,
          cls,
        });
        let inks: ReturnType<typeof inkOf>[] = [];
        for (let i = leafIndex; i >= 0 && inks.length === 0; i--) {
          inks = winners(own[i]!.text, state, mode).map((cls) => inkOf(cls, i));
        }
        // Selected text lies on the `selection:` background, over the part's own surface, in the
        // `selection:` text color. With no such color it keeps the color it has.
        const marks = selection ? winners(selection.bg, state, mode) : [];
        const marked = selection
          ? winners(selection.text, state, mode).map((cls) => inkOf(cls, selection.index))
          : [];

        for (const container of containers) {
          /** The leaf's text on `stack`, and the text of the inner targets `withInner` keeps. */
          const draw = (
            stack: readonly ColorClass[],
            texts: typeof inks,
            withInner: (target: string) => boolean,
          ) => {
            if (texts.length === 0)
              measure(
                where,
                `text-${container.text} from the ${container.name}`,
                container.text,
                stack,
                container,
                mode,
              );
            for (const ink of texts)
              measure(where, ink.desc, ink.paint, stack, container, mode, canvasOf.get(ink.cls));
            for (const [target, candidates] of inner) {
              if (!withInner(target)) continue;
              for (const cls of winners(candidates, state, mode))
                measure(where, cls.raw, cls.paint, stack, container, mode, canvasOf.get(cls));
            }
          };
          for (const stack of stacks) {
            draw(stack, inks, () => true);
            if (marks.length === 0 && marked.length === 0) continue;
            const selected = marks.length > 0 ? marks.map((mark) => [...stack, mark]) : [stack];
            for (const under of selected) {
              // A `selection:` text color reaches every element inside the part, links included.
              if (marked.length > 0) draw(under, marked, () => false);
              else draw(under, inks, (target) => !neverSelected(target));
            }
          }
        }
      }
    }
  }

  /** The part's `data-slot`. The fragment's `slot` stands in when the host sets none. */
  function slotOf(part: Part): string | undefined {
    const path = join(UI_DIR, part.file);
    const host = existsSync(path) ? lookup(path).classes.get(part.cls)?.slot : undefined;
    if (part.slot !== undefined && host !== undefined && part.slot !== host)
      problem(
        `model: ${fragmentPath(owner)} gives ${part.file} ${part.cls} the slot "${part.slot}", and its host sets data-slot="${host}". Make them agree.`,
      );
    return part.slot ?? host;
  }

  /**
   * The element the fragment says the part is on. A selector that names an element in each of
   * its alternatives, such as `button[t0Button], a[t0Button]`, must name this one.
   */
  function elementOf(part: Part): string | undefined {
    const path = join(UI_DIR, part.file);
    const selector = existsSync(path) ? lookup(path).classes.get(part.cls)?.selector : undefined;
    const tags = (selector ?? '').split(',').map((one) => /^\s*([a-z][\w-]*)/.exec(one)?.[1]);
    if (
      part.element !== undefined &&
      selector !== undefined &&
      tags.every((tag) => tag !== undefined) &&
      !tags.includes(part.element)
    )
      problem(
        `model: ${fragmentPath(owner)} gives ${part.file} ${part.cls} the element "${part.element}", and its selector is ${selector}. Make them agree.`,
      );
    return part.element;
  }

  function walk(
    part: Part,
    above: readonly Chosen[],
    containers: readonly Container[],
    impossible: Fragment['impossible'],
  ): void {
    const labelOf = (cls: string) =>
      above.find((c) => c.part.file === part.file && c.part.cls === cls)?.choice.label;
    for (const choice of choices(part.file, part.cls, part.member ?? 'classes')) {
      const sameClass = labelOf(part.cls);
      if (sameClass !== undefined && sameClass !== choice.label) continue;
      const under = (part.under ?? []).flatMap((u) =>
        choices(part.file, u.cls, u.member)
          .filter(
            (c) =>
              (labelOf(u.cls) ?? c.label) === c.label &&
              (u.only === undefined || u.only === c.label),
          )
          .map((c) => ({ when: u.when, choice: c })),
      );
      // A background from a variable the theme does not define has no value in any palette. A
      // part walked here can hold text, so the class is reported and the part is not measured.
      const unknown = [choice, ...under.map((u) => u.choice)]
        .flatMap((c) => c.colors)
        .filter((cls) => !exempt(cls) && cls.paint.kind === 'unknown');
      for (const cls of unknown)
        if (cls.paint.kind === 'unknown')
          problem(
            `${part.file} ${part.cls}.${part.member ?? 'classes'}: ${cls.raw} takes its color from var(${cls.paint.variable}), which the theme does not define, so the check cannot know the color, and ${fragmentPath(owner)} places the part where text can lie on it. If no text is ever on or in the part, list it under noText there and take it out of roots. Otherwise use a color the theme defines.`,
          );
      if (unknown.length > 0) continue;
      const slot = slotOf(part);
      const source = lookup(join(UI_DIR, part.file)).classes.get(part.cls)!;
      const written = hostAxes(source, source.members.get(part.member ?? 'classes')!);
      const axes = new Map(
        choice.label
          .split(',')
          .map((pair) => pair.split('=') as [string, string])
          .filter(([axis]) => written.has(axis)),
      );
      // The classes this part writes for a child it names need that child in the model.
      const handed = childSelectors(choice.colors);
      const below = (part.children ?? []).map(slotOf);
      const inside = (p: Part): (string | undefined)[] =>
        (p.children ?? []).flatMap((child) => [slotOf(child), ...inside(child)]);
      const elements = (part.children ?? []).map(elementOf);
      for (const [cls, selector] of handed) {
        if ('unread' in selector || exempt(cls)) continue;
        if (selector.by === 'slot') {
          if (!(selector.deep ? inside(part) : below).includes(selector.name))
            problem(
              `model: ${part.file} ${part.cls} sets ${cls.raw} on a child with data-slot="${selector.name}", and ${fragmentPath(owner)} places no part with that slot inside it, so the class is never measured. Add the part to its children there, with its \`slot\` if a ui-sdk primitive sets it.`,
            );
          continue;
        }
        // A child on an unknown element may or may not take the class, so none is assumed.
        const unnamed = (part.children ?? []).filter((_, i) => elements[i] === undefined);
        for (const child of unnamed)
          problem(
            `model: ${part.file} ${part.cls} sets ${cls.raw} on its <${selector.name}> children, and ${fragmentPath(owner)} does not say which element ${child.file} ${child.cls} is on. Give each part in the children of ${part.cls} its \`element\` there, such as element: '${selector.name}', and list a part once for each element it is used on.`,
          );
        if (unnamed.length === 0 && !elements.includes(selector.name))
          problem(
            `model: ${part.file} ${part.cls} sets ${cls.raw} on its <${selector.name}> children, and ${fragmentPath(owner)} places no part with element: '${selector.name}' inside it, so the class is never measured. Add the part to its children there.`,
          );
      }
      // The part above hands its classes to its children. A `**:` class reaches every part inside.
      const given = above.flatMap((writer, from) =>
        [...writer.handed].flatMap(([cls, selector]) =>
          !('unread' in selector) &&
          !exempt(cls) &&
          (from === above.length - 1 || selector.deep) &&
          selector.name === (selector.by === 'slot' ? slot : part.element)
            ? [{ cls, selector, from }]
            : [],
        ),
      );
      const chain = [...above, { part, slot, choice, under, axes, given, handed }];
      measureChain(chain, containers, impossible);
      for (const child of part.children ?? []) walk(child, chain, containers, impossible);
    }
  }

  // ---- Coverage --------------------------------------------------------------------------

  /** Every color class in the component sources is modeled or excused. */
  function checkCoverage(): void {
    // What every fragment models, not only the ones in scope: a part of this component may be
    // modeled by the fragment of the component that contains it.
    const modeled = new Set<string>();
    const excused = new Set<string>();
    const templateExcused = new Map<string, string>();
    for (const fragment of fragments) {
      forOwner(fragment.name, () => {
        const add = (p: Part) => {
          modeled.add(`${p.file}#${p.cls}.${p.member ?? 'classes'}`);
          choices(p.file, p.cls, p.member ?? 'classes');
          for (const u of p.under ?? []) {
            modeled.add(`${p.file}#${u.cls}.${u.member}`);
            choices(p.file, u.cls, u.member);
          }
          (p.children ?? []).forEach(add);
        };
        fragment.roots.forEach(add);
        for (const n of fragment.noText) {
          excused.add(`${n.file}#${n.cls}.${n.member}`);
          // Reading the member is what excuses its literals, in every style. A member may set a
          // color in one style and none in another, so only the reference tree says an entry is stale.
          const colorless = choices(n.file, n.cls, n.member).every((c) => c.colors.length === 0);
          if (isReference() && colorless)
            problem(
              `model: noText in ${fragmentPath(owner)} lists ${n.file} ${n.cls}.${n.member}, which sets no color. Remove the entry.`,
            );
        }
        for (const t of fragment.templateNoText)
          templateExcused.set(`${t.file}#${t.cls} ${t.raw}`, fragment.name);
      });
    }

    const templateSeen = new Set<string>();
    const strays: {
      owner: string;
      source: ComponentFile;
      skip: ComponentFile['checkedByMember'];
    }[] = [];
    const folders =
      only === undefined
        ? readdirSync(UI_DIR).sort()
        : existsSync(join(UI_DIR, only))
          ? [only]
          : [];
    for (const dir of folders) {
      forOwner(dir, () => {
        for (const name of readdirSync(join(UI_DIR, dir)).sort()) {
          if (!name.endsWith('.ts') || name.endsWith('.spec.ts')) continue;
          const source = lookup(join(UI_DIR, dir, name));
          const file = short(source.path);
          for (const cls of source.classes.values()) {
            for (const [member, expr] of cls.members) {
              const reading = newReading();
              const followed = new Set(
                alternatives(expr, source, lookup, reading).flatMap((a) =>
                  colorClasses(a.classes).map((c) => c.raw),
                ),
              );
              const readNames = reading.names;
              for (const literal of reading.literals) followedAnywhere.literals.add(literal);
              const mentioned = mentions(expr, source, lookup);
              const lost = [
                ...[...mentioned.colors].filter((raw) => !followed.has(raw)),
                ...[...mentioned.names]
                  .filter((name) => !readNames.has(name))
                  .map((name) => name.split('#')[1]!),
              ];
              if (lost.length > 0)
                problem(
                  `coverage: the check cannot follow how ${file} ${cls.name}.${member} builds its classes (lost: ${lost.join(', ')}). Teach alternatives() in verification/text-contrast/source.ts the new shape.`,
                );
              const sets =
                followed.size > 0 || mentioned.colors.size > 0 || mentioned.names.size > 0;
              const id = `${file}#${cls.name}.${member}`;
              if (sets && !modeled.has(id) && !excused.has(id))
                problem(
                  `coverage: ${file} ${cls.name}.${member} sets a text or background color and is not in the model. Add it to roots in ${fragmentPath(dir)}, inside the part it is used in, or to noText if it never has text on it.`,
                );
            }
            for (const text of cls.decoratorStrings) {
              for (const color of colorClasses(text.replace(/[<>="'`]/g, ' '))) {
                const id = `${file}#${cls.name} ${color.raw}`;
                templateSeen.add(id);
                if (!templateExcused.has(id))
                  problem(
                    `coverage: the template of ${file} ${cls.name} sets ${color.raw}, which the check cannot place. Move the classes into a class member, or add it to templateNoText in ${fragmentPath(dir)} if the element holds no text.`,
                  );
              }
            }
          }
          strays.push({ owner: dir, source, skip: source.checkedByMember });
          // A project file outside ui/ that a component imports from, and the ones that file
          // imports from, are read whole: no class is checked member by member there.
          const queue = source.imported.filter((path) => !inUi(path));
          for (const path of queue) {
            if (strays.some((s) => s.owner === dir && s.source.path === path)) continue;
            const outside = lookup(path);
            strays.push({ owner: dir, source: outside, skip: new Set() });
            queue.push(...outside.imported.filter((p) => !inUi(p)));
          }
        }
      });
    }
    // Every string literal with a color class that is not a member's own must have been read
    // on the way from a modeled or excused member. Runs last, when every member has been read.
    for (const { owner: dir, source, skip } of strays) {
      forOwner(dir, () => {
        const file = relative(REPO, source.path);
        // One report for each expression, with every class in it that was not read.
        const unread = new Map<string, { known: boolean; classes: string[] }>();
        for (const literal of colorLiterals(source, skip)) {
          if (used.literals.has(literal.node)) continue;
          const at = `${file}:${literal.line} ${literal.expression}`;
          const entry = unread.get(at) ?? { known: true, classes: [] };
          entry.known &&= followedAnywhere.literals.has(literal.node);
          entry.classes.push(...literal.classes);
          unread.set(at, entry);
        }
        for (const [at, { known, classes }] of unread) {
          const what = `${at} (${[...new Set(classes)].join(', ')})`;
          problem(
            known
              ? `coverage: ${what} sets a text or background color, and no modeled part reads it.`
              : `coverage: the check cannot read the classes in ${what}. Write them as string literals joined by cn(...), a ? b : c, a && b or cva(...), in a class member or a top-level const, or teach alternatives() in verification/text-contrast/source.ts the shape.`,
          );
        }
      });
    }
    for (const [id, fragment] of templateExcused) {
      if (!folders.includes(id.split('/')[0]!) || templateSeen.has(id)) continue;
      owner = fragment;
      problem(
        `model: templateNoText in ${fragmentPath(fragment)} lists ${id}, which is no longer in the source. Remove the entry.`,
      );
    }
  }

  // ---- The run ---------------------------------------------------------------------------

  for (const fragment of scope) {
    forOwner(fragment.name, () => {
      for (const root of fragment.roots) walk(root, [], root.on, fragment.impossible);
    });
  }
  checkCoverage();

  // A class behind `in-data-[slot=x]:` is off wherever no ancestor has that slot, so it is
  // measured only if some root places its part inside one. Every fragment must have been walked
  // to know that, so `--only` leaves this out.
  if (only === undefined) {
    for (const [id, { file, slot }] of slotClasses) {
      if (slotReached.has(id)) continue;
      owner = file.split('/')[0]!;
      problem(
        `coverage: ${id} holds only inside a part with data-slot="${slot}", and no root places it there, so it is never measured. Add a root to ${fragmentPath(owner)} with that part as the parent and this one in its children.`,
      );
    }
  }

  const names = new Set(fragments.map((f) => f.name));
  if (only === undefined) {
    for (const entry of existsSync(findingsDir()) ? readdirSync(findingsDir()).sort() : []) {
      const name = entry.replace(/\.json$/, '');
      if (names.has(name)) continue;
      owner = name;
      problem(
        `model: ${findingsShown(name)} has no ${fragmentPath(name)}. Delete it, or add the fragment.`,
      );
    }
    // A folder of findings/ that is no style would never be read.
    if (isReference())
      for (const entry of existsSync(FINDINGS_DIR) ? readdirSync(FINDINGS_DIR).sort() : []) {
        if (isStyle(entry)) continue;
        problems.push({
          owner: undefined,
          text: `model: verification/text-contrast/findings/${entry} is not the folder of a style. The findings of a style are in findings/<style>/<name>.json.`,
        });
      }
  } else if (!names.has(only) && !existsSync(join(UI_DIR, only))) {
    problems.push({
      owner: undefined,
      text: `--only ${only}: there is no ${fragmentPath(only)} and no ${treeUiDir(STYLE)}/${only}/.`,
    });
  }

  const found: Owned[] = [...pairs.values()]
    .filter((p) => p.failing.length > 0)
    .map((p) => ({
      owner: p.owner,
      where: p.where,
      text: p.text,
      on: p.on,
      mode: p.mode,
      palettes: p.failing.length,
      worst: Math.round(p.min * 100) / 100,
      worstPalette: p.minPalette,
    }))
    .sort((x, y) => pairId(x).localeCompare(pairId(y)));
  const recorded = scope.flatMap((f) => readRecorded(f.name));
  const inScope = [
    ...new Set(
      problems
        .filter((p) => only === undefined || p.owner === undefined || p.owner === only)
        .map((p) => p.text),
    ),
  ];
  const { fresh, gone, moved } = diff(found, recorded);

  return {
    outcome:
      inScope.length > 0
        ? 'OUT OF STEP'
        : fresh.length + gone.length + moved.length > 0
          ? 'FAIL'
          : found.length > 0
            ? 'UNCHANGED'
            : 'PASS',
    palettes: allThemes.length / MODES.length,
    pairs: [...pairs.values()],
    measurements,
    skippedIcons: [...skippedIcons].sort(),
    lines: [...lines].sort(),
    systemPairs: [...systemPairs].sort(),
    problems: inScope,
    found,
    recorded,
    fingerprints: new Map(
      scope.map((f) => [f.name, fingerprintOf(touched.get(f.name) ?? [], read)]),
    ),
  };
}

// ---- Report ------------------------------------------------------------------------------

/** Prints findings grouped by text color and the layer right under it, worst first. */
function print(list: readonly Finding[], palettes: number): void {
  const groups = new Map<string, Finding[]>();
  for (const f of list) {
    const top = f.on.split(' over ')[0]!;
    const key = `${utility(f.text)} on ${top.includes('-') ? utility(top) : 'the container'}`;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  const worstOf = (fs: readonly Finding[]) => fs.reduce((x, y) => (y.worst < x.worst ? y : x));
  for (const [key, fs] of [...groups].sort((x, y) => worstOf(x[1]).worst - worstOf(y[1]).worst)) {
    console.log(`  ${key}`);
    for (const mode of MODES) {
      const inMode = fs.filter((f) => f.mode === mode);
      if (inMode.length === 0) continue;
      const worst = worstOf(inMode);
      const most = Math.max(...inMode.map((f) => f.palettes));
      console.log(
        `    ${mode}: worst ${worst.worst.toFixed(2)}:1 in ${worst.worstPalette}, up to ${most} of ${palettes} palettes below ${AA}:1`,
      );
    }
    for (const where of [
      ...new Set(
        fs.map(
          (f) =>
            `${f.where}: ${f.text}  on  ${f.on.split(' over ').slice(0, -1).join(' over ') || 'the container'}`,
        ),
      ),
    ])
      console.log(`      ${where}`);
  }
}

/** Says which fragments describe sources that changed since someone last read them. */
function printSync(result: Result, fragments: readonly Fragment[], only: string | undefined): void {
  const drifted: string[] = [];
  for (const fragment of fragments) {
    const now = result.fingerprints.get(fragment.name);
    if (now === undefined) continue;
    if (only !== undefined) console.log(`Covered sources fingerprint: ${now}`);
    if (now !== fragment.confirmed.fingerprint)
      drifted.push(
        `  ${fragmentPath(fragment.name)}: now ${now}, confirmed ${fragment.confirmed.fingerprint} at ${fragment.confirmed.commit}`,
      );
  }
  const engine = fingerprintOf(ENGINE_FILES.map((path) => join(REPO, path)));
  if (engine !== ENGINE_CONFIRMED.fingerprint)
    drifted.push(
      `  ENGINE_CONFIRMED in verification/text-contrast/model.ts: now ${engine}, confirmed ${ENGINE_CONFIRMED.fingerprint} at ${ENGINE_CONFIRMED.commit}`,
    );
  if (drifted.length === 0) {
    console.log('Every covered source matches the fingerprint its model was confirmed against.');
    return;
  }
  console.log(`SOURCES CHANGED since these models were last confirmed (${drifted.length}):`);
  for (const line of drifted) console.log(line);
}

function report(
  result: Result,
  fragments: readonly Fragment[],
  only: string | undefined,
  flags: ReadonlySet<string>,
): number {
  const { palettes, found, recorded } = result;
  if (flags.has('--pairs')) {
    for (const p of [...result.pairs].sort((x, y) => x.min - y.min))
      console.log(
        `${p.min.toFixed(2).padStart(6)}  ${p.mode.padEnd(5)}  ${p.where} | ${p.text} | ${p.on}  (worst: ${p.minPalette})`,
      );
    for (const icon of result.skippedIcons) console.log(`  icon, not measured: ${icon}`);
    for (const line of result.lines) console.log(`  line beside the text, not measured: ${line}`);
    for (const pair of result.systemPairs)
      console.log(`  system colors, the browser picks both, not measured: ${pair}`);
    console.log('');
  }

  const unmeasured = result.systemPairs.length;
  console.log(
    `text-contrast, style ${STYLE}${only === undefined ? '' : ` (${only} only)`}: ${result.pairs.length} text-on-surface pairs, ${result.measurements} measurements over ${palettes} palettes in light and dark.` +
      (unmeasured > 0
        ? ` Not measured: ${unmeasured} ${unmeasured > 1 ? 'pairs' : 'pair'} of text-[CanvasText] on the bg-[Canvas] of the same element, system colors the browser picks.`
        : ''),
  );
  // A fingerprint is of the tree the models were read against. Another style's tree has other text.
  if (isReference()) printSync(result, fragments, only);

  if (result.outcome === 'OUT OF STEP') {
    console.log(`\nOUT OF STEP: the check does not describe the code (${result.problems.length}):`);
    for (const p of result.problems) console.log(`  ${p}`);
    return EXIT[result.outcome];
  }

  const where = findingsShown(only);
  if (flags.has('--record')) {
    const names = only === undefined ? fragments.map((f) => f.name) : [only];
    for (const name of names) {
      const mine = found
        .filter((f) => f.owner === name)
        .map(({ owner: _owner, ...finding }) => finding);
      mkdirSync(findingsDir(), { recursive: true });
      if (mine.length > 0) writeFileSync(findingsPath(name), `${JSON.stringify(mine, null, 2)}\n`);
      else rmSync(findingsPath(name), { force: true });
    }
    console.log(`\nRecorded ${found.length} findings in ${where}.`);
    return 0;
  }

  const { recordedById, open, fresh, gone, moved } = diff(found, recorded);
  if (open.length > 0) {
    console.log(`\nOPEN: ${open.length} pairs below ${AA}:1 that ${where} already records:`);
    print(open, palettes);
  }
  if (fresh.length > 0) {
    console.log(`\nNEW: ${fresh.length} pairs below ${AA}:1 that ${where} does not record:`);
    print(fresh, palettes);
  }
  if (moved.length > 0) {
    console.log(`\nCHANGED: ${moved.length} recorded findings now measure differently:`);
    for (const f of moved) {
      const before = recordedById.get(idOf(f))!;
      console.log(
        `  ${idOf(f)}\n    now ${f.palettes} palettes, worst ${f.worst.toFixed(2)}:1 in ${f.worstPalette}; was ${before.palettes} palettes, worst ${before.worst.toFixed(2)}:1 in ${before.worstPalette}`,
      );
    }
  }
  if (gone.length > 0) {
    console.log(`\nGONE: ${gone.length} recorded findings no longer occur:`);
    print(gone, palettes);
  }

  console.log(
    result.outcome === 'FAIL'
      ? `\nFAIL: the pairs below 4.5:1 in ${STYLE} differ from the recorded findings.`
      : result.outcome === 'PASS'
        ? `\nPASS: every pair reaches 4.5:1 in ${STYLE}.`
        : `\nUNCHANGED: nothing below 4.5:1 in ${STYLE} beyond the ${found.length} open findings.`,
  );
  return EXIT[result.outcome];
}

// ---- Prove -------------------------------------------------------------------------------

/** `text` with the mutation applied, or why it cannot be. */
function mutate(text: string, mutation: Mutation): { text: string } | { refused: string } {
  const count = mutation.find === '' ? 0 : text.split(mutation.find).length - 1;
  if (count !== 1)
    return { refused: `its find text occurs ${count} times in ${mutation.file}, not once` };
  return { text: text.replace(mutation.find, () => mutation.replace) };
}

/** What the mutation made the check say that it did not say before, or why that is not enough. */
function verdict(mutation: Mutation, base: Result, broken: Result): { caught: string } | string {
  if (mutation.expect === 'NEW') {
    const before = new Set(diff(base.found, base.recorded).fresh.map(idOf));
    const added = diff(broken.found, broken.recorded).fresh.filter((f) => !before.has(idOf(f)));
    if (broken.outcome !== 'FAIL' || added.length === 0)
      return `expected NEW, and the check ended ${broken.outcome} with no new pair`;
    const worst = added.reduce((x, y) => (y.worst < x.worst ? y : x));
    return {
      caught: `NEW, ${added.length} pairs, worst ${worst.worst.toFixed(2)}:1: ${worst.where}: ${worst.text} on ${worst.on}`,
    };
  }
  if (mutation.expect === 'READ') {
    const fresh = diff(broken.found, broken.recorded).fresh.length;
    const more = broken.pairs.length - base.pairs.length;
    const accepted = broken.systemPairs.length - base.systemPairs.length;
    if (broken.outcome !== base.outcome || broken.problems.length > 0 || fresh > 0)
      return `expected the form to be read with nothing below 4.5:1, and the check ended ${broken.outcome}${fresh > 0 ? ` with ${fresh} new pairs` : ''}`;
    if (more <= 0 && accepted <= 0)
      return 'expected the form to be read, and the check measured and accepted nothing more than before';
    return {
      caught: `READ, ${broken.pairs.length} pairs measured where ${base.pairs.length} were, ${accepted} more system color pairs accepted, none new below 4.5:1`,
    };
  }
  const before = new Set(base.problems);
  const added = broken.problems.filter((p) => !before.has(p));
  if (broken.outcome !== 'OUT OF STEP' || added.length === 0)
    return `expected OUT OF STEP, and the check ended ${broken.outcome}`;
  return { caught: `OUT OF STEP: ${added[0]}` };
}

const NAME_IN_SOURCE = /(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w-])/g;

/**
 * A look break in the style file of the style in hand, for one model. A text color that a rule
 * of the style gives a part of the model is drawn at 20% opacity: the rule is changed in a copy of
 * the style's map, the files of the model are written again from the source with that map, as
 * `pnpm gen` writes the tree, and the check must report a new pair. The candidates are tried in
 * the order of the rules until the check catches one. That none is caught says the check does not
 * see the colors of the style file: a failure. A model whose files write no `cn-*` name with a
 * text color of its own in this style has nothing to break, and says so. A color that the model
 * lists in `templateNoText` is on an element with no text, so it is no candidate. Nor is a name
 * that only members under `noText` write, such as the empty stars of a rating.
 */
function proveStyle(
  fragment: Fragment,
  named: ReadonlySet<string>,
  base: Result,
  fragments: readonly Fragment[],
  record: (label: string, result: { caught: string } | string) => void,
): void {
  const map = readStyleMap(STYLE, REPO);
  const sources = new Map(
    [...named].map((file) => [file, readFromDisk(join(REPO, SOURCE_UI_DIR, file))] as const),
  );
  const written = (file: string, style: ReadonlyMap<string, readonly string[]>) =>
    moved(
      styledSource(STYLE, file, REPO, SOURCE_UI_DIR, style),
      `${SOURCE_UI_DIR}/${file}`,
      `${treeUiDir(STYLE)}/${file}`,
      STYLE,
    );
  const names = [
    ...new Set([...sources.values()].flatMap((text) => text.match(NAME_IN_SOURCE) ?? [])),
  ];
  const uses = (text: string, name: string) =>
    (text.match(NAME_IN_SOURCE) ?? []).filter((found) => found === name).length;
  /** Every `cn-*` name that `file` writes inside its members under `noText`, once for each use. */
  const withoutText = new Map(
    [...sources].map(([file, text]) => {
      const { classes } = readComponentFile(file, SOURCE_UI_DIR, () => text);
      const members = fragment.noText.filter((entry) => entry.file === file);
      return [
        file,
        members.map((entry) => classes.get(entry.cls)?.members.get(entry.member)?.getText()).join(' '),
      ] as const;
    }),
  );
  const label = `${fragment.name}: a text color of ${styleCssPath(STYLE)} at 20% opacity`;
  let tried = 0;
  for (const name of names) {
    const rule = map.get(name);
    if (!rule) continue;
    for (const cls of colorClasses(rule.join(' '))) {
      if (
        cls.property !== 'text' ||
        cls.variants.length > 0 ||
        cls.paint.kind !== 'token' ||
        cls.paint.alpha < 1
      )
        continue;
      // A color the model declares to be on an element with no text, such as an icon, draws no pair.
      const files = [...sources]
        .filter(([, text]) => (text.match(NAME_IN_SOURCE) ?? []).includes(name))
        .map(([file]) => file);
      if (
        fragment.templateNoText.some((entry) => entry.raw === cls.raw && files.includes(entry.file))
      )
        continue;
      if (files.every((f) => uses(sources.get(f)!, name) === uses(withoutText.get(f)!, name)))
        continue;
      tried++;
      const broken = new Map(map);
      broken.set(
        name,
        rule.map((token) => (token === cls.raw ? `${cls.raw}/20` : token)),
      );
      const texts = new Map(
        [...sources]
          .filter(([, text]) => (text.match(NAME_IN_SOURCE) ?? []).includes(name))
          .map(([file]) => [join(UI_DIR, file), written(file, broken)] as const),
      );
      const read: SourceReader = (p) => texts.get(p) ?? readFromDisk(p);
      const result = verdict(
        { name: label, file: '', find: '', replace: '', expect: 'NEW' },
        base,
        run(fragments, { only: fragment.name, read }),
      );
      if (typeof result === 'string') continue;
      record(label, { caught: `.${name} ${cls.raw} -> ${cls.raw}/20: ${result.caught}` });
      return;
    }
  }
  if (tried === 0)
    console.log(
      `  nothing     ${fragment.name}: no rule of ${styleCssPath(STYLE)} that a file of this model names has a text color of its own, so the style file has nothing to break here`,
    );
  else
    record(
      label,
      `none of the ${tried} text colors that the rules of this model's files have in ${styleCssPath(STYLE)} gave a new pair when it was drawn at 20% opacity`,
    );
}

function prove(fragments: readonly Fragment[], only: string | undefined): number {
  const scope = only === undefined ? fragments : fragments.filter((f) => f.name === only);
  if (scope.length === 0) {
    console.log(`NOT PROVED: there is no ${fragmentPath(only!)}.`);
    return 1;
  }
  let caught = 0;
  let total = 0;
  const missed: string[] = [];
  const record = (label: string, result: { caught: string } | string) => {
    total++;
    if (typeof result === 'string') {
      missed.push(`${label}: ${result}`);
      console.log(`  NOT CAUGHT  ${label}: ${result}`);
    } else {
      caught++;
      console.log(`  caught      ${label} -> ${result.caught}`);
    }
  };

  console.log(
    `text-contrast --prove, style ${STYLE}: each mutation breaks a copy of the source in memory. No file changes.`,
  );
  if (!isReference())
    console.log(
      `  The mutations of the models are text of the ${DOCS_STYLE} tree, and \`--prove\` with no --style applies them. Here each model is proved on a break of ${styleCssPath(STYLE)}.`,
    );
  for (const fragment of scope) {
    const named = new Set<string>();
    const add = (p: Part) => {
      named.add(p.file);
      (p.children ?? []).forEach(add);
    };
    fragment.roots.forEach(add);
    for (const entry of [...fragment.noText, ...fragment.templateNoText]) named.add(entry.file);

    const base = run(fragments, { only: fragment.name });
    proveStyle(fragment, named, base, fragments, record);
    if (!isReference()) continue;
    if (fragment.mutations.length === 0) {
      record(
        fragment.name,
        `${fragmentPath(fragment.name)} lists no mutation, so nothing shows its model can fail`,
      );
      continue;
    }
    for (const mutation of fragment.mutations) {
      const label = `${fragment.name}: ${mutation.name}`;
      const path = join(UI_DIR, mutation.file);
      if (!named.has(mutation.file)) {
        record(label, `${mutation.file} is not a file a part of this fragment names`);
        continue;
      }
      const broken = mutate(readFromDisk(path), mutation);
      if ('refused' in broken) {
        record(label, broken.refused);
        continue;
      }
      const read: SourceReader = (p) => (p === path ? broken.text : readFromDisk(p));
      record(label, verdict(mutation, base, run(fragments, { only: fragment.name, read })));
    }
  }

  if (only === undefined && isReference()) {
    const whole = run(fragments);
    for (const mutation of READER_MUTATIONS) {
      const label = `reader: ${mutation.name}`;
      const path = join(UI_DIR, mutation.file);
      const broken = mutate(readFromDisk(path), mutation);
      if ('refused' in broken) {
        record(label, broken.refused);
        continue;
      }
      const added = new Map(
        Object.entries(mutation.files ?? {}).map(([file, text]) => [join(REPO, file), text]),
      );
      const text = `${broken.text}\n${mutation.declare ?? ''}\n`;
      const read: SourceReader = (p) => (p === path ? text : (added.get(p) ?? readFromDisk(p)));
      // Roots of the case's own stand in for those of the fragment that owns the file.
      const { roots } = mutation;
      const withRoots = roots
        ? fragments.map((f) => (f.name === caseOwner(mutation) ? { ...f, roots } : f))
        : fragments;
      const base = roots ? run(withRoots) : whole;
      const result = run(withRoots, { read });
      record(label, pairsNamed(mutation, result.pairs) ?? verdict(mutation, base, result));
    }

    const entry = join(THEME_DIR, 'index.ts');
    const imported = run(fragments);
    const base = run(fragments, { engine: loadEngine(entry, readFromDisk) });
    const same =
      JSON.stringify([imported.found, imported.problems, imported.measurements]) ===
      JSON.stringify([base.found, base.problems, base.measurements]);
    if (same)
      console.log('  same        engine: the copy held in memory measures as the imported one');
    else {
      total++;
      missed.push(
        'engine: the copy held in memory and the imported one give different results. Fix loadEngine() in verification/text-contrast/engine.ts',
      );
    }
    for (const mutation of ENGINE_MUTATIONS) {
      const label = `engine: ${mutation.name}`;
      const path = join(THEME_DIR, mutation.file);
      const broken = mutate(readFromDisk(path), mutation);
      if ('refused' in broken) {
        record(label, broken.refused);
        continue;
      }
      const read: SourceReader = (p) => (p === path ? broken.text : readFromDisk(p));
      record(label, verdict(mutation, base, run(fragments, { engine: loadEngine(entry, read) })));
    }
  }

  if (caught === total) {
    console.log(`\nPROVED ${caught}/${total} in ${STYLE}${isReference() ? ': the mutations of the models, and a break of the style file' : ': a break of the style file'}`);
    return 0;
  }
  console.log(`\nNOT PROVED in ${STYLE}: ${caught}/${total} caught. Not caught:`);
  for (const line of missed) console.log(`  ${line}`);
  return 1;
}

// ---- Command line ------------------------------------------------------------------------

function usage(wrong: string): number {
  console.log(`${wrong}\nSee the commands at the top of verification/text-contrast/check.ts.`);
  return 2;
}

/** Every fragment, with the compiled stylesheet that `run()` reads. */
export async function load(): Promise<Fragment[]> {
  const fragments = await loadFragments();
  cascade = await loadCascade(REPO);
  cascadeProblems = await checkCascade(cascade);
  return fragments;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const flags = new Set<string>();
  let only: string | undefined;
  let style: string = DOCS_STYLE;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--only') only = args[++i];
    else if (arg === '--style') style = args[++i] ?? '';
    else if (arg === '--menu-accent') {
      const accent = args[++i];
      if (accent !== 'subtle' && accent !== 'bold') return usage('--menu-accent needs subtle or bold');
      MEASURED = { menuAccent: accent };
    }
    else if (['--pairs', '--record', '--prove'].includes(arg)) flags.add(arg);
    else return usage(`unknown argument ${arg}`);
  }
  if (args.includes('--only') && (only === undefined || only.startsWith('--')))
    return usage('--only needs a component name, such as --only badge');
  if (style !== 'all' && !isStyle(style))
    return usage(`--style needs one of ${STYLES.join(', ')}, or all, not "${style}"`);
  if (flags.has('--prove') && flags.size > 1)
    return usage('--prove runs on its own, or with --only <name> and --style <style>');
  if (MEASURED.menuAccent === 'bold' && (flags.has('--record') || flags.has('--prove')))
    return usage('--menu-accent bold measures and compares. The findings and the mutations are those of the subtle accent, the default.');
  if (flags.has('--record') && style === 'all')
    return usage(
      '--record writes the findings of one style. Read what it would accept in each style first, then record that style with --style <style>.',
    );

  const fragments = await load();
  let code = 0;
  for (const one of style === 'all' ? STYLES : [style as StyleName]) {
    useStyle(one);
    if (style === 'all') console.log(`${one === STYLES[0] ? '' : '\n'}---- style ${one} ----`);
    const ended = flags.has('--prove')
      ? prove(fragments, only)
      : report(run(fragments, { only }), fragments, only, flags);
    code = Math.max(code, ended);
  }
  if (style === 'all')
    console.log(
      code === 0
        ? `\nALL STYLES: ${STYLES.length} of ${STYLES.length} ended with exit 0.`
        : `\nALL STYLES: at least one style did not end with exit 0. The worst exit is ${code}.`,
    );
  return code;
}

// A test imports run() and load(), and must not start the command.
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url))
  Promise.resolve()
    .then(ensureTrees)
    .then(main)
    .then(
      (code) => process.exit(code),
      (error: Error) => {
        console.log(`\nOUT OF STEP: the check does not describe the code (1):\n  ${error.message}`);
        process.exit(2);
      },
    );
