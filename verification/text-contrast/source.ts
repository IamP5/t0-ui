// Reads class strings out of the registry component sources with the TypeScript parser, and
// reads the color out of each Tailwind class. Nothing here is copied by hand from a component.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { COLOR_TOKENS, type ColorToken } from '../../packages/theme/src';
import { parseChannel, type RelativeOklch } from './color';
import { SOURCE_UI_DIR } from '../ui-dir';

/** projects/registry/src, which every alias but `@/components/ui/*` names a folder of. */
const REGISTRY_SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../..', SOURCE_UI_DIR, '..');

// ---- Tailwind color utilities ------------------------------------------------------------

export type Paint =
  | { readonly kind: 'token'; readonly token: ColorToken; readonly alpha: number }
  | { readonly kind: 'fixed'; readonly color: 'black' | 'white'; readonly alpha: number }
  | { readonly kind: 'transparent' }
  /** `bg-[Canvas]` or `text-[CanvasText]`: a color the browser picks, which no palette sets. */
  | { readonly kind: 'system'; readonly keyword: 'Canvas' | 'CanvasText' }
  /**
   * `bg-(--color-bg)`: a background from a CSS variable the theme does not define, such as one a
   * chart sets at run time. No palette holds its value, so text on it cannot be measured.
   */
  | { readonly kind: 'unknown'; readonly variable: string }
  | {
      readonly kind: 'mix';
      readonly space: 'oklab' | 'oklch';
      readonly first: ColorToken;
      readonly second: ColorToken;
      /** Share of `second`, 0..1. */
      readonly share: number;
    }
  | {
      /** `oklch(from var(--origin) L C H)`: a color computed from a token's channels. */
      readonly kind: 'relative';
      readonly origin: ColorToken;
      readonly to: RelativeOklch;
    };

export interface ColorClass {
  /** The class as written, such as `dark:hover:bg-input/50`. */
  readonly raw: string;
  readonly property: 'bg' | 'text';
  readonly variants: readonly string[];
  readonly paint: Paint;
}

const TEXT_NOT_COLOR =
  /^(xs|sm|base|lg|xl|[2-9]xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|current|inherit)$/;
const BG_NOT_COLOR =
  /^(clip-.+|none|fixed|local|scroll|auto|cover|contain|center|top|bottom|left|right|repeat.*|no-repeat|origin-.+|blend-.+|linear-.+|radial.*|conic.*|gradient-.+)$/;
const FONT_SIZE = /^(xs|sm|base|lg|xl|[2-9]xl|\[[\d.]+(rem|px|em|%)?\])$/;
const LENGTH = /^\[[\d.]+(rem|px|em|%)?\]$/;
const MIX =
  /^color-mix\(in (oklab|oklch),\s*var\(--([a-z0-9-]+)\)(?:\s+([\d.]+)%)?\s*,\s*var\(--([a-z0-9-]+)\)(?:\s+([\d.]+)%)?\s*\)$/;

/** `(--name)` and `[var(--name)]`, with or without an opacity: the value of one CSS variable. */
const VARIABLE = /^(?:\((--[\w-]+)\)|\[var\((--[\w-]+)\)\])(?:\/(\d+))?$/;

/** The CSS system color keywords. Their values are the browser's, so none can be measured. */
const SYSTEM_COLORS =
  /^(AccentColor|AccentColorText|ActiveText|ButtonBorder|ButtonFace|ButtonText|Canvas|CanvasText|Field|FieldText|GrayText|Highlight|HighlightText|LinkText|Mark|MarkText|SelectedItem|SelectedItemText|VisitedText)$/i;

const isColorToken = (name: string): name is ColorToken =>
  (COLOR_TOKENS as readonly string[]).includes(name);

/** Splits on `:` outside brackets, so `data-[slot=a:b]:text-x` keeps its selector whole. */
export function splitVariants(cls: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cls.length; i++) {
    const ch = cls[i];
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (ch === ':' && depth === 0) {
      parts.push(cls.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(cls.slice(start));
  return parts;
}

/** `text` split on spaces outside parentheses. */
function words(text: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let word = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ' ' && depth === 0) {
      if (word) found.push(word);
      word = '';
    } else word += ch;
  }
  if (word) found.push(word);
  return found;
}

