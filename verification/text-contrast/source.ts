// Reads class strings out of the registry component sources with the TypeScript parser, and
// reads the color out of each Tailwind class. Nothing here is copied by hand from a component.
import { readFileSync } from 'node:fs';
import ts from 'typescript';

import { COLOR_TOKENS, type ColorToken } from '../../packages/theme/src';

// ---- Tailwind color utilities ------------------------------------------------------------

export type Paint =
  | { readonly kind: 'token'; readonly token: ColorToken; readonly alpha: number }
  | { readonly kind: 'fixed'; readonly color: 'black' | 'white'; readonly alpha: number }
  | { readonly kind: 'transparent' }
  | {
      readonly kind: 'mix';
      readonly space: 'oklab' | 'oklch';
      readonly first: ColorToken;
      readonly second: ColorToken;
      /** Share of `second`, 0..1. */
      readonly share: number;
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
const LENGTH = /^\[[\d.]+(rem|px|em|%)?\]$/;
const MIX =
  /^color-mix\(in (oklab|oklch),\s*var\(--([a-z0-9-]+)\)(?:\s+([\d.]+)%)?\s*,\s*var\(--([a-z0-9-]+)\)(?:\s+([\d.]+)%)?\s*\)$/;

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

function paintOf(property: 'bg' | 'text', value: string, raw: string): Paint | undefined {
  if (value.startsWith('[')) {
    if (LENGTH.test(value)) return undefined;
    const inner = value
      .slice(1, -1)
      .replace(/^color:/, '')
      .replaceAll('_', ' ');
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
}

export interface ComponentClass {
  readonly name: string;
  /** Property name to initializer. */
  readonly members: ReadonlyMap<string, ts.Expression>;
  /** Every string in the class's decorators: selector, host bindings and template. */
  readonly decoratorStrings: readonly string[];
}

export interface ComponentFile {
  readonly path: string;
  readonly consts: ReadonlyMap<string, string>;
  readonly cvas: ReadonlyMap<string, Cva>;
  readonly classes: ReadonlyMap<string, ComponentClass>;
  /** Imported name to the registry file that exports it. */
  readonly imports: ReadonlyMap<string, string>;
}

const stringOf = (node: ts.Node | undefined): string | undefined =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : undefined;

function propertyName(name: ts.PropertyName): string {
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : name.getText();
}

function readCva(call: ts.CallExpression): Cva {
  const base = stringOf(call.arguments[0]) ?? '';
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
          const text = stringOf(value.initializer);
          if (text === undefined)
            throw new Error(`cva variant ${propertyName(value.name)} is not a plain string`);
          values[propertyName(value.name)] = text;
        }
        variants[propertyName(axis.name)] = values;
      }
    }
  }
  return { base, variants };
}

