// Writes the stylesheet that makes a registry component, which is drawn in the nova style, look
// like shadcn's new-york-v4 component inside an element with the class `style-new-york-v4`.
// ui.shadcn.com draws its blocks, charts and example apps in new-york-v4, and the docs app draws
// the same pages with the registry components.
//
// It is run by hand and its output is checked in. Three files in projects/docs/src/styles:
//   style-new-york-v4.generated.css  the rules derived from a clone of shadcn-ui/ui, as Tailwind source
//   style-new-york-v4.source.css     written by hand: imports the derived rules, adds what no class list gives
//   style-new-york-v4.css            the stylesheet the docs app loads as text
//
//   pnpm exec tsx scripts/gen-style-new-york-v4.ts --clone <path to apps/v4> [--report]   derive and compile
//   pnpm exec tsx scripts/gen-style-new-york-v4.ts                                        compile only
//
// Compile again after an edit of the source, and after a block or a docs page passes a component
// a class it did not pass before. gen-style-new-york-v4.test.ts fails until the file is current.
//
// The stylesheet is in neither stylesheet of the docs app: pages/style-new-york-v4.ts loads it
// with the first page that draws in the style, and puts it after the app's own. It is about
// 120 kB, 15 kB compressed, and content.css has a limit.
//
// For each `data-slot` both styles draw it reads two class lists: new-york-v4's, from
// registry/new-york-v4/ui/<name>.tsx, and nova's, from projects/registry/shadcn-classes.json in
// the form the Angular parts write it (the house table of verification/class-fidelity). The
// tokens the lists share need no rule. The others become rules of three kinds:
//
//   add     A token only new-york-v4 writes is applied in `@layer components`, so every utility
//           class on the element still beats it, as a consumer's class beats a component's own
//           class upstream.
//   undo    A token only nova writes is undone in `@layer utilities` with `revert-layer`, by a
//           rule that names the token and weighs what the token's own rule weighs:
//           `:where(.style-new-york-v4 [data-slot=card]).ring-1`. It wins by coming later.
//           `override()` drops a component's token when the consumer passes a class for the same
//           property, so the rule matches only where the nova value would still draw.
//   again   `revert-layer` takes every utility of that property off the element, so the classes
//           the blocks and pages write are written once more after the undoing rules. See
//           `reasserted`.
//
// A cva variant is keyed on the data attribute of its axis: `[data-variant=outline]`.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss, { type AtRule, type ChildNode, type Container, type Rule } from 'postcss';
import { housed } from '../verification/class-fidelity/compare';
import { variantsOf } from '../verification/class-fidelity/house';
import { CLASSES_PATH, readReactClasses, type ShadcnClasses, type ShadcnPart } from './gen-shadcn-classes';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** The rules this script derives, as Tailwind source. */
export const GENERATED_PATH = 'projects/docs/src/styles/style-new-york-v4.generated.css';
/** Written by hand: it imports the derived rules and holds the few rules no class list gives. */
export const SOURCE_PATH = 'projects/docs/src/styles/style-new-york-v4.source.css';
/** What the docs app loads: the source compiled to plain CSS. */
export const STYLE_PATH = 'projects/docs/src/styles/style-new-york-v4.css';
export const SCOPE = 'style-new-york-v4';
const UI = 'registry/new-york-v4/ui';

/** The components the blocks, the charts and the example apps of upstream draw. */
const COMPONENTS = [
  'avatar',
  'badge',
  'breadcrumb',
  'button',
  'calendar',
  'card',
  'chart',
  'checkbox',
  'dialog',
  'drawer',
  'dropdown-menu',
  'field',
  'input',
  'label',
  'popover',
  'select',
  'separator',
  'sheet',
  'sidebar',
  'skeleton',
  'switch',
  'table',
  'tabs',
  'toggle',
  'toggle-group',
  'tooltip',
];

/**
 * Utilities the layer leaves alone. Motion: the registry draws enter, exit and press with its own
 * motion foundation, and tw-animate-css is not installed. The others draw nothing by themselves.
 */