const RELATIVE = /^oklch\(from\s+var\(--([a-z0-9-]+)\)\s+(.+)\)$/;

/**
 * A relative color. Only `oklch(from var(--token) L C H)` and the same with `/ A` are computed.
 * Any other origin, color function or channel expression throws, so none is measured by guess.
 */
function relativePaint(inner: string, raw: string): Paint {
  const match = RELATIVE.exec(inner);
  const parts = match ? words(match[2]!) : [];
  const alpha = parts.length === 5 && parts[3] === '/' ? parts[4] : undefined;
  if (!match || !(parts.length === 3 || alpha !== undefined))
    throw new Error(
      `cannot compute the relative color in ${raw}. The check reads oklch(from var(--token) L C H) and nothing else.`,
    );
  if (!isColorToken(match[1]!))
    throw new Error(`${raw} takes a relative color from a variable that is not a color token`);
  try {
    return {
      kind: 'relative',
      origin: match[1],
      to: {
        l: parseChannel(parts[0]!, 'l'),
        c: parseChannel(parts[1]!, 'c'),
        h: parseChannel(parts[2]!, 'h'),
        alpha: alpha === undefined ? undefined : parseChannel(alpha, 'alpha'),
      },
    };
  } catch (error) {
    throw new Error(`cannot compute the relative color in ${raw}: ${(error as Error).message}`);
  }
}

function paintOf(property: 'bg' | 'text', value: string, raw: string): Paint | undefined {
  // `text-sm/relaxed` and `text-[13px]/6` set a font size and a line height, not a color.
  if (property === 'text' && FONT_SIZE.test(value.replace(/\/[^/\]]+$/, ''))) return undefined;
  const variable = property === 'bg' ? VARIABLE.exec(value) : null;
  if (variable) {
    const name = variable[1] ?? variable[2]!;
    const token = name.slice(2);
    return isColorToken(token)
      ? { kind: 'token', token, alpha: variable[3] === undefined ? 1 : Number(variable[3]) / 100 }
      : { kind: 'unknown', variable: name };
  }
  if (value.startsWith('[')) {
    if (LENGTH.test(value)) return undefined;
    const inner = value
      .slice(1, -1)
      .replace(/^color:/, '')
      .replaceAll('_', ' ');
    if (/\(from\s/.test(inner)) return relativePaint(inner, raw);
    if (SYSTEM_COLORS.test(inner)) {
      // CSS defines Canvas and CanvasText as a background and the text on it. check.ts accepts
      // the two only as that pair on one element, and stops where either meets another color.
      const keyword = inner.toLowerCase();
      if (property === 'bg' && keyword === 'canvas') return { kind: 'system', keyword: 'Canvas' };
      if (property === 'text' && keyword === 'canvastext')
        return { kind: 'system', keyword: 'CanvasText' };
      throw new Error(
        `cannot read the color in ${raw}: it is a CSS system color, which the browser picks and no palette sets. The check reads text-[CanvasText] on bg-[Canvas] of the same element and no other system color.`,
      );
    }
    const mix = MIX.exec(inner);
    if (!mix) throw new Error(`cannot read the color in ${raw}`);
    const [, space, first, firstPct, second, secondPct] = mix;
    if (!isColorToken(first!) || !isColorToken(second!))
      throw new Error(`${raw} mixes a variable that is not a color token`);
    const a = firstPct === undefined ? undefined : Number(firstPct) / 100;
    const b = secondPct === undefined ? undefined : Number(secondPct) / 100;
    const shareA = a ?? (b === undefined ? 0.5 : 1 - b);
    const shareB = b ?? 1 - shareA;
    return {
      kind: 'mix',
      space: space as 'oklab' | 'oklch',
      first,
      second,
      share: shareB / (shareA + shareB),
    };
  }
  const slash = value.lastIndexOf('/');
  const name = slash === -1 ? value : value.slice(0, slash);
  const alpha = slash === -1 ? 1 : Number(value.slice(slash + 1)) / 100;
  if (!Number.isFinite(alpha)) throw new Error(`cannot read the opacity in ${raw}`);
  if (isColorToken(name)) return { kind: 'token', token: name, alpha };
  if (name === 'black' || name === 'white') return { kind: 'fixed', color: name, alpha };
  if (name === 'transparent') return { kind: 'transparent' };
  if ((property === 'text' ? TEXT_NOT_COLOR : BG_NOT_COLOR).test(name)) return undefined;
  // Loud on purpose: a color this file cannot read must not pass as "not a color".
  throw new Error(`cannot tell whether ${raw} sets a color`);
}