function collectStrings(node: ts.Node, into: string[]): void {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) into.push(node.text);
  else if (ts.isTemplateExpression(node)) into.push(node.getText());
  node.forEachChild((child) => collectStrings(child, into));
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
  const consts = new Map<string, string>();
  const cvas = new Map<string, Cva>();
  const classes = new Map<string, ComponentClass>();
  const imports = new Map<string, string>();

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const from = stringOf(statement.moduleSpecifier) ?? '';
      const target = /^@\/components\/ui\/(.+)$/.exec(from);
      const named = statement.importClause?.namedBindings;
      if (target && named && ts.isNamedImports(named)) {
        for (const element of named.elements)
          imports.set(element.name.text, `${uiDir}/${target[1]}.ts`);
      }
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        const init = declaration.initializer;
        const text = stringOf(init);
        if (text !== undefined) consts.set(declaration.name.text, text);
        else if (ts.isCallExpression(init) && init.expression.getText() === 'cva')
          cvas.set(declaration.name.text, readCva(init));
      }
    } else if (ts.isClassDeclaration(statement) && statement.name) {
      const members = new Map<string, ts.Expression>();
      for (const member of statement.members) {
        if (ts.isPropertyDeclaration(member) && member.initializer)
          members.set(propertyName(member.name), member.initializer);
      }
      const decoratorStrings: string[] = [];
      for (const decorator of ts.getDecorators(statement) ?? [])
        collectStrings(decorator, decoratorStrings);
      classes.set(statement.name.text, { name: statement.name.text, members, decoratorStrings });
    }
  }
  return { path, consts, cvas, classes, imports };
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
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      for (const cls of colorClasses(node.text)) colors.add(cls.raw);
    } else if (ts.isTemplateExpression(node)) {
      for (const cls of colorClasses(node.getText().replace(/[`${}]/g, ' '))) colors.add(cls.raw);
    } else if (ts.isIdentifier(node)) {
      const owner = file.consts.has(node.text) || file.cvas.has(node.text) ? file : undefined;
      const from =
        owner ?? (file.imports.has(node.text) ? lookup(file.imports.get(node.text)!) : undefined);
      const cva = from?.cvas.get(node.text);
      const text =
        from?.consts.get(node.text) ??
        (cva &&
          [cva.base, ...Object.values(cva.variants).flatMap((v) => Object.values(v))].join(' '));
      if (from && text && hasColor(text)) names.add(`${from.path}#${node.text}`);
    }
    node.forEachChild(visit);
  };
  visit(expr);
  return { colors, names };
}

const hasColor = (classes: string) => colorClasses(classes).length > 0;

/**
 * Every class string `expr` can produce. A cva call with a variant chosen at run time gives one
 * alternative per variant value. Axes whose values set no color, such as `size`, are left out.
 * `used` collects the top-level names read on the way, as `<path>#<name>`.
 */
export function alternatives(
  expr: ts.Expression,
  file: ComponentFile,
  lookup: FileLookup,
  used: Set<string>,
): Alternative[] {
  const none: Alternative[] = [{ label: '', classes: '' }];
  const resolve = (name: string): { file: ComponentFile; name: string } | undefined => {
    if (file.consts.has(name) || file.cvas.has(name)) return { file, name };
    const from = file.imports.get(name);
    return from ? { file: lookup(from), name } : undefined;
  };
  const text = stringOf(expr);
  if (text !== undefined) return [{ label: '', classes: text }];
  if (ts.isParenthesizedExpression(expr)) return alternatives(expr.expression, file, lookup, used);
  if (ts.isArrowFunction(expr)) {
    if (!ts.isBlock(expr.body)) return alternatives(expr.body, file, lookup, used);
    const returned = returnsOf(expr.body).flatMap((r) => alternatives(r, file, lookup, used));
    return returned.length > 0 ? returned : none;
  }
  if (ts.isConditionalExpression(expr))
    return [
      ...alternatives(expr.whenTrue, file, lookup, used),
      ...alternatives(expr.whenFalse, file, lookup, used),
    ];
  if (ts.isBinaryExpression(expr)) return alternatives(expr.right, file, lookup, used);
  if (ts.isIdentifier(expr)) {
    const target = resolve(expr.text);
    const value = target?.file.consts.get(target.name);
    if (!target || value === undefined) return none;
    used.add(`${target.file.path}#${target.name}`);
    return [{ label: '', classes: value }];
  }
  if (ts.isCallExpression(expr)) {
    const callee = expr.expression.getText();
    if (callee === 'computed' && expr.arguments[0])
      return alternatives(expr.arguments[0], file, lookup, used);
    if (callee === 'cn') {
      let product: Alternative[] = none;
      for (const arg of expr.arguments) {
        const next = alternatives(arg, file, lookup, used);
        product = product.flatMap((left) =>
          next.map((right) => ({
            label: [left.label, right.label].filter(Boolean).join(','),
            classes: `${left.classes} ${right.classes}`.trim(),
          })),
        );
      }
      return product;
    }
    const target = resolve(callee);
    const cva = target?.file.cvas.get(target.name);
    if (target && cva) {
      used.add(`${target.file.path}#${target.name}`);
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
