// The property: a registry part that accepts `align`, as its own input or one forwarded from a ui-sdk
// host directive, takes the attribute off its host with `'[attr.align]': 'null'`.
// The harm: Angular keeps a static `align="end"` on the element as well as reading the input, and on a
// `div` Chromium maps the attribute to `text-align`, so the part's text moves where shadcn's does not.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI_DIR = 'projects/registry/src/ui';

interface Part {
  readonly file: string;
  readonly name: string;
  /** Every public input name: own `input()` and `model()` members, and inputs forwarded by `hostDirectives`. */
  readonly inputs: readonly string[];
  /** The host bindings, key to source text. */
  readonly host: ReadonlyMap<string, string>;
}

const stringOf = (node: ts.Node): string | undefined =>
  ts.isStringLiteralLike(node) ? node.text : undefined;

const propertyOf = (object: ts.ObjectLiteralExpression, key: string): ts.Expression | undefined => {
  for (const member of object.properties) {
    if (ts.isPropertyAssignment(member) && (stringOf(member.name) ?? member.name.getText()) === key) return member.initializer;
  }
  return undefined;
};

/** The strings of an array literal, a const that names one, or a spread of either. */
function stringsOf(node: ts.Expression, consts: ReadonlyMap<string, ts.Expression>): string[] {
  if (ts.isIdentifier(node)) {
    const target = consts.get(node.text);
    if (!target) throw new Error(`cannot read inputs from ${node.text}`);
    return stringsOf(target, consts);
  }
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return stringsOf(node.expression, consts);
  if (!ts.isArrayLiteralExpression(node)) throw new Error(`cannot read inputs from ${node.getText()}`);
  return node.elements.flatMap((element) => {
    if (ts.isSpreadElement(element)) return stringsOf(element.expression, consts);
    const value = stringOf(element);
    if (value === undefined) throw new Error(`cannot read input ${element.getText()}`);
    // `'inner: outer'` forwards the directive's `inner` under the host's public name `outer`.
    return [value.split(':').at(-1)!.trim()];
  });
}

export function partsOf(file: string, text: string): Part[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const consts = new Map<string, ts.Expression>();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) consts.set(declaration.name.text, declaration.initializer);
    }
  }
  const parts: Part[] = [];
  for (const statement of source.statements) {
    if (!ts.isClassDeclaration(statement) || !statement.name) continue;
    const decorator = ts.getDecorators(statement)?.find(
      (each) => ts.isCallExpression(each.expression) && ['Directive', 'Component'].includes(each.expression.expression.getText()),
    );
    if (!decorator) continue;
    const config = (decorator.expression as ts.CallExpression).arguments[0];
    if (!config || !ts.isObjectLiteralExpression(config)) continue;

    const inputs: string[] = [];
    for (const member of statement.members) {
      if (!ts.isPropertyDeclaration(member) || !member.initializer || !ts.isCallExpression(member.initializer)) continue;
      const callee = member.initializer.expression.getText().replace(/\.required$/, '');
      if (callee !== 'input' && callee !== 'model') continue;
      const options = member.initializer.arguments.find(ts.isObjectLiteralExpression);
      const alias = options && propertyOf(options, 'alias');
      inputs.push((alias && stringOf(alias)) ?? member.name.getText());
    }
    const hostDirectives = propertyOf(config, 'hostDirectives');
    if (hostDirectives && ts.isArrayLiteralExpression(hostDirectives)) {
      for (const entry of hostDirectives.elements) {
        const forwarded = ts.isObjectLiteralExpression(entry) ? propertyOf(entry, 'inputs') : undefined;
        if (forwarded) inputs.push(...stringsOf(forwarded, consts));
      }
    }
    const host = new Map<string, string>();
    const hostConfig = propertyOf(config, 'host');
    if (hostConfig && ts.isObjectLiteralExpression(hostConfig)) {
      for (const member of hostConfig.properties) {
        if (ts.isPropertyAssignment(member)) host.set(stringOf(member.name) ?? member.name.getText(), member.initializer.getText());
      }
    }
    parts.push({ file, name: statement.name.text, inputs, host });
  }
  return parts;
}

/** Each part that accepts `align` and leaves the attribute on its host. */
export const leaks = (parts: readonly Part[]) =>
  parts
    .filter((part) => part.inputs.includes('align') && !/^(['"`])null\1$|^null$/.test(part.host.get('[attr.align]') ?? ''))
    .map((part) => `${part.file}: ${part.name} accepts align and leaves the attribute on its host; add '[attr.align]': 'null' to its host`);

function registryParts(): Part[] {
  return readdirSync(join(ROOT, UI_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) =>
      readdirSync(join(ROOT, UI_DIR, entry.name))
        .filter((name) => name.endsWith('.ts') && !name.endsWith('.spec.ts'))
        .map((name) => `${UI_DIR}/${entry.name}/${name}`),
    )
    .flatMap((file) => partsOf(file, readFileSync(join(ROOT, file), 'utf8')));
}

describe('the align attribute', () => {
  const parts = registryParts();

  it('is taken off the host of every registry part that accepts align', () => {
    expect(leaks(parts)).toEqual([]);
  });

  it('is looked for in own inputs, in forwarded inputs and in a const list of them', () => {
    const accepting = parts.filter((part) => part.inputs.includes('align')).map((part) => part.name);
    expect(accepting).toEqual(expect.arrayContaining(['Bubble', 'InputGroupAddon', 'PopoverContent', 'MenuContent', 'Carousel']));
  });

  it.for([
    ['an own input', `@Directive({ selector: '[t0X]', host: { 'data-slot': 'x' } }) class X { readonly align = input<'start'>(); }`],
    ['an aliased input', `@Directive({ selector: '[t0X]' }) class X { readonly where = input<'start'>('start', { alias: 'align' }); }`],
    ['a forwarded input', `@Directive({ selector: '[t0X]', hostDirectives: [{ directive: P, inputs: ['side', 'align'] }] }) class X {}`],
    ['a const list', `const list = ['side', 'align']; @Directive({ selector: '[t0X]', hostDirectives: [{ directive: P, inputs: [...list] }] }) class X {}`],
    ['a renamed input', `@Directive({ selector: '[t0X]', hostDirectives: [{ directive: P, inputs: ['placement: align'] }] }) class X {}`],
    ['a binding that keeps it', `@Directive({ selector: '[t0X]', host: { '[attr.align]': 'align()' } }) class X { readonly align = input<'start'>(); }`],
  ])('catches a broken part: %s that leaves align on the host', ([, source]) => {
    expect(leaks(partsOf('x.ts', source))).toEqual([expect.stringContaining('X accepts align')]);
  });

  it('passes a part that takes the attribute off its host', () => {
    const source = `@Directive({ selector: '[t0X]', host: { '[attr.align]': 'null' } }) class X { readonly align = input<'start'>(); }`;
    expect(leaks(partsOf('x.ts', source))).toEqual([]);
  });
});
