// Writes projects/registry/shadcn-classes.json: every class token shadcn's ui-sdk base writes, by
// component, by part and by cva variant value, and under `rules` the tokens that each `cn-*` name
// they write stands for in the nova style. K6 (verification/class-fidelity) compares the Angular parts with it.
//
// It is run once, from a clone of shadcn-ui/ui, like gen-shadcn-map.ts. The file is then data in
// this repo, and `pnpm verify` reads only that data. To regenerate:
//   pnpm exec tsx scripts/gen-shadcn-classes.ts --clone <path to apps/v4>
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CLASSES_PATH = 'projects/registry/shadcn-classes.json';
const UI = 'registry/bases/ui-sdk/ui';
const STYLE = 'registry/styles/style-nova.css';

/** One JSX element of a part that takes classes, or one `cn()` call outside every element. */
export interface ShadcnElement {
  /** The JSX tag, such as `span` or `MenuPrimitive.MenuItem`. `cn()` for a call outside JSX. */
  readonly tag: string;
  /** The element's `data-slot`, when it is one string. */
  readonly slot?: string;
  /** The attribute, when it is not `className`. */
  readonly attribute?: string;
  /** The tokens as written. A `cn-*` name stands for the tokens `rules` lists for it. */
  readonly tokens: readonly string[];
  /** The cva functions the element calls. Their tokens are under that function's own part. */
  readonly calls?: readonly string[];
}

/** One top-level function or cva const of a React file. */
export interface ShadcnPart {
  readonly exported: boolean;
  /** A function component: one entry per element that takes classes. */
  readonly elements?: readonly ShadcnElement[];
  /** A cva function: the tokens of its base, of each variant value and of its compound variants. */
  readonly base?: readonly string[];
  readonly variants?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly compound?: readonly string[];
}

export interface ShadcnClasses {
  readonly source: string;
  readonly style: string;
  /** Each `cn-*` name a component writes, with the tokens of its `@apply` list in the style. */
  readonly rules: Readonly<Record<string, readonly string[]>>;
  /**
   * The names of `rules` in the order the style writes them. Two `cn-*` names on one element sit
   * in one cascade layer, so for one property the rule that comes later here wins.
   */
  readonly ruleOrder: readonly string[];
  /** `cn-*` names a component writes that the style has no rule for. They draw nothing. */
  readonly noRule: readonly string[];
  /** Class positions the generator could not read. Each one is a hole in the oracle. */
  readonly unread: readonly string[];
  readonly components: Readonly<Record<string, { readonly parts: Readonly<Record<string, ShadcnPart>> }>>;
}

const split = (text: string) => text.split(/\s+/).filter(Boolean);

/** `cn-*` name to the tokens of its `@apply` list. */
export function readStyle(css: string): Map<string, string[]> {
  const rules = new Map<string, string[]>();
  for (const match of css.matchAll(/\.(cn-[a-z0-9-]+)\s*\{([^}]*)\}/g)) {
    const applied = [...match[2]!.matchAll(/@apply\s+([^;]+);/g)].flatMap((apply) => split(apply[1]!));
    rules.set(match[1]!, [...(rules.get(match[1]!) ?? []), ...applied]);
  }
  return rules;
}