/** The color classes in a class string, in source order. Classes that set no color are dropped. */
export function colorClasses(classes: string): ColorClass[] {
  const found: ColorClass[] = [];
  for (const raw of classes.split(/\s+/).filter(Boolean)) {
    const parts = splitVariants(raw.replace(/!$/, ''));
    const utility = parts.pop()!.replace(/^!/, '');
    const match = /^(bg|text)-(.+)$/.exec(utility);
    if (!match) continue;
    const property = match[1] as 'bg' | 'text';
    const paint = paintOf(property, match[2]!, raw);
    if (paint) found.push({ raw, property, variants: parts, paint });
  }
  return found;
}

// ---- Component sources -------------------------------------------------------------------

/** One class string a member can produce. `label` names the cva variant, such as `variant=outline`. */
export interface Alternative {
  readonly label: string;
  readonly classes: string;
}

interface Cva {
  readonly base: string;
  readonly variants: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** The string literals `base` and the variant values were read from. */
  readonly literals: readonly ts.Node[];
}

export interface ComponentClass {
  readonly name: string;
  /** Property name to initializer. */
  readonly members: ReadonlyMap<string, ts.Expression>;
  /** Every string in the class's decorators but its `data-slot`: selector, host bindings and template. */
  readonly decoratorStrings: readonly string[];
  /** The `data-slot` the class's own `host` sets, when it is a plain string there. */
  readonly slot: string | undefined;
  /** Every entry of the class's own `host` whose value is a plain string. */
  readonly host: ReadonlyMap<string, string>;
  /** The `selector` of the class's decorator, when it is a plain string there. */
  readonly selector: string | undefined;
}

/** A name another project file exports, as an import statement brings it in. */
export interface Imported {
  readonly path: string;
  /** The name in the exporting file, which `import { a as b }` renames. */
  readonly name: string;
}

export interface ComponentFile {
  readonly path: string;
  readonly source: ts.SourceFile;
  /** Top-level variable name to its initializer, for every variable that is not a cva call. */
  readonly consts: ReadonlyMap<string, ts.Expression>;
  readonly cvas: ReadonlyMap<string, Cva>;
  readonly classes: ReadonlyMap<string, ComponentClass>;
  /** Local name to the project file that exports it. Packages are left out. */
  readonly imports: ReadonlyMap<string, Imported>;
  /** Every project file this one imports from, whatever it imports. */
  readonly imported: readonly string[];
  /** The decorators and member initializers in `classes`, which the caller checks one by one. */
  readonly checkedByMember: ReadonlySet<ts.Node>;
}

/** What a traversal read on its way: top-level names as `<path>#<name>`, and string literals. */
export interface Reading {
  readonly names: Set<string>;
  readonly literals: Set<ts.Node>;
}

export const newReading = (): Reading => ({ names: new Set(), literals: new Set() });

const stringOf = (node: ts.Node | undefined): string | undefined =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : undefined;