const SKIP_UTILITY = /^(motion-|animate-|duration-|ease-|delay-|transition|fade-|zoom-|slide-|origin-|will-change|outline-hidden$|outline-none$|select-none$|group\/|peer\/|peer$|group$|@container|cn-)/;
/** States a visitor rarely meets on these pages. Leaving them in nova keeps the stylesheet small. */
const SKIP_VARIANT = /^(focus|focus-visible|focus-within|aria-invalid|data-invalid|data-disabled|disabled|aria-disabled|data-pending|not-data-pending|selection|file|active|data-starting-style|data-ending-style|data-instant|rtl|ltr|group-data-\[disabled=true\](\/[\w-]+)?|peer-disabled|group-has-data-disabled(\/[\w-]+)?|has-data-disabled|has-disabled|supports-.*|data-popup-open|in-data-\[slot=button-group\]|\[a&?\]|aria-expanded)$/;

/** Radix state attributes as the ui-sdk parts write them. */
/** A pressed toggle. The Angular part writes `data-pressed`, and shadcn-classes.json has the React form of it. */
const PRESSED = /data-\[state=on\]/g;
const localVariant = (token: string) =>
  token
    .replace(/data-\[state=(open|closed|checked|unchecked|indeterminate)\]/g, 'data-$1')
    .replace(/data-\[state=active\]/g, 'data-[selected]')
    .replace(PRESSED, 'data-pressed')
    .replace(/data-\[(disabled|placeholder|highlighted|inset)\]/g, 'data-$1')
    .replace(/data-\[(disabled|inset|active)=true\]/g, 'data-$1')
    .replace(/\[&>\*\]:/g, '*:')

/**
 * Tokens of new-york-v4 the layer does not apply, by slot. The reader lists every string of a
 * part, also the ones a prop chooses between in script (`side === "left" ? "left-0" : "right-0"`),
 * and applying both sides at once would be wrong. Nova's part draws these from a data attribute.
 */