const CLASS_FUNCTIONS = new Set(['cn', 'clsx', 'cx', 'twMerge']);
const CLASS_ATTRIBUTE = /class(Name|Names)?$/i;
const isString = (node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
const nameOf = (name: ts.PropertyName) => (ts.isIdentifier(name) || isString(name) ? name.text : name.getText());

interface Collected {
  readonly written: string[];
  readonly calls: string[];
}

/** Reads the React file of one component. `unread` gets a line for each expression it cannot follow. */
export function readReactClasses(path: string, text: string, unread: string[]): Record<string, ShadcnPart> {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const miss = (node: ts.Node, why: string) =>
    unread.push(`${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}: \`${node.getText().replace(/\s+/g, ' ').slice(0, 100)}\` ${why}`);

  const exported = new Set<string>();
  const cvas = new Set<string>();
  const imported = new Set<string>();
  const topLevel = new Map<string, ts.Expression>();
  const isExported = (node: ts.Node) => ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  for (const statement of source.statements) {
    const bindings = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
    if (bindings && ts.isNamedImports(bindings)) for (const element of bindings.elements) imported.add(element.name.text);
    if (ts.isFunctionDeclaration(statement) && statement.name && isExported(statement)) exported.add(statement.name.text);
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        if (isExported(statement)) exported.add(declaration.name.text);
        topLevel.set(declaration.name.text, declaration.initializer);
        if (ts.isCallExpression(declaration.initializer) && declaration.initializer.expression.getText() === 'cva') cvas.add(declaration.name.text);
      }
    }
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) exported.add((element.propertyName ?? element.name).text);
    }
  }

  /** Walks an expression whose value is a class list. `values` reads an object's values, as `classNames={{…}}` wants, not its keys. */
  const collect = (node: ts.Expression, into: Collected, scope: ts.Node, values = false): void => {
    if (isString(node)) return void into.written.push(...split(node.text));
    if (ts.isTemplateExpression(node)) {
      into.written.push(...split(node.head.text));
      for (const span of node.templateSpans) {
        collect(span.expression, into, scope);
        into.written.push(...split(span.literal.text));
      }
      return;
    }
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node))
      return collect(node.expression, into, scope, values);
    if (ts.isConditionalExpression(node)) {
      collect(node.whenTrue, into, scope, values);
      return collect(node.whenFalse, into, scope, values);
    }
    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken.kind;
      if (operator === ts.SyntaxKind.AmpersandAmpersandToken) return collect(node.right, into, scope, values);
      if (operator === ts.SyntaxKind.BarBarToken || operator === ts.SyntaxKind.QuestionQuestionToken) {
        collect(node.left, into, scope, values);
        return collect(node.right, into, scope, values);
      }
      if (operator === ts.SyntaxKind.PlusToken) return miss(node, 'joins strings with +');
      return;
    }
    if (ts.isPrefixUnaryExpression(node) || ts.isNumericLiteral(node)) return;
    if ([ts.SyntaxKind.NullKeyword, ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword].includes(node.kind)) return;
    if (ts.isArrayLiteralExpression(node)) {
      for (const element of node.elements) collect(ts.isSpreadElement(element) ? element.expression : element, into, scope);
      return;
    }
    if (ts.isObjectLiteralExpression(node)) {
      for (const member of node.properties) {
        if (ts.isSpreadAssignment(member)) collect(member.expression, into, scope, values);
        else if (values && ts.isPropertyAssignment(member)) collect(member.initializer, into, scope);
        else if (!values && member.name && !ts.isComputedPropertyName(member.name)) into.written.push(...split(nameOf(member.name)));
        else if (!ts.isShorthandPropertyAssignment(member)) miss(member, 'is a class map entry the generator cannot read');
      }
      return;
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (CLASS_FUNCTIONS.has(callee)) {
        for (const argument of node.arguments) collect(argument, into, scope);
        return;
      }
      // An imported `buttonVariants` is the cva function of another component.
      if (cvas.has(callee) || (imported.has(callee) && /Variants$/.test(callee))) {
        into.calls.push(callee);
        // `buttonVariants({ variant, className })` passes the caller's classes through.
        return;
      }
      if (callee === 'cva') return miss(node, 'is a cva call inside a class position');
      return miss(node, 'calls a function the generator does not know');
    }
    if (ts.isIdentifier(node)) {
      if (node.text === 'undefined') return;
      const found = lookup(node.text, scope);
      if (found === 'prop') return;
      if (found) return collect(found, into, scope, values);
      return miss(node, 'names something the generator cannot resolve');
    }
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      // `classNames?.root`, `props.className`: the caller's classes. A lookup in a local table is read whole.
      const root = node.expression;
      const found = ts.isIdentifier(root) ? lookup(root.text, scope) : undefined;
      if (found && found !== 'prop' && ts.isObjectLiteralExpression(found)) return collect(found, into, scope, true);
      return;
    }
    miss(node, 'is an expression the generator cannot follow');
  };

  /** A name as a class position sees it: a prop or parameter, a local or top-level const, or unknown. */
  const lookup = (name: string, scope: ts.Node): ts.Expression | 'prop' | undefined => {
    for (let at: ts.Node | undefined = scope; at; at = at.parent) {
      if (ts.isFunctionLike(at)) {
        for (const parameter of at.parameters) if (parameter.name.getText().split(/\W+/).includes(name)) return 'prop';
      }
      if (ts.isBlock(at)) {
        for (const statement of at.statements) {
          if (!ts.isVariableStatement(statement)) continue;
          for (const declaration of statement.declarationList.declarations) {
            if (ts.isIdentifier(declaration.name) && declaration.name.text === name) return declaration.initializer ?? 'prop';
            if (!ts.isIdentifier(declaration.name) && declaration.name.getText().split(/\W+/).includes(name)) return 'prop';
          }
        }
      }
    }
    return topLevel.get(name);
  };

  const element = (tag: string, slot: string | undefined, attribute: string, into: Collected): ShadcnElement => ({
    tag,
    ...(slot === undefined ? {} : { slot }),
    ...(attribute === 'className' ? {} : { attribute }),
    tokens: into.written,
    ...(into.calls.length ? { calls: [...new Set(into.calls)] } : {}),
  });

  const partOf = (body: ts.Node): ShadcnElement[] => {
    const elements: ShadcnElement[] = [];
    const visit = (node: ts.Node, inClass: boolean): void => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        let slot: string | undefined;
        for (const attribute of node.attributes.properties) {
          if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'data-slot') continue;
          if (attribute.initializer && ts.isStringLiteral(attribute.initializer)) slot = attribute.initializer.text;
        }
        for (const attribute of node.attributes.properties) {
          if (!ts.isJsxAttribute(attribute) || !attribute.initializer) continue;
          const name = attribute.name.getText();
          if (!CLASS_ATTRIBUTE.test(name)) {
            visit(attribute.initializer, false);
            continue;
          }
          const into: Collected = { written: [], calls: [] };
          if (ts.isStringLiteral(attribute.initializer)) into.written.push(...split(attribute.initializer.text));
          else if (ts.isJsxExpression(attribute.initializer) && attribute.initializer.expression)
            collect(attribute.initializer.expression, into, node, /classNames$/i.test(name));
          if (into.written.length || into.calls.length) elements.push(element(node.tagName.getText(), slot, name, into));
        }
        return;
      }
      if (!inClass && ts.isCallExpression(node) && CLASS_FUNCTIONS.has(node.expression.getText())) {
        const into: Collected = { written: [], calls: [] };
        collect(node, into, node);
        if (into.written.length || into.calls.length) elements.push(element('cn()', undefined, 'className', into));
        return;
      }
      node.forEachChild((child) => visit(child, inClass));
    };
    visit(body, false);
    return elements;
  };

  const parts: Record<string, ShadcnPart> = {};
  const tokensOf = (node: ts.Expression) => {
    const into: Collected = { written: [], calls: [] };
    collect(node, into, node);
    return into.written;
  };
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name && statement.body) {
      parts[statement.name.text] = { exported: exported.has(statement.name.text), elements: partOf(statement.body) };
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
      const name = declaration.name.text;
      const init = declaration.initializer;
      if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
        parts[name] = { exported: exported.has(name), elements: partOf(init.body) };
        continue;
      }
      if (!cvas.has(name) || !ts.isCallExpression(init)) continue;
      const [base, config] = init.arguments;
      const variants: Record<string, Record<string, string[]>> = {};
      const compound: string[] = [];
      if (config && ts.isObjectLiteralExpression(config)) {
        for (const member of config.properties) {
          if (!ts.isPropertyAssignment(member)) continue;
          if (nameOf(member.name) === 'variants' && ts.isObjectLiteralExpression(member.initializer)) {
            for (const axis of member.initializer.properties) {
              if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer)) continue;
              const values: Record<string, string[]> = {};
              for (const value of axis.initializer.properties) {
                if (ts.isPropertyAssignment(value)) values[nameOf(value.name)] = tokensOf(value.initializer);
              }
              variants[nameOf(axis.name)] = values;
            }
          }
          if (nameOf(member.name) === 'compoundVariants' && ts.isArrayLiteralExpression(member.initializer)) {
            for (const entry of member.initializer.elements) {
              if (!ts.isObjectLiteralExpression(entry)) continue;
              for (const field of entry.properties) {
                if (ts.isPropertyAssignment(field) && /^(class|className)$/.test(nameOf(field.name))) compound.push(...tokensOf(field.initializer));
              }
            }
          }
        }
      }
      parts[name] = { exported: exported.has(name), base: base ? tokensOf(base) : [], variants, ...(compound.length ? { compound } : {}) };
    }
  }
  return parts;
}