/** The classes a literal may hold. A template with `${}` gives its fixed text. */
const literalText = (node: ts.Node): string | undefined =>
  ts.isTemplateExpression(node) ? node.getText().replace(/[`${}]/g, ' ') : stringOf(node);

/** `expr` without the parentheses and the type-only wrappers around it, such as `as const`. */
function bare(expr: ts.Expression): ts.Expression {
  while (
    ts.isParenthesizedExpression(expr) ||
    ts.isAsExpression(expr) ||
    ts.isSatisfiesExpression(expr) ||
    ts.isNonNullExpression(expr) ||
    ts.isTypeAssertionExpression(expr)
  )
    expr = expr.expression;
  return expr;
}

function propertyName(name: ts.PropertyName): string {
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : name.getText();
}

function readCva(call: ts.CallExpression): Cva {
  const literals: ts.Node[] = [];
  const read = (node: ts.Node | undefined): string | undefined => {
    const text = stringOf(node);
    if (text !== undefined) literals.push(node!);
    return text;
  };
  const base = read(call.arguments[0]) ?? '';
  const variants: Record<string, Record<string, string>> = {};
  const config = call.arguments[1];
  if (config && ts.isObjectLiteralExpression(config)) {
    for (const prop of config.properties) {
      if (!ts.isPropertyAssignment(prop) || propertyName(prop.name) !== 'variants') continue;
      if (!ts.isObjectLiteralExpression(prop.initializer)) continue;
      for (const axis of prop.initializer.properties) {
        if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer))
          continue;
        const values: Record<string, string> = {};
        for (const value of axis.initializer.properties) {
          if (!ts.isPropertyAssignment(value)) continue;
          const text = read(value.initializer);
          if (text === undefined)
            throw new Error(`cva variant ${propertyName(value.name)} is not a plain string`);
          values[propertyName(value.name)] = text;
        }
        variants[propertyName(axis.name)] = values;
      }
    }
  }
  return { base, variants, literals };
}

/** The strings of a decorator that can hold a class. A `data-slot` is a name, such as `text-reveal`. */
function collectStrings(node: ts.Node, into: string[]): void {
  if (ts.isPropertyAssignment(node) && propertyName(node.name) === 'data-slot') return;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) into.push(node.text);
  else if (ts.isTemplateExpression(node)) into.push(node.getText());
  node.forEachChild((child) => collectStrings(child, into));
}

/** The entries of a decorator's `host` that are plain strings. */
function hostOf(decorators: readonly ts.Decorator[]): Map<string, string> {
  const host = new Map<string, string>();
  const visit = (node: ts.Node): void => {
    if (
      ts.isPropertyAssignment(node) &&
      propertyName(node.name) === 'host' &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const prop of node.initializer.properties) {
        const text = ts.isPropertyAssignment(prop) ? stringOf(prop.initializer) : undefined;
        if (text !== undefined) host.set(propertyName((prop as ts.PropertyAssignment).name), text);
      }
      return;
    }
    node.forEachChild(visit);
  };
  decorators.forEach(visit);
  return host;
}

/** The `selector` a decorator is called with, when it is a plain string. */
function selectorOf(decorators: readonly ts.Decorator[]): string | undefined {
  for (const { expression } of decorators) {
    const options = ts.isCallExpression(expression) ? expression.arguments[0] : undefined;
    if (!options || !ts.isObjectLiteralExpression(options)) continue;
    for (const prop of options.properties) {
      if (ts.isPropertyAssignment(prop) && propertyName(prop.name) === 'selector')
        return stringOf(prop.initializer);
    }
  }
  return undefined;
}

/**
 * The cva axes of `member` that the class also writes on its host: `[attr.data-<axis>]` is bound
 * to the same expression the cva call takes for `<axis>`. For such an axis the variant picked and
 * the element's `data-<axis>` are one value, so a `data-[<axis>=…]:` class is decided by it.
 */
export function hostAxes(cls: ComponentClass, member: ts.Expression): Set<string> {
  const plain = (text: string) => text.replace(/\bthis\./g, '').replace(/\s+/g, '');
  const axes = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAssignment(node)) {
      const axis = propertyName(node.name);
      const bound = cls.host.get(`[attr.data-${axis}]`);
      if (bound !== undefined && plain(bound) === plain(node.initializer.getText())) axes.add(axis);
    }
    node.forEachChild(visit);
  };
  visit(member);
  return axes;
}

/**
 * The project file an import names, or undefined for a package. `@/components/ui/*` is `uiDir`,
 * the components with each `cn-*` name written out, and every other `@/*` is under
 * projects/registry/src, as the aliases in tsconfig.json have it.
 */
function projectFile(specifier: string, from: string, uiDir: string): string | undefined {
  if (specifier.startsWith('.')) return `${resolve(dirname(from), specifier)}.ts`;
  const alias = /^@\/(.+)$/.exec(specifier);
  if (!alias) return undefined;
  const ui = /^components\/ui\/(.+)$/.exec(alias[1]!);
  return ui ? join(uiDir, `${ui[1]}.ts`) : join(REGISTRY_SRC, `${alias[1]}.ts`);
}

/** Returns the text of a source file. `--prove` passes one that swaps in a broken copy of one file. */
export type SourceReader = (path: string) => string;

export const readFromDisk: SourceReader = (path) => readFileSync(path, 'utf8');

export function readComponentFile(
  path: string,
  uiDir: string,
  read: SourceReader = readFromDisk,
): ComponentFile {
  const source = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true);
  const consts = new Map<string, ts.Expression>();
  const cvas = new Map<string, Cva>();
  const classes = new Map<string, ComponentClass>();
  const imports = new Map<string, Imported>();
  const imported = new Set<string>();
  const checkedByMember = new Set<ts.Node>();

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const target = projectFile(stringOf(statement.moduleSpecifier) ?? '', path, uiDir);
      if (!target) continue;
      imported.add(target);
      const named = statement.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const element of named.elements)
          imports.set(element.name.text, {
            path: target,
            name: (element.propertyName ?? element.name).text,
          });
      }
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        const init = bare(declaration.initializer);
        if (ts.isCallExpression(init) && init.expression.getText() === 'cva')
          cvas.set(declaration.name.text, readCva(init));
        else consts.set(declaration.name.text, init);
      }
    } else if (ts.isClassDeclaration(statement) && statement.name) {
      const members = new Map<string, ts.Expression>();
      for (const member of statement.members) {
        if (ts.isPropertyDeclaration(member) && member.initializer) {
          members.set(propertyName(member.name), member.initializer);
          checkedByMember.add(member.initializer);
        }
      }
      const decorators = ts.getDecorators(statement) ?? [];
      const decoratorStrings: string[] = [];
      for (const decorator of decorators) {
        collectStrings(decorator, decoratorStrings);
        checkedByMember.add(decorator);
      }
      const host = hostOf(decorators);
      classes.set(statement.name.text, {
        name: statement.name.text,
        members,
        decoratorStrings,
        slot: host.get('data-slot'),
        host,
        selector: selectorOf(decorators),
      });
    }
  }
  return { path, source, consts, cvas, classes, imports, imported: [...imported], checkedByMember };
}