const NOT_APPLIED: Readonly<Record<string, RegExp>> = {
  'sidebar-container': /(^|:)(start|end)-/,
  'sheet-content': /^(inset-[xy]-0|(start|end|top|bottom)-0|h-full|h-auto|w-3\/4|border-[sebt])$/,
  'sidebar-menu-sub-button': /^text-(xs|sm)$/,
  'drawer-content': /^data-\[vaul-/,
};
/** Tokens of nova the layer leaves in place, by slot: the other half of the rows above, and nova's drawer, which swipes on another attribute than vaul's. */
const NOT_UNDONE: Readonly<Record<string, RegExp>> = {
  'sidebar-container': /^data-\[side=/,
  'sheet-content': /^data-\[side=/,
  'sidebar-menu-sub-button': /^data-\[size=(md|sm)\]:text-/,
  'drawer-content': /^data-\[swipe-|^data-nested-open:|^(min-h-0|flex-1|overflow-hidden|overscroll-contain|rounded-\[inherit\]|select-text)$/,
};

/**
 * Where the Angular part of a slot is not `[data-slot=<slot>]`: a ui-sdk primitive names its own
 * slot (`menu-content`, `tabs-tab`), and a part that is a Button, a Toggle or a menu trigger takes
 * that primitive's slot. A sidebar part keeps shadcn's `data-sidebar`, and Button and Badge are
 * known by the `group/*` class of their base, which a trigger styled as a button also carries.
 * `none` is a slot the layer leaves alone.
 */
const LOCAL: Readonly<Record<string, string>> = {
  button: '.group\\/button',
  badge: '.group\\/badge',
  'breadcrumb-link': '[data-slot=breadcrumb-item] > a',
  'dialog-overlay': '[data-slot=dialog-backdrop]',
  'dialog-content': '[data-slot=dialog-content]:not([data-side])',
  'drawer-overlay': '[data-slot=drawer-backdrop]',
  'dropdown-menu-content': '[data-slot=menu-content]',
  'dropdown-menu-sub-content': '[data-slot=menu-content] [data-slot=menu-content]',
  'dropdown-menu-group': '[data-slot=menu-group]',
  'dropdown-menu-label': '[data-slot=menu-group-label]',
  'dropdown-menu-item': '[data-slot=menu-item]',
  'dropdown-menu-checkbox-item': '[data-slot=menu-checkbox-item]',
  'dropdown-menu-radio-item': '[data-slot=menu-radio-item]',
  'dropdown-menu-separator': '[data-slot=menu-separator]',
  'dropdown-menu-shortcut': '[data-slot=menu-shortcut]',
  'dropdown-menu-sub-trigger': '[data-slot=menu-trigger][role=menuitem]',
  'sheet-overlay': 'none',
  'sheet-content': '[data-slot=dialog-content][data-side]',
  'sheet-title': 'none',
  'sheet-description': 'none',
  // Nova's trigger is a Button of size icon-sm, and new-york-v4's passes `size-7`. The second attribute lets it beat the rule of that size.
  'sidebar-trigger': '[data-sidebar=trigger][data-size]',
  'sidebar-rail': '[data-sidebar=rail]',
  'sidebar-input': '[data-sidebar=input]',
  // The sidebar's input passes `h-8` in new-york-v4 and has it in its own classes in nova.
  input: '[data-slot=input]:not([data-sidebar])',
  'sidebar-separator': '[data-sidebar=separator]',
  'sidebar-group-action': '[data-sidebar=group-action]',
  'sidebar-menu-button': '[data-sidebar=menu-button]',
  'sidebar-menu-action': '[data-sidebar=menu-action]',
  'sidebar-menu-sub-button': '[data-sidebar=menu-sub-button]',
  'tabs-trigger': '[data-slot=tabs-tab]',
  'tabs-content': '[data-slot=tabs-panel]',
  'toggle-group-item': '[data-slot=toggle-group] [data-slot=toggle]',
};

const FONT_SIZES = ['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl'];

/** Where the classes a consumer passes to a component inside the style are written. */
const CONSUMERS = ['projects/registry/src/blocks', 'projects/docs/src/app/pages'];

/** The attribute a variant's value is known by: `size=sm` is `[data-size=sm]`. */
function conditionOf(key: string): string {
  if (!key) return '';
  const [axis, value] = key.split('=');
  return `[data-${axis}=${/^[a-z][\w-]*$/.test(value!) ? value : `'${value}'`}]`;
}

interface Segment {
  /** `''` for the base, `variant=outline` for a cva value. */
  readonly key: string;
  readonly theirs: string[];
  readonly ours: string[];
}

interface SlotTokens {
  readonly base: Set<string>;
  readonly variants: Record<string, Record<string, string[]>>;
}

function slotsOf(parts: Readonly<Record<string, ShadcnPart>>, house: (tokens: readonly string[]) => string[], slotOfPart?: (part: string, index: number, count: number) => string | undefined): Map<string, SlotTokens> {
  const out = new Map<string, SlotTokens>();
  for (const [name, part] of Object.entries(parts)) {
    const elements = (part.elements ?? []).filter((element) => !element.attribute);
    for (const [index, element] of elements.entries()) {
      const slotName = element.slot ?? slotOfPart?.(name, index, elements.length);
      if (!slotName) continue;
      const slot = out.get(slotName) ?? { base: new Set<string>(), variants: {} };
      out.set(slotName, slot);
      for (const token of house(element.tokens)) slot.base.add(token);
      for (const call of element.calls ?? []) {
        const cva = parts[call];
        if (!cva) continue;
        for (const token of house(cva.base ?? [])) slot.base.add(token);
        for (const [axis, values] of Object.entries(cva.variants ?? {})) {
          const into = (slot.variants[axis] ??= {});
          for (const [value, tokens] of Object.entries(values)) into[value] = house(tokens);
        }
      }
    }
  }
  return out;
}

const utilityOf = (token: string) => variantsOf(token).at(-1)!.replace(/^!|!$/g, '');
const kept = (token: string) => !SKIP_UTILITY.test(utilityOf(token)) && !variantsOf(token).slice(0, -1).some((variant) => SKIP_VARIANT.test(variant));

const CLASS = /\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-])+)/i;
const unescaped = (name: string) => name.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

interface Compiled {
  /** The token's rules as Tailwind writes them in `@layer utilities`. */
  readonly rules: (Rule | AtRule)[];
  readonly escaped: string;
  /** Every property a rule of the token declares. */
  readonly properties: Set<string>;
}

interface Tailwind {
  readonly compile: (css: string, options: { base: string; onDependency: (path: string) => void }) => Promise<{ build: (candidates: string[]) => string }>;
  readonly optimize: (css: string, options: { minify: boolean }) => { code: string };
}
/** The compiler @tailwindcss/postcss runs in the docs build. It is that package's dependency and not this repo's. */
const tailwind = () => createRequire(join(ROOT, 'node_modules/@tailwindcss/postcss/package.json'))('@tailwindcss/node') as Tailwind;

async function compileTokens(tokens: readonly string[]): Promise<Map<string, Compiled>> {
  const { compile } = tailwind();
  const compiler = await compile(`@import './shared.css';\n@import './site-tokens.css';`, { base: join(ROOT, 'projects/docs/src'), onDependency: () => undefined });
  const css = compiler.build([...tokens]);
  const compiled = new Map<string, Compiled>();
  const escapedOf = new Map(tokens.map((token) => [token, `.${token.replace(/[^\w-]/g, '\\$&')}`]));
  /** Tailwind writes the tokens of one breakpoint or of `hover:` in one at-rule. Each rule in it is one token's. */
  const units = (node: ChildNode, wrap: (inner: Rule | AtRule) => Rule | AtRule): (readonly [Rule, Rule | AtRule])[] => {
    if (node.type === 'rule') return [[node, wrap(node.clone())]];
    if (node.type !== 'atrule' || !node.nodes) return [];
    return node.nodes.flatMap((child) =>
      units(child, (inner) => {
        const shell = node.clone();
        shell.removeAll();
        shell.append(inner);
        return wrap(shell);
      }),
    );
  };
  postcss.parse(css).walkAtRules('layer', (layer) => {
    if (layer.params !== 'utilities') return;
    layer.each((node) => {
      for (const [rule, whole] of units(node, (inner) => inner)) {
        let token: string | undefined;
        for (const [candidate, escaped] of escapedOf) {
          const at = rule.selector.indexOf(escaped);
          if (at < 0 || /[\w\\-]/.test(rule.selector[at + escaped.length] ?? '')) continue;
          if (!token || candidate.length > token.length) token = candidate;
        }
        if (!token) continue;
        const entry = compiled.get(token) ?? { rules: [], escaped: escapedOf.get(token)!, properties: new Set<string>() };
        compiled.set(token, entry);
        entry.rules.push(whole);
        whole.walkDecls((decl) => void entry.properties.add(decl.prop));
      }
    });
  });
  return compiled;
}

/** A composing property, such as the `box-shadow` of `ring-1`, reads a variable the same rule sets. Undoing the variable is enough, and undoing the property would also undo a `shadow-*` the styles share. */
const composes = (rule: Container, value: string) => {
  let found = false;
  rule.each((node) => {
    if (node.type === 'decl' && node.prop.startsWith('--tw-') && value.includes(`var(${node.prop})`)) found = true;
  });
  return found;
};

/** The rule with each declaration turned into `revert-layer`, or into `values[prop]`. `only` keeps those properties alone. */
function undone(rule: Rule | AtRule, values: ReadonlyMap<string, string>, only?: ReadonlySet<string>): Rule | AtRule {
  const copy = rule.clone();
  const visit = (container: Container) => {
    container.each((node: ChildNode) => {
      if (node.type === 'decl') {
        if ((only && !only.has(node.prop)) || composes(container, node.value)) node.remove();
        else node.value = values.get(node.prop) ?? 'revert-layer';
      } else if (node.type === 'rule' || node.type === 'atrule') {
        visit(node);
        if (!node.nodes?.length) node.remove();
      } else node.remove();
    });
  };
  visit(copy);
  return copy;
}

const print = (rule: Rule | AtRule) => rule.toString().replace(/\s+/g, ' ');
/** Puts the token's class on the element the enclosing rule selects. */
const anchor = (node: Rule | AtRule, from: string, to: string) => {
  if (node.type === 'rule') node.selector = node.selector.replace(from, to);
  else node.walkRules((rule) => void (rule.selector = rule.selector.replace(from, to)));
};

/** The properties one class of a consumer can set in place of another's: `px-0` sets part of what `p-4` sets. */
const family = (prop: string) =>
  [/^padding/, /^margin/, /^border.*radius$/, /^border.*width$/, /^border.*color$/, /^(inset|top|right|bottom|left)/, /^(row-|column-)?gap$/, /^(min-|max-)?(width|inline-size)$/, /^(min-|max-)?(height|block-size)$/]
    .find((pattern) => pattern.test(prop))
    ?.source ?? prop;

/**
 * Rules that put a consumer's class back after the rules that undo a nova token.
 *
 * A rule that undoes a token weighs what the token's own rule weighs, and wins because the
 * stylesheet comes after the app's. It rolls the property back for the whole utilities layer, so
 * it also takes the value of a consumer's class that `override()` left beside nova's token: the
 * `lg:max-w-[800px]` of a dialog whose nova width holds at `sm:`, or the `h-8 w-8` of a button
 * whose nova size is `size-8`. So each class a block or a page writes is written once more after
 * the undoing rules, in Tailwind's order and with its own weight, for the components that have a
 * property of its family undone. A component where that very class is nova's and is undone is left
 * out, unless the consumer wrote the class too: `override()` then leaves one copy, and nothing but
 * its place tells whose it is. A class the template gives an element comes first in its `class`,
 * before those the component adds, so the element is known by a `class` that starts with what a
 * block or a page writes on an element with a `t0` directive. The rules name the classes the files under CONSUMERS write, so a block that passes a new one
 * needs the script run again, and gen-style-new-york-v4.test.ts fails until it is.
 *
 * The rules are nested and stay nested in the stylesheet, which keeps each list of components to
 * one copy. A browser without CSS nesting drops them and draws those few classes as nova does.
 */
export async function reasserted(root: string = ROOT): Promise<string> {
  /** The components each family of properties is undone on, and those each token is undone on. */
  const byFamily = new Map<string, Set<string>>();
  const byToken = new Map<string, Set<string>>();
  postcss.parse(readFileSync(join(root, GENERATED_PATH), 'utf8')).walkAtRules('layer', (layer) => {
    if (layer.params !== 'utilities') return;
    layer.each((slot) => {
      if (slot.type !== 'rule') return;
      const where = new RegExp(`^:where\\(\\.${SCOPE} (.*)\\)$`).exec(slot.selector)?.[1];
      if (!where) throw new Error(`${GENERATED_PATH}: ${slot.selector} is not a :where() of the style`);
      const add = (map: Map<string, Set<string>>, key: string) => void map.set(key, (map.get(key) ?? new Set<string>()).add(where));
      slot.walkDecls((decl) => add(byFamily, family(decl.prop)));
      slot.walkRules((inner) => {
        const match = inner.selector.includes('&') && CLASS.exec(inner.selector.slice(inner.selector.indexOf('&') + 1));
        if (match) add(byToken, unescaped(match[1]!));
      });
    });
  });
  const { Scanner } = createRequire(join(root, 'node_modules/@tailwindcss/postcss/package.json'))('@tailwindcss/oxide') as {
    Scanner: new (options: { sources: { base: string; pattern: string; negated: boolean }[] }) => { scan: () => string[] };
  };
  const moves = (variant: string) => /^(\*\*?|before|after|placeholder|file|\[.*&.*[ _>+~].*\])$/.test(variant);
  const written = new Scanner({ sources: CONSUMERS.map((folder) => ({ base: join(root, folder), pattern: '**/*.ts', negated: false })) })
    .scan()
    // A class that styles a child or a pseudo-element sets nothing on the component itself.
    .filter((token) => !variantsOf(token).slice(0, -1).some(moves));
  /** What the consumers write in the `class` of an element that has a component on it, by each class in it that nova also has and the style undoes. */
  const literals = new Map<string, Set<string>>();
  for (const file of CONSUMERS.flatMap((folder) => sourcesUnder(join(root, folder)))) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\sclass="([^"]*)"/g)) {
      const from = text.lastIndexOf('<', match.index);
      const to = text.slice(match.index).search(/[^=]>/);
      if (from < 0 || to < 0 || !/\st0[A-Z]/.test(text.slice(from, match.index + to))) continue;
      const literal = match[1]!.trim().split(/\s+/);
      for (const token of literal) if (byToken.has(token)) literals.set(token, (literals.get(token) ?? new Set<string>()).add(literal.join(' ')));
    }
  }
  const list = (selectors: readonly string[]) => (selectors.length === 1 ? selectors[0]! : `:is(${selectors.join(', ')})`);
  // compileTokens gives the classes in Tailwind's order, which decides between two classes of one element.
  const classes = [...(await compileTokens(written))].map(([token, entry]) => ({ token, entry, families: [...new Set([...entry.properties].map(family))] }));
  // Two classes that can set one property are written under one list of components, so their order holds. `size-8` joins the classes of width with those of height.
  const joined = new Map<string, string>();
  const root_ = (name: string): string => (joined.get(name) === undefined || joined.get(name) === name ? name : root_(joined.get(name)!));
  for (const { families } of classes) for (const name of families) joined.set(root_(name), root_(families[0]!));
  const groups = new Map<string, { components: Set<string>; lines: string[] }>();
  for (const { token, entry, families } of classes) {
    const key = root_(families[0]!);
    const group = groups.get(key) ?? { components: new Set<string>(), lines: [] };
    groups.set(key, group);
    for (const name of families) for (const component of byFamily.get(name) ?? []) group.components.add(component);
    const nova = [...(byToken.get(token) ?? [])];
    for (const rule of entry.rules) {
      const copy = rule.clone();
      anchor(copy, entry.escaped, `&${entry.escaped}${nova.length ? `:not(:where(.${SCOPE} ${list(nova)}))` : ''}`);
      group.lines.push(`    ${print(copy)}`);
      const given = [...(literals.get(token) ?? [])].sort().map((literal) => `[class^="${literal.replace(/[\\"]/g, '\\$&')}"]`);
      if (!given.length) continue;
      const theirs = rule.clone();
      anchor(theirs, entry.escaped, `&${entry.escaped}:where(${given.join(', ')})`);
      group.lines.push(`    ${print(theirs)}`);
    }
  }
  const lines = [...groups.values()].filter((group) => group.components.size).flatMap((group) => [`  :where(.${SCOPE} ${list([...group.components].sort())}) {`, ...group.lines, '  }']);
  return ['@layer utilities {', ...lines, '}', ''].join('\n');
}