function main(): number {
  const args = process.argv.slice(2);
  const clone = args.includes('--clone') ? args[args.indexOf('--clone') + 1] : undefined;
  if (!clone) {
    // A runner that calls every scripts/gen-*.ts must not fail here: the file is already data.
    if (existsSync(join(ROOT, CLASSES_PATH))) {
      console.log(`kept ${CLASSES_PATH}: it is generated once. Pass --clone <path to shadcn-ui/ui apps/v4> to regenerate it.`);
      return 0;
    }
    console.log(`${CLASSES_PATH} does not exist. Give --clone <path to shadcn-ui/ui apps/v4>.`);
    return 2;
  }
  if (!existsSync(join(clone, UI)) || !existsSync(join(clone, STYLE))) {
    console.log(`${clone} does not hold ${UI}/ and ${STYLE}.`);
    return 2;
  }
  let commit = 'unknown commit';
  try {
    commit = execFileSync('git', ['-C', clone, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    // Not a git checkout. The file still records where it came from.
  }
  const style = readStyle(readFileSync(join(clone, STYLE), 'utf8'));
  const unread: string[] = [];
  const components: Record<string, { parts: Record<string, ShadcnPart> }> = {};
  for (const file of readdirSync(join(clone, UI)).sort()) {
    if (!file.endsWith('.tsx')) continue;
    components[file.slice(0, -'.tsx'.length)] = { parts: readReactClasses(file, readFileSync(join(clone, UI, file), 'utf8'), unread) };
  }
  const written = new Set<string>();
  for (const component of Object.values(components)) {
    for (const part of Object.values(component.parts)) {
      const lists = [...(part.elements ?? []).map((element) => element.tokens), part.base ?? [], part.compound ?? [], ...Object.values(part.variants ?? {}).flatMap((axis) => Object.values(axis))];
      for (const token of lists.flat()) if (/^cn-[a-z0-9-]+$/.test(token)) written.add(token);
    }
  }
  const names = [...written].sort();
  const classes: ShadcnClasses = {
    source: `shadcn-ui/ui at ${commit}, apps/v4/${UI}`,
    style: `apps/v4/${STYLE}`,
    rules: Object.fromEntries(names.filter((name) => style.has(name)).map((name) => [name, style.get(name)!])),
    ruleOrder: [...style.keys()].filter((name) => written.has(name)),
    noRule: names.filter((name) => !style.has(name)),
    unread,
    components,
  };
  writeFileSync(join(ROOT, CLASSES_PATH), `${JSON.stringify(classes, null, 2)}\n`);
  const parts = Object.values(components).reduce((sum, component) => sum + Object.keys(component.parts).length, 0);
  console.log(`wrote ${CLASSES_PATH}: ${Object.keys(components).length} components, ${parts} parts, ${classes.noRule.length} of ${names.length} cn-* names with no rule, from ${classes.source}`);
  for (const line of unread) console.log(`  UNREAD ${line}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