export type FileLookup = (path: string) => ComponentFile;

/** The expressions a function body returns, not counting functions nested in it. */
function returnsOf(block: ts.Block): ts.Expression[] {
  const found: ts.Expression[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isFunctionLike(node)) return;
    if (ts.isReturnStatement(node) && node.expression) found.push(node.expression);
    node.forEachChild(visit);
  };
  block.forEachChild(visit);
  return found;
}

const hasColor = (classes: string) => colorClasses(classes).length > 0;

const cvaText = (cva: Cva) =>
  [cva.base, ...Object.values(cva.variants).flatMap((v) => Object.values(v))].join(' ');

/** The file and name a top-level name of `file` stands for, its own or an imported one. */
function resolveName(
  name: string,
  file: ComponentFile,
  lookup: FileLookup,
): { file: ComponentFile; name: string } | undefined {
  if (file.consts.has(name) || file.cvas.has(name)) return { file, name };
  const from = file.imports.get(name);
  return from ? { file: lookup(from.path), name: from.name } : undefined;
}

/** `<path>#<name>` of the top-level const or cva that `name` stands for, if it holds a color class. */
function colorSource(
  name: string,
  file: ComponentFile,
  lookup: FileLookup,
  open: ReadonlySet<string> = new Set(),
): string | undefined {
  const target = resolveName(name, file, lookup);
  if (!target) return undefined;
  const id = `${target.file.path}#${target.name}`;
  if (open.has(id)) return undefined;
  const cva = target.file.cvas.get(target.name);
  if (cva) return hasColor(cvaText(cva)) ? id : undefined;
  const init = target.file.consts.get(target.name);
  if (!init) return undefined;
  const inner = new Set([...open, id]);
  let found = false;
  const visit = (node: ts.Node): void => {
    if (found) return;
    const text = literalText(node);
    if (text !== undefined) found = hasColor(text);
    else if (ts.isIdentifier(node))
      found = colorSource(node.text, target.file, lookup, inner) !== undefined;
    if (!found) node.forEachChild(visit);
  };
  visit(init);
  return found ? id : undefined;
}