function sourcesUnder(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sourcesUnder(join(folder, entry.name)) : /\.ts$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name) ? [join(folder, entry.name)] : [],
  );
}

/** The stylesheet the docs app loads: the source compiled by Tailwind and minified as the build would write it, then the reasserted classes. */
export async function compileStyle(root: string = ROOT): Promise<string> {
  const { compile, optimize } = tailwind();
  const base = dirname(join(root, SOURCE_PATH));
  const compiler = await compile(readFileSync(join(root, SOURCE_PATH), 'utf8'), { base, onDependency: () => undefined });
  const nested = (await reasserted(root))
    .replace(/\s*([{};])\s*/g, '$1')
    .replace(/: /g, ':')
    .replace(/;}/g, '}');
  return `/* Compiled from style-new-york-v4.source.css by scripts/gen-style-new-york-v4.ts. Do not edit: run the script again. */\n${optimize(compiler.build([]), { minify: true }).code}\n${nested}\n`;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const clone = args.includes('--clone') ? args[args.indexOf('--clone') + 1] : undefined;
  if (clone && !existsSync(join(clone, UI))) {
    console.log(`${clone} does not hold ${UI}/.`);
    return 2;
  }
  if (clone) await run(clone, args.includes('--report'));
  else console.log(`kept ${GENERATED_PATH}: pass --clone <path to shadcn-ui/ui apps/v4> to derive it again.`);
  const css = await compileStyle();
  writeFileSync(join(ROOT, STYLE_PATH), css);
  console.log(`wrote ${STYLE_PATH}: ${css.length} bytes`);
  return 0;
}

async function run(clone: string, report: boolean): Promise<number> {
  const classes = JSON.parse(readFileSync(join(ROOT, CLASSES_PATH), 'utf8')) as ShadcnClasses;
  const notes: string[] = [];
  const bySlot = new Map<string, Segment[]>();

  for (const name of COMPONENTS) {
    const unread: string[] = [];
    const theirParts = readReactClasses(`${name}.tsx`, readFileSync(join(clone, UI, `${name}.tsx`), 'utf8'), unread);
    const theirs = slotsOf(theirParts, (tokens) => housed(tokens.map(localVariant), {}));
    // A ui-sdk part that takes its `data-slot` from the primitive has the slot of new-york-v4's part of the same name.
    // The first element is the part's root in both. The others pair up when both parts have as many.
    const slotOfPart = (part: string, index: number, count: number) => {
      const elements = (theirParts[part]?.elements ?? []).filter((element) => !element.attribute);
      return index === 0 || elements.length === count ? elements[index]?.slot : undefined;
    };
    const ours = slotsOf(classes.components[name]?.parts ?? {}, (tokens) => housed(tokens, classes.rules).map((token) => token.replace(PRESSED, 'data-pressed')), slotOfPart);
    for (const line of unread) notes.push(`unread ${line}`);
    for (const [slot, their] of theirs) {
      const our = ours.get(slot);
      if (!our) {
        notes.push(`${name}: [data-slot=${slot}] is only in new-york-v4`);
        continue;
      }
      const segments = bySlot.get(slot) ?? [];
      bySlot.set(slot, segments);
      segments.push({ key: '', theirs: [...their.base], ours: [...our.base] });
      for (const axis of Object.keys(their.variants)) {
        for (const [value, tokens] of Object.entries(their.variants[axis]!)) {
          const local = our.variants[axis]?.[value];
          if (!local) notes.push(`${name}: [data-slot=${slot}] ${axis}=${value} is only in new-york-v4`);
          segments.push({ key: `${axis}=${value}`, theirs: tokens, ours: local ?? [] });
        }
      }
    }
    for (const slot of ours.keys()) if (!theirs.has(slot)) notes.push(`${name}: [data-slot=${slot}] is only in nova`);
  }

  const every = new Set<string>();
  for (const segments of bySlot.values()) for (const segment of segments) for (const token of [...segment.theirs, ...segment.ours]) every.add(token);
  const compiled = await compileTokens([...every]);
  const draws = (token: string) => kept(token) && compiled.has(token);
  for (const token of every) if (kept(token) && !compiled.has(token)) notes.push(`no rule: ${token}`);
  const props = (token: string) => compiled.get(token)?.properties ?? new Set<string>();
  const shares = (a: string, b: string) => [...props(a)].filter((prop) => !prop.startsWith('--tw-') && props(b).has(prop));
  const plain = (token: string) => variantsOf(token).length === 1;
  /** Whether a variant puts the rule on another element or on a pseudo-element, where the element's own value says nothing. */
  const moves = (token: string) => variantsOf(token).slice(0, -1).some((variant) => /^(\*\*?|before|after|placeholder|\[.*&.*[ _>+~].*\])$/.test(variant));
  /** What an unconditional token declares for a property, when its rule is one flat list. */
  const valueOf = (token: string, prop: string) => {
    const rules = compiled.get(token)?.rules ?? [];
    let value: string | undefined;
    if (rules.length === 1 && rules[0]!.type === 'rule') rules[0]!.each((node) => void (node.type === 'decl' && node.prop === prop && (value = node.value)));
    return value;
  };

  const adds: string[] = [];
  const removes = new Map<string, string[]>();
  const removal = (selector: string, body: string) => removes.set(body, [...(removes.get(body) ?? []), selector]);
  let added = 0;
  let removed = 0;

  for (const [slot, segments] of bySlot) {
    const local = LOCAL[slot] ?? `[data-slot=${slot}]`;
    if (local === 'none') continue;
    const base = segments.find((segment) => segment.key === '')!;
    const addLines: string[] = [];
    for (const segment of segments) {
      const condition = conditionOf(segment.key);
      const theirs = new Set(segment.key ? [...base.theirs, ...segment.theirs] : segment.theirs);
      const ours = new Set(segment.key ? [...base.ours, ...segment.ours] : segment.ours);
      // `[.border-t]:pt-6` asks whether the consumer passed `border-t`. Where nova's own classes have it, the element always has it, so the token is left out.
      const asksOwn = (token: string) => variantsOf(token).slice(0, -1).some((variant) => /^\[\.[\w-]+\]$/.test(variant) && ours.has(variant.slice(2, -1)));
      for (const token of segment.theirs) if (asksOwn(token)) notes.push(`[${slot}] ${token} is left out: nova's part has the class it asks for`);
      const add = segment.theirs.filter((token) => !ours.has(token) && draws(token) && !NOT_APPLIED[slot]?.test(token) && !asksOwn(token));
      const remove = segment.ours.filter((token) => !theirs.has(token) && draws(token) && !NOT_UNDONE[slot]?.test(token));
      const common = [...theirs].filter((token) => ours.has(token) && draws(token));
      if (report && (add.length || remove.length)) console.log(`[${slot}]${condition}\n  + ${add.join(' ')}\n  - ${remove.join(' ')}`);
      added += add.length;
      removed += remove.length;
      // tailwind-merge drops a component's `leading-*` when the consumer passes a font size, and `override()` keeps it. A font size nova's part has itself is not the consumer's.
      const leading = condition ? [] : add.filter((token) => /^leading-/.test(token));
      const rest = add.filter((token) => !leading.includes(token));
      if (rest.length) addLines.push(condition ? `&${condition} { @apply ${rest.join(' ')}; }` : `@apply ${rest.join(' ')};`);
      if (leading.length) addLines.push(`&:not(${FONT_SIZES.filter((size) => !ours.has(size)).map((size) => `.${size}`).join(', ')}) { @apply ${leading.join(' ')}; }`);

      for (const token of remove) {
        const entry = compiled.get(token)!;
        // Where the styles share an unconditional token for the same property, the nova token gives way to it and not to nothing.
        const values = new Map<string, string>();
        for (const prop of entry.properties) {
          // A token that styles a child gives way to the shared token that styles the same child: the 14px icon of a small button to the 16px icon of every button.
          const target = variantsOf(token).slice(0, -1).join(':');
          const sameTarget = (other: string) => (moves(token) ? moves(other) && variantsOf(other).slice(0, -1).join(':') === target : !moves(other));
          if (add.some((other) => props(other).has(prop) && sameTarget(other))) continue;
          const shared = common.filter((other) => props(other).has(prop) && sameTarget(other) && (moves(token) || plain(other))).at(-1);
          const found = shared && valueOf(shared, prop);
          if (found && (moves(token) ? condition : !plain(token) || condition)) values.set(prop, found);
        }
        // nova's `border` is on every button and new-york-v4's on the outline one, which keeps it.
        const kept = segment.key
          ? ''
          : segments
              .filter((other) => other.key && other.theirs.includes(token))
              .map((other) => `:not(${conditionOf(other.key)})`)
              .join('');
        for (const rule of entry.rules) {
          const copy = undone(rule, values);
          if (!copy.nodes?.length) continue;
          anchor(copy, entry.escaped, `&${entry.escaped}`);
          removal(`${local}${condition}${kept}`, print(copy));
        }
      }

      // A new-york-v4 token that holds in one state only must beat a shared token that always holds: `data-[size=sm]:h-8` over `h-9`.
      // A token of the base meets the shared tokens of every variant too: `data-pressed:bg-accent` over the `bg-transparent` of an outline toggle.
      const met = [{ condition, tokens: common }];
      if (!segment.key) {
        for (const other of segments) {
          if (other.key) met.push({ condition: conditionOf(other.key), tokens: other.theirs.filter((token) => other.ours.includes(token) && draws(token)) });
        }
      }
      for (const token of add) {
        if ((plain(token) && !condition) || moves(token)) continue;
        for (const { condition: where, tokens } of met) {
          for (const other of tokens) {
            if (!plain(other)) continue;
            const shared = shares(token, other);
            if (!shared.length) continue;
            for (const rule of compiled.get(token)!.rules) {
              const copy = undone(rule, new Map(), new Set(shared));
              if (!copy.nodes?.length) continue;
              anchor(copy, compiled.get(token)!.escaped, `&${compiled.get(other)!.escaped}`);
              removal(`${local}${where}`, print(copy));
            }
          }
        }
      }
    }
    if (addLines.length) adds.push(`    ${local} { ${addLines.join(' ')} }`);
  }

  const removeLines = [...removes].map(([body, selectors]) => {
    const unique = [...new Set(selectors)];
    return `  :where(.${SCOPE} ${unique.length === 1 ? unique[0] : `:is(${unique.join(', ')})`}) { ${body} }`;
  });
  const css = [
    `/* Generated by scripts/gen-style-new-york-v4.ts from shadcn-ui/ui apps/v4/${UI} and ${CLASSES_PATH}. Do not edit: run the script again. style-new-york-v4.source.css imports it. */`,
    '@layer components {',
    `  .${SCOPE} {`,
    ...adds,
    '  }',
    '}',
    '@layer utilities {',
    ...removeLines,
    '}',
    '',
  ].join('\n');
  mkdirSync(dirname(join(ROOT, GENERATED_PATH)), { recursive: true });
  writeFileSync(join(ROOT, GENERATED_PATH), css);
  console.log(`wrote ${GENERATED_PATH}: ${bySlot.size} slots, ${added} tokens added, ${removed} undone, ${css.length} bytes of source`);
  if (report) for (const note of notes) console.log(`  NOTE ${note}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main().then((code) => process.exit(code));