/**
 * What a member's source mentions, read without following how the classes are put together:
 * the color classes in its string literals, and the consts and cva calls it names that set a
 * color. `alternatives` must account for all of it, or the check has lost track of the code.
 */
export function mentions(
  expr: ts.Expression,
  file: ComponentFile,
  lookup: FileLookup,
): { colors: Set<string>; names: Set<string> } {
  const colors = new Set<string>();
  const names = new Set<string>();
  const visit = (node: ts.Node): void => {
    const text = literalText(node);
    if (text !== undefined) {
      for (const cls of colorClasses(text)) colors.add(cls.raw);
    } else if (ts.isIdentifier(node)) {
      const id = colorSource(node.text, file, lookup);
      if (id) names.add(id);
    }
    node.forEachChild(visit);
  };
  visit(expr);
  return { colors, names };
}

/** A string literal that holds a color class, and where it is. */
export interface ColorLiteral {
  readonly node: ts.Node;
  readonly line: number;
  /** The expression the literal is part of, shortened, with the name it is declared under. */
  readonly expression: string;
  readonly classes: readonly string[];
}

/**
 * Every string literal in `file` that holds a color class, outside imports, types and `skip`.
 * The caller compares them with the literals `alternatives` read, so a class written in a place
 * or a shape the check does not follow is reported and never skipped.
 */
export function colorLiterals(file: ComponentFile, skip: ReadonlySet<ts.Node>): ColorLiteral[] {
  const found: ColorLiteral[] = [];
  const visit = (node: ts.Node): void => {
    if (
      skip.has(node) ||
      ts.isImportDeclaration(node) ||
      ts.isExportDeclaration(node) ||
      ts.isTypeNode(node)
    )
      return;
    const text = literalText(node);
    if (text === undefined) {
      node.forEachChild(visit);
      return;
    }
    const line = file.source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    let classes: string[];
    try {
      classes = colorClasses(text).map((cls) => cls.raw);
    } catch (error) {
      throw new Error(`${file.path}:${line}: ${(error as Error).message}`);
    }
    if (classes.length === 0) return;
    let top = node;
    while (
      ts.isExpression(top.parent) ||
      ts.isPropertyAssignment(top.parent) ||
      ts.isTemplateSpan(top.parent)
    )
      top = top.parent;
    let named: ts.Node | undefined = top.parent;
    while (
      named &&
      !(
        (ts.isVariableDeclaration(named) ||
          ts.isFunctionDeclaration(named) ||
          ts.isMethodDeclaration(named) ||
          ts.isAccessor(named) ||
          ts.isPropertyDeclaration(named) ||
          ts.isClassDeclaration(named)) &&
        named.name
      )
    )
      named = named.parent;
    const written = top.getText().replace(/\s+/g, ' ');
    const shown = written.length > 80 ? `${written.slice(0, 77)}...` : written;
    const under = named && 'name' in named && named.name ? ` in ${named.name.getText()}` : '';
    found.push({ node, line, expression: `\`${shown}\`${under}`, classes });
  };
  visit(file.source);
  return found;
}

/**
 * Every class string `expr` can produce. A cva call with a variant chosen at run time gives one
 * alternative per variant value. Axes whose values set no color, such as `size`, are left out.
 * A top-level const is followed into its initializer, in this file or the one it is imported
 * from. `reading` collects the top-level names and the string literals read on the way. A shape
 * this does not know gives no classes and reads no literal, which the caller reports.
 */
export function alternatives(
  expr: ts.Expression,
  file: ComponentFile,
  lookup: FileLookup,
  reading: Reading,
  open: ReadonlySet<string> = new Set(),
): Alternative[] {
  const none: Alternative[] = [{ label: '', classes: '' }];
  const follow = (inner: ts.Expression) => alternatives(inner, file, lookup, reading, open);
  expr = bare(expr);
  const text = stringOf(expr);
  if (text !== undefined) {
    reading.literals.add(expr);
    return [{ label: '', classes: text }];
  }
  if (ts.isArrowFunction(expr)) {
    if (!ts.isBlock(expr.body)) return follow(expr.body);
    const returned = returnsOf(expr.body).flatMap(follow);
    return returned.length > 0 ? returned : none;
  }
  if (ts.isConditionalExpression(expr))
    return [...follow(expr.whenTrue), ...follow(expr.whenFalse)];
  if (ts.isBinaryExpression(expr)) {
    const operator = expr.operatorToken.kind;
    // `a && b` gives b or nothing. `a || b` and `a ?? b` give either side.
    if (operator === ts.SyntaxKind.AmpersandAmpersandToken) return [...none, ...follow(expr.right)];
    if (operator === ts.SyntaxKind.BarBarToken || operator === ts.SyntaxKind.QuestionQuestionToken)
      return [...follow(expr.left), ...follow(expr.right)];
    return none;
  }
  if (ts.isIdentifier(expr)) {
    const target = resolveName(expr.text, file, lookup);
    const init = target?.file.consts.get(target.name);
    const id = target && `${target.file.path}#${target.name}`;
    if (!target || !init || !id || open.has(id)) return none;
    reading.names.add(id);
    return alternatives(init, target.file, lookup, reading, new Set([...open, id]));
  }
  if (ts.isCallExpression(expr)) {
    const callee = expr.expression.getText();
    if (callee === 'computed' && expr.arguments[0]) return follow(expr.arguments[0]);
    if (callee === 'cn' || callee === 'override') {
      let product: Alternative[] = none;
      for (const arg of expr.arguments) {
        const next = follow(arg);
        product = product.flatMap((left) =>
          next.map((right) => ({
            label: [left.label, right.label].filter(Boolean).join(','),
            classes: `${left.classes} ${right.classes}`.trim(),
          })),
        );
      }
      return product;
    }
    const target = resolveName(callee, file, lookup);
    const cva = target?.file.cvas.get(target.name);
    if (target && cva) {
      reading.names.add(`${target.file.path}#${target.name}`);
      for (const literal of cva.literals) reading.literals.add(literal);
      const given = new Map<string, string | undefined>();
      const arg = expr.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        for (const prop of arg.properties) {
          if (ts.isPropertyAssignment(prop))
            given.set(propertyName(prop.name), stringOf(prop.initializer));
          else if (ts.isShorthandPropertyAssignment(prop)) given.set(prop.name.text, undefined);
        }
      }
      let product: Alternative[] = [{ label: '', classes: cva.base }];
      for (const [axis, values] of Object.entries(cva.variants)) {
        const fixed = given.get(axis);
        const keys =
          fixed !== undefined
            ? [fixed]
            : Object.values(values).some(hasColor)
              ? Object.keys(values)
              : [];
        if (keys.length === 0) continue;
        product = product.flatMap((left) =>
          keys.map((key) => {
            if (values[key] === undefined) throw new Error(`${callee} has no ${axis} "${key}"`);
            return {
              label: [left.label, fixed === undefined ? `${axis}=${key}` : '']
                .filter(Boolean)
                .join(','),
              classes: `${left.classes} ${values[key]}`,
            };
          }),
        );
      }
      return product;
    }
  }
  return none;
}
