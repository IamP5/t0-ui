// Reads every class token out of a TypeScript or HTML source, with the TypeScript parser and
// Angular's own template parser. Nothing here knows a component by name.
//
// A class position is a place whose value ends up in an element's class list:
//   - every argument of cn(), clsx(), twMerge() and cva(), the cva variants and compoundVariants;
//   - `class` and `[class]` and `[class.x]` in a decorator's `host`;
//   - `class`, `[class]`, `[class.x]`, `[ngClass]` and any attribute or input whose name ends in
//     `class` or `className`, in an inline template or a `templateUrl` file;
//   - every const, member, function and lookup table that such a place names, in this file or in
//     the file of the repo it is imported from, through any chain of imports and re-exports.
// An expression in a class position that this file cannot follow is reported, never skipped.
//
// An imported name is one of two things. Its module is a file of this repo, by a relative path or
// by an alias of tsconfig.json: then its declaration is read with the rules of a local name, and a
// declaration that is not a class value (a class, a type, an enum) is reported. Or its module is a
// package that node_modules holds: then it has no source token to read. A module that is neither
// is reported.
import * as ng from '@angular/compiler';
import { dirname, join } from 'node:path';
import ts from 'typescript';

/** The class position that reached a token through an import. */
export interface Via {
  /** The file that was read, from the repo root. */
  readonly file: string;
  /** The line in `file` of the imported name. */
  readonly line: number;
  /** The imported name as `file` writes it. */
  readonly name: string;
}

export interface Token {
  /**
   * The file the token is written in, from the repo root. It differs from the file that was read
   * for a `templateUrl` file and for a token that an import reached.
   */
  readonly file: string;
  readonly token: string;
  /** Offset of the token in `file`, or -1 when the string has escapes and the offset is not known. */
  readonly start: number;
  readonly line: number;
  /** The const, member or template the token belongs to, in `file`. */
  readonly where: string;
  /** Set when the file that was read reaches the token through an import. */
  readonly via?: Via;
}

export interface Unread {
  readonly file: string;
  readonly line: number;
  /** The expression text. */
  readonly text: string;
  readonly why: string;
}

/** A string literal outside every class position. The check tests whether it reads as classes. */
export interface Loose {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  /** `file:offset` of the string, the form of `Extracted.reached`. */
  readonly key: string;
}

export interface Extracted {
  readonly tokens: readonly Token[];
  /** How many strings and attributes in class positions were read. */
  readonly positions: number;
  readonly unread: readonly Unread[];
  readonly loose: readonly Loose[];
  /** `file:offset` of every string a class position reached, also in a file an import led to. */
  readonly reached: readonly string[];
}

export interface Options {
  /**
   * Whether a cva function declared in `file` is read on its own, so that a call of it from
   * another file reads nothing, as a call of a cva function of the same file does. Left out, a
   * call of an imported cva function reads every string of that function.
   */
  readonly cvaUnit?: (file: string) => boolean;
  /**
   * Whether a call of a cva function reads every string of that function, also one of the same
   * file. `extractMerges` sets it, because a part that calls a cva function writes those tokens.
   */
  readonly cvaWhole?: boolean;
}

/** One class position of a template element: the attribute or input, and the tokens it holds. */
export interface ClassUse {
  /** `class`, or the name of an input such as `contentClass`. */
  readonly attribute: string;
  readonly tokens: readonly Token[];
}

/** One element of a template, for a check that needs to know which part an element is. */
export interface ElementUse {
  readonly file: string;
  readonly line: number;
  readonly tag: string;
  /** Every attribute and input by name, with the value of a text attribute and `''` for the rest. */
  readonly attributes: readonly (readonly [name: string, value: string])[];
  /** Its class positions that hold at least one token. */
  readonly classes: readonly ClassUse[];
}

/** A `cn()` call of a part that takes the class its consumer passes. */
export interface Merge {
  /** The class name of the part. */
  readonly part: string;
  readonly file: string;
  readonly line: number;
  /** The `selector` of the part's decorator. */
  readonly selector: string;
  /** The attribute the consumer writes: `class`, or an input such as `contentClass`. */
  readonly attribute: string;
  /** The function that is called, such as `cn`. */
  readonly callee: string;
  /** Every token the other arguments of the call can give, in the order of the arguments. */
  readonly tokens: readonly Token[];
}

/** Reads a file by its path from the repo root. `undefined` when it does not exist. */
export type Read = (path: string) => string | undefined;

const CLASS_FUNCTIONS = new Set(['cn', 'override', 'clsx', 'twMerge', 'cx']);
// Their value arrives at run time, from the app or from Angular. No source token to read.
const RUNTIME = new Set(['input', 'input.required', 'model', 'model.required', 'inject']);
const CLASS_ATTRIBUTE = /class(Name)?$/i;
const HOST_PREFIX = '<i [class]="';

const isString = (node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

const lineIn = (text: string, offset: number) => text.slice(0, Math.max(0, offset)).split('\n').length;

/** What an import binds a name to: `name` is the export of `spec`, `default`, or `*` for a namespace. */
interface Imported {
  readonly spec: string;
  readonly name: string;
}

interface Located {
  readonly reader: Reader;
  readonly node: ts.Node;
}

const isImported = (found: unknown): found is Imported => typeof found === 'object' && found !== null && 'spec' in found;
const exportedAs = (node: ts.Node, name: string) => {
  const modifiers = ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : [];
  if (!modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) return false;
  return modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword) === (name === 'default');
};
const isCva = (node: ts.Node) =>
  ts.isVariableDeclaration(node) && !!node.initializer && ts.isCallExpression(node.initializer) && node.initializer.expression.getText() === 'cva';

/** One walk: what it found, and every file it opened on the way. */
class Run {
  readonly tokens: Token[] = [];
  readonly unread: Unread[] = [];
  positions = 0;
  readonly seen = new Set<string>();
  readonly walking = new Set<ts.Node>();
  /** Set while the walk is inside a file that an import of the file being read led to. */
  via: Via | undefined;
  /** Set by `extractElements`: every element of every template the walk reads. */
  elements: ElementUse[] | undefined;
  readonly #readers = new Map<string, Reader | undefined>();
  #aliases: [pattern: string, targets: readonly string[]][] | undefined;

  constructor(
    readonly read: Read,
    readonly options: Options = {},
  ) {}

  /** The reader of a `.ts` file of the repo, `undefined` when there is no such file. */
  reader(file: string, parsed?: ts.SourceFile): Reader | undefined {
    if (!this.#readers.has(file)) {
      const text = parsed?.text ?? this.read(file);
      const source = text === undefined ? undefined : (parsed ?? ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
      this.#readers.set(file, source ? new Reader(file, source.text, this, source) : undefined);
    }
    return this.#readers.get(file);
  }

  /** The `paths` of tsconfig.json, each target as a path from the repo root. */
  aliases(): readonly [pattern: string, targets: readonly string[]][] {
    if (!this.#aliases) {
      const text = this.read('tsconfig.json');
      const config = text === undefined ? undefined : (ts.parseConfigFileTextToJson('tsconfig.json', text).config as { compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } } | undefined);
      const base = config?.compilerOptions?.baseUrl ?? '.';
      this.#aliases = Object.entries(config?.compilerOptions?.paths ?? {}).map(([pattern, targets]) => [pattern, targets.map((target) => join(base, target))]);
    }
    return this.#aliases;
  }

  /**
   * The file a module specifier names. `external`: a package of node_modules, or a module of Node.
   * `undefined`: neither that nor a `.ts` file of the repo.
   */
  module(spec: string, from: string): Reader | 'external' | undefined {
    const candidates: string[] = [];
    if (spec.startsWith('.')) candidates.push(join(dirname(from), spec));
    else {
      for (const [pattern, targets] of this.aliases()) {
        const star = pattern.indexOf('*');
        if (star < 0) {
          if (spec === pattern) candidates.push(...targets);
          continue;
        }
        const [head, tail] = [pattern.slice(0, star), pattern.slice(star + 1)];
        if (spec.length < head.length + tail.length || !spec.startsWith(head) || !spec.endsWith(tail)) continue;
        const middle = spec.slice(head.length, spec.length - tail.length);
        candidates.push(...targets.map((target) => target.replace('*', middle)));
      }
    }
    if (candidates.length === 0) {
      if (spec.startsWith('.')) return undefined;
      if (spec.startsWith('node:')) return 'external';
      const name = spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');
      return this.read(`node_modules/${name}/package.json`) === undefined ? undefined : 'external';
    }
    for (const candidate of candidates) {
      for (const path of [candidate, `${candidate}.ts`, `${candidate}/index.ts`]) {
        if (!path.endsWith('.ts') || path.endsWith('.d.ts')) continue;
        const reader = this.reader(path);
        if (reader) return reader;
      }
    }
    return undefined;
  }
}

class Reader {
  constructor(
    readonly file: string,
    readonly text: string,
    readonly run: Run,
    /** `undefined` for an `.html` file. */
    readonly source?: ts.SourceFile,
  ) {}

  get read(): Read {
    return this.run.read;
  }

  /** Splits `value` into tokens. `base` is the offset of `value` in `file`, when `raw` is its source text. */
  add(file: string, fileText: string, value: string, base: number, where: string, at: number): void {
    const key = `${file}:${base >= 0 ? base : `${at}:${value}`}`;
    if (this.run.seen.has(key)) return;
    this.run.seen.add(key);
    this.run.positions++;
    const via = this.run.via && this.run.via.file !== file ? { via: this.run.via } : {};
    const raw = base >= 0 ? fileText.slice(base, base + value.length) : '';
    let cursor = 0;
    for (const match of value.matchAll(/\S+/g)) {
      let start = -1;
      if (base >= 0) {
        const found = raw === value ? match.index : fileText.indexOf(match[0], base + cursor) - base;
        if (found >= 0 && found <= cursor + 2 * value.length && fileText.startsWith(match[0], base + found)) {
          start = base + found;
          cursor = found + match[0].length;
        }
      }
      this.run.tokens.push({ file, token: match[0], start, line: lineIn(fileText, start >= 0 ? start : at), where, ...via });
    }
  }

  miss(file: string, fileText: string, at: number, text: string, why: string): void {
    this.run.unread.push({ file, line: lineIn(fileText, at), text: text.replace(/\s+/g, ' ').slice(0, 120), why });
  }

  /** Reports `node` in the file it is written in, which is not this file when an import led here. */
  missNode(node: ts.Node, why: string): void {
    const source = node.getSourceFile();
    this.miss(source.fileName, source.text, node.getStart(), node.getText(), why);
  }

  // ---- TypeScript ------------------------------------------------------------------------

  literal(node: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral, where: string): void {
    this.add(this.file, this.text, node.text, node.getStart() + 1, where, node.getStart());
  }

  /** The name a reader would use for where `node` is written. */
  whereOf(node: ts.Node): string {
    for (let at: ts.Node | undefined = node; at; at = at.parent) {
      if (ts.isPropertyDeclaration(at) || ts.isMethodDeclaration(at) || ts.isGetAccessor(at)) {
        const owner = ts.isClassDeclaration(at.parent) ? (at.parent.name?.text ?? 'class') : 'class';
        return `${owner}.${at.name.getText()}`;
      }
      if (ts.isDecorator(at) && ts.isClassDeclaration(at.parent)) return `the decorator of ${at.parent.name?.text}`;
      if (ts.isVariableDeclaration(at) && ts.isSourceFile(at.parent.parent.parent)) return at.name.getText();
      if (ts.isFunctionDeclaration(at) && at.name) return `${at.name.text}()`;
    }
    return 'the file';
  }

  /** What a name means where it is used: a local or top-level declaration, a parameter, or an import. */
  resolve(name: string, from: ts.Node): ts.Node | 'runtime' | Imported | undefined {
    for (let scope: ts.Node | undefined = from; scope; scope = scope.parent) {
      if (ts.isFunctionLike(scope)) {
        for (const parameter of scope.parameters) {
          if (parameter.name.getText().split(/\W+/).includes(name)) return 'runtime';
        }
      }
      if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue;
      for (const statement of scope.statements) {
        if (ts.isVariableStatement(statement)) {
          for (const declaration of statement.declarationList.declarations) {
            if (ts.isIdentifier(declaration.name) && declaration.name.text === name) return declaration;
            if (!ts.isIdentifier(declaration.name) && declaration.name.getText().split(/\W+/).includes(name))
              return 'runtime';
          }
        }
        if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) return statement;
        if (ts.isImportDeclaration(statement)) {
          const clause = statement.importClause;
          const bindings = clause?.namedBindings;
          const spec = (statement.moduleSpecifier as ts.StringLiteral).text;
          if (clause?.name?.text === name) return { spec, name: 'default' };
          if (bindings && ts.isNamespaceImport(bindings) && bindings.name.text === name) return { spec, name: '*' };
          const element = bindings && ts.isNamedImports(bindings) ? bindings.elements.find((e) => e.name.text === name) : undefined;
          if (element) return { spec, name: (element.propertyName ?? element.name).text };
        }
      }
    }
    return undefined;
  }

  /**
   * The declaration this file exports as `name`, through any chain of re-exports. `external` when
   * the chain ends in a package. `undefined` when the name is not found.
   */
  exported(name: string, hops: Set<string>): Located | 'external' | undefined {
    const key = `${this.file}#${name}`;
    if (!this.source || hops.has(key)) return undefined;
    hops.add(key);
    const stars: string[] = [];
    for (const statement of this.source.statements) {
      if (ts.isVariableStatement(statement) && exportedAs(statement, name)) {
        const found = statement.declarationList.declarations.find((declaration) => declaration.name.getText() === name);
        if (found) return { reader: this, node: found };
      }
      const named = ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) || ts.isEnumDeclaration(statement);
      if (named && exportedAs(statement, name) && (name === 'default' || statement.name?.text === name)) return { reader: this, node: statement };
      if (ts.isExportAssignment(statement) && !statement.isExportEquals && name === 'default') return { reader: this, node: statement };
      if (!ts.isExportDeclaration(statement)) continue;
      const spec = statement.moduleSpecifier && isString(statement.moduleSpecifier) ? statement.moduleSpecifier.text : undefined;
      if (!statement.exportClause) {
        if (spec !== undefined) stars.push(spec);
        continue;
      }
      if (!ts.isNamedExports(statement.exportClause)) continue;
      const element = statement.exportClause.elements.find((entry) => entry.name.text === name);
      if (!element) continue;
      const local = (element.propertyName ?? element.name).text;
      if (spec !== undefined) return this.locate({ spec, name: local }, hops);
      const found = this.resolve(local, this.source);
      if (isImported(found)) return this.locate(found, hops);
      return found === undefined || found === 'runtime' ? undefined : { reader: this, node: found };
    }
    for (const spec of stars) {
      const found = this.locate({ spec, name }, hops);
      if (found !== undefined) return found;
    }
    return undefined;
  }

  /** The declaration an import of this file names, with the reader of the file that holds it. */
  locate(found: Imported, hops = new Set<string>()): Located | 'external' | undefined {
    const target = this.run.module(found.spec, this.file);
    return target === 'external' || target === undefined ? target : target.exported(found.name, hops);
  }

  /** Reads what an imported name is declared as, in its own file. `walk` gets the declaration. */
  imported(found: Imported, origin: ts.Node, walk: (at: Located) => void): void {
    const at = this.locate(found);
    if (at === 'external') return; // A package has no source token to read.
    if (at === undefined) {
      const what = found.name === '*' ? 'the namespace' : found.name === 'default' ? 'the default export' : found.name;
      return this.missNode(origin, `names ${what} of '${found.spec}', which is not an export the check finds in a file of this repo or in a package of node_modules`);
    }
    const outer = this.run.via;
    this.run.via ??= { file: this.file, line: lineIn(this.text, origin.getStart()), name: origin.getText() };
    try {
      walk(at);
    } finally {
      this.run.via = outer;
    }
  }

  member(owner: ts.ClassLikeDeclaration | undefined, name: string): ts.ClassElement | undefined {
    return owner?.members.find((member) => member.name?.getText() === name);
  }

  /** Follows a declaration a class position names. */
  declaration(target: ts.Node, origin: ts.Node): void {
    if (this.run.walking.has(target)) return;
    this.run.walking.add(target);
    try {
      if (ts.isVariableDeclaration(target) || ts.isPropertyDeclaration(target)) {
        if (target.initializer) this.collect(target.initializer);
      } else if (ts.isFunctionLike(target)) {
        this.returns(target);
      } else if (ts.isExportAssignment(target)) {
        this.collect(target.expression);
      } else {
        this.missNode(origin, 'names a declaration that is not a const, a member or a function');
      }
    } finally {
      this.run.walking.delete(target);
    }
  }

  returns(fn: ts.SignatureDeclaration): void {
    const body = (fn as ts.FunctionLikeDeclaration).body;
    if (!body) return;
    if (!ts.isBlock(body)) return this.collect(body);
    const visit = (node: ts.Node): void => {
      if (ts.isFunctionLike(node)) return;
      if (ts.isReturnStatement(node) && node.expression) this.collect(node.expression);
      node.forEachChild(visit);
    };
    body.forEachChild(visit);
  }

  /** Reads `this.x`, `x` or `TABLE` and walks what it is declared as. A lookup table gives every value. */
  named(node: ts.Expression, called: boolean): void {
    if (ts.isPropertyAccessExpression(node) && node.expression.kind === ts.SyntaxKind.ThisKeyword) {
      let owner: ts.Node | undefined = node;
      while (owner && !ts.isClassLike(owner)) owner = owner.parent;
      const found = this.member(owner as ts.ClassLikeDeclaration | undefined, node.name.text);
      if (found) return this.declaration(found, node);
      return this.missNode(node, 'names a member this class does not declare');
    }
    if (ts.isIdentifier(node)) {
      if (node.text === 'undefined') return;
      const found = this.resolve(node.text, node);
      if (found === 'runtime') return;
      if (found === undefined)
        return this.missNode(node, 'names something this file does not declare');
      if (isImported(found)) {
        return this.imported(found, node, (at) => {
          // A call of a cva() result that is read on its own picks among the strings read there.
          if (called && isCva(at.node) && !this.run.options.cvaWhole && this.run.options.cvaUnit?.(at.reader.file)) return;
          at.reader.declaration(at.node, node);
        });
      }
      // A call of a local cva() result picks among the strings read where cva() is called.
      if (called && isCva(found) && !this.run.options.cvaWhole) return;
      return this.declaration(found, node);
    }
    this.missNode(node, 'is an expression the check cannot follow');
  }

  /** Walks an expression whose value is a class list. */
  collect(node: ts.Expression): void {
    if (isString(node)) return this.literal(node, this.whereOf(node));
    if (ts.isTemplateExpression(node)) {
      const chunks = [node.head, ...node.templateSpans.map((span) => span.literal)];
      chunks.forEach((chunk, index) => {
        const glued = (index > 0 && /^\S/.test(chunk.text)) || (index < chunks.length - 1 && /\S$/.test(chunk.text));
        if (glued) this.miss(this.file, this.text, chunk.getStart(), node.getText(), 'builds a class name from pieces, so no whole token can be read');
        else this.add(this.file, this.text, chunk.text, chunk.getStart() + 1, this.whereOf(node), chunk.getStart());
      });
      for (const span of node.templateSpans) this.collect(span.expression);
      return;
    }
    if (
      ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isNonNullExpression(node) ||
      ts.isSatisfiesExpression(node)
    )
      return this.collect(node.expression);
    if (ts.isConditionalExpression(node)) {
      this.collect(node.whenTrue);
      return this.collect(node.whenFalse);
    }
    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken.kind;
      if (operator === ts.SyntaxKind.AmpersandAmpersandToken) return this.collect(node.right);
      if (operator === ts.SyntaxKind.BarBarToken || operator === ts.SyntaxKind.QuestionQuestionToken) {
        this.collect(node.left);
        return this.collect(node.right);
      }
      if (operator === ts.SyntaxKind.PlusToken)
        return this.missNode(node, 'joins strings with +, so no whole token can be read. Pass the pieces to cn()');
      return; // A comparison gives a boolean, which cn() drops.
    }
    if (ts.isPrefixUnaryExpression(node) || ts.isNumericLiteral(node)) return;
    if (
      node.kind === ts.SyntaxKind.NullKeyword ||
      node.kind === ts.SyntaxKind.TrueKeyword ||
      node.kind === ts.SyntaxKind.FalseKeyword
    )
      return;
    if (ts.isArrayLiteralExpression(node)) {
      for (const element of node.elements) this.collect(ts.isSpreadElement(element) ? element.expression : element);
      return;
    }
    if (ts.isObjectLiteralExpression(node)) {
      // clsx reads an object's keys as class names and its values as conditions.
      for (const member of node.properties) {
        if (!member.name) continue;
        if (isString(member.name)) this.literal(member.name, this.whereOf(node));
        else if (ts.isIdentifier(member.name))
          this.add(this.file, this.text, member.name.text, member.name.getStart(), this.whereOf(node), member.name.getStart());
        else this.missNode(member.name, 'is a computed class name');
      }
      return;
    }
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return this.returns(node);
    if (ts.isElementAccessExpression(node)) return this.table(node.expression, node);
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (CLASS_FUNCTIONS.has(callee)) {
        for (const argument of node.arguments) this.collect(argument);
        return;
      }
      if (callee === 'cva') return this.cva(node);
      if (callee === 'computed' || callee === 'signal') {
        if (node.arguments[0]) this.collect(node.arguments[0]);
        return;
      }
      if (RUNTIME.has(callee)) return;
      return this.named(node.expression, true);
    }
    if (ts.isPropertyAccessExpression(node) && node.expression.kind !== ts.SyntaxKind.ThisKeyword)
      return this.table(node.expression, node);
    this.named(node, false);
  }

  /** `SIZES[size]` and `SIZES.sm`: every value of the table can be the class list. */
  table(target: ts.Expression, origin: ts.Expression): void {
    const found = ts.isIdentifier(target) ? this.resolve(target.text, target) : undefined;
    if (found === 'runtime') return;
    if (isImported(found)) {
      // `ns.NAME` of `import * as ns` is the export NAME, not a table.
      if (found.name === '*' && ts.isPropertyAccessExpression(origin))
        return this.imported({ spec: found.spec, name: origin.name.text }, origin, (at) => at.reader.declaration(at.node, origin));
      return this.imported(found, origin, (at) => at.reader.values(at.node, origin));
    }
    this.values(found, origin);
  }

  /** Every value of the table that `found` declares. `origin` is the expression that reads it. */
  values(found: ts.Node | undefined, origin: ts.Expression): void {
    const init = found && ts.isVariableDeclaration(found) ? found.initializer : undefined;
    // `{…} as const satisfies T` and `{…} satisfies T as const` wrap the object twice.
    let object = init;
    while (object && (ts.isAsExpression(object) || ts.isSatisfiesExpression(object))) object = object.expression;
    if (!object || !ts.isObjectLiteralExpression(object))
      return this.missNode(origin, 'reads a property of something that is not a top-level object of class strings');
    for (const member of object.properties) {
      if (ts.isPropertyAssignment(member)) this.collect(member.initializer);
      else this.missNode(member, 'is not a plain property of a class table');
    }
  }

  cva(call: ts.CallExpression): void {
    const [base, config] = call.arguments;
    if (base) this.collect(base);
    if (!config) return;
    if (!ts.isObjectLiteralExpression(config))
      return this.missNode(config, 'is a cva config that is not an object literal');
    for (const member of config.properties) {
      if (!ts.isPropertyAssignment(member)) continue;
      const key = member.name.getText();
      if (key === 'variants' && ts.isObjectLiteralExpression(member.initializer)) {
        for (const axis of member.initializer.properties) {
          if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer)) {
            this.missNode(axis, 'is a cva variant axis that is not an object literal');
            continue;
          }
          for (const value of axis.initializer.properties) {
            if (ts.isPropertyAssignment(value)) this.collect(value.initializer);
            else this.missNode(value, 'is not a plain cva variant value');
          }
        }
      } else if (key === 'compoundVariants' && ts.isArrayLiteralExpression(member.initializer)) {
        for (const entry of member.initializer.elements) {
          if (!ts.isObjectLiteralExpression(entry)) continue;
          for (const field of entry.properties) {
            if (ts.isPropertyAssignment(field) && /^(class|className)$/.test(field.name.getText()))
              this.collect(field.initializer);
          }
        }
      }
    }
  }

  /** Every string literal no class position reached, for the check to test. */
  loose(source: ts.SourceFile, skip: ReadonlySet<ts.Node>): Loose[] {
    const found: Loose[] = [];
    const visit = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return;
      const key = `${this.file}:${node.getStart() + 1}`;
      if (isString(node) && !skip.has(node) && !this.run.seen.has(key))
        found.push({ file: this.file, line: lineIn(this.text, node.getStart()), text: node.text, key });
      node.forEachChild(visit);
    };
    visit(source);
    return found;
  }

  // ---- Angular templates -----------------------------------------------------------------

  /**
   * Walks an Angular expression in a class position. `base` is the offset in `file` of the
   * template the expression's spans count from, or -1 when that is not known.
   */
  expression(
    ast: ng.AST,
    file: string,
    fileText: string,
    base: number,
    owner: ts.ClassLikeDeclaration | undefined,
    where: string,
    at: number,
  ): void {
    const walk = (node: ng.AST): void => this.expression(node, file, fileText, base, owner, where, at);
    const spanStart = base >= 0 ? base + ast.sourceSpan.start : -1;
    const source = () => (spanStart >= 0 ? fileText.slice(spanStart, base + ast.sourceSpan.end) : where);
    const miss = (why: string) => this.miss(file, fileText, spanStart >= 0 ? spanStart : at, source(), why);
    const member = (name: string) => {
      const found = this.member(owner, name);
      if (!found) return miss(`names ${name}, which the component class does not declare`);
      if (ts.isPropertyDeclaration(found) || ts.isFunctionLike(found)) return this.declaration(found, found);
      miss(`names ${name}, which is not a property or a method`);
    };
    const own = (receiver: ng.AST) => receiver instanceof ng.ImplicitReceiver;

    if (ast instanceof ng.ASTWithSource) return walk(ast.ast);
    if (ast instanceof ng.EmptyExpr || ast instanceof ng.PrefixNot) return;
    if (ast instanceof ng.LiteralPrimitive) {
      if (typeof ast.value === 'string')
        this.add(file, fileText, ast.value, spanStart >= 0 ? spanStart + 1 : -1, where, at);
      return;
    }
    if (ast instanceof ng.ParenthesizedExpression) return walk(ast.expression);
    if (ast instanceof ng.Conditional) {
      walk(ast.trueExp);
      return walk(ast.falseExp);
    }
    if (ast instanceof ng.Binary) {
      if (ast.operation === '&&') return walk(ast.right);
      if (ast.operation === '||' || ast.operation === '??') {
        walk(ast.left);
        return walk(ast.right);
      }
      if (ast.operation === '+') return miss('joins strings with +, so no whole token can be read');
      return;
    }
    if (ast instanceof ng.LiteralArray) return ast.expressions.forEach(walk);
    if (ast instanceof ng.LiteralMap) {
      for (const entry of ast.keys) {
        if ('key' in entry) this.add(file, fileText, entry.key, -1, where, spanStart >= 0 ? spanStart : at);
        else miss('spreads an object into a class map');
      }
      return;
    }
    if (ast instanceof ng.Interpolation) {
      ast.strings.forEach((chunk, index) => {
        const glued = (index > 0 && /^\S/.test(chunk)) || (index < ast.strings.length - 1 && /\S$/.test(chunk));
        if (glued) miss('builds a class name from pieces, so no whole token can be read');
        else this.add(file, fileText, chunk, -1, where, (spanStart >= 0 ? spanStart : at) + index);
      });
      return ast.expressions.forEach(walk);
    }
    if (ast instanceof ng.Call && ast.receiver instanceof ng.PropertyRead && own(ast.receiver.receiver))
      return member(ast.receiver.name);
    if (ast instanceof ng.PropertyRead && own(ast.receiver)) return member(ast.name);
    miss('is an expression the check cannot follow');
  }

  /** Reads every class position of a template. `base` is the template's offset in `file`, or -1. */
  template(
    template: string,
    file: string,
    fileText: string,
    base: number,
    owner: ts.ClassLikeDeclaration | undefined,
    where: string,
    at: number,
  ): void {
    const parsed = ng.parseTemplate(template, file, { preserveWhitespaces: true });
    if (parsed.errors?.length) {
      this.miss(file, fileText, at, where, `does not parse as an Angular template: ${parsed.errors[0]!.msg}`);
      return;
    }
    const reader = this;
    const offset = (span: ng.ParseSourceSpan | undefined) => (base >= 0 && span ? base + span.start.offset : -1);
    const uses: ClassUse[] = [];
    const use = (attribute: string, from: number) => {
      if (reader.run.tokens.length > from) uses.push({ attribute, tokens: reader.run.tokens.slice(from) });
    };
    const attributes = (list: readonly ng.TmplAstTextAttribute[]) => {
      for (const attribute of list) {
        if (!CLASS_ATTRIBUTE.test(attribute.name) || !attribute.valueSpan) continue;
        const from = reader.run.tokens.length;
        reader.add(file, fileText, attribute.value, offset(attribute.valueSpan), where, offset(attribute.sourceSpan));
        use(attribute.name, from);
      }
    };
    const inputs = (list: readonly ng.TmplAstBoundAttribute[]) => {
      for (const input of list) {
        const start = offset(input.sourceSpan);
        const from = reader.run.tokens.length;
        if (input.type === ng.BindingType.Class) {
          const key = offset(input.keySpan);
          const found = key >= 0 ? fileText.indexOf(input.name, key) : -1;
          const inKey = found >= 0 && input.keySpan && found < key + input.keySpan.toString().length;
          reader.add(file, fileText, input.name, inKey ? found : -1, where, start >= 0 ? start : at);
        } else if (CLASS_ATTRIBUTE.test(input.name) && input.type !== ng.BindingType.Style) {
          reader.expression(input.value, file, fileText, base, owner, where, start >= 0 ? start : at);
          use(input.name, from);
        }
      }
    };
    const record = (node: ng.TmplAstElement | ng.TmplAstTemplate, tag: string) => {
      const start = node.sourceSpan.start.offset;
      reader.run.elements?.push({
        file,
        line: base >= 0 ? lineIn(fileText, base + start) : lineIn(fileText, at) + lineIn(template, start) - 1,
        tag,
        attributes: [...node.attributes.map((entry) => [entry.name, entry.value] as const), ...node.inputs.map((entry) => [entry.name, ''] as const)],
        classes: uses.splice(0),
      });
    };
    class Visitor extends ng.TmplAstRecursiveVisitor {
      override visitElement(element: ng.TmplAstElement): void {
        attributes(element.attributes);
        inputs(element.inputs);
        record(element, element.name);
        super.visitElement(element);
      }
      override visitTemplate(node: ng.TmplAstTemplate): void {
        attributes(node.attributes);
        inputs(node.inputs);
        record(node, node.tagName ?? 'ng-template');
        super.visitTemplate(node);
      }
      override visitContent(content: ng.TmplAstContent): void {
        attributes(content.attributes);
        super.visitContent(content);
      }
    }
    ng.tmplAstVisitAll(new Visitor(), parsed.nodes);
  }

  /** A `@Component` or `@Directive` config: its host bindings and its template. */
  decorator(config: ts.ObjectLiteralExpression, owner: ts.ClassDeclaration, skip: Set<ts.Node>): void {
    const name = owner.name?.text ?? 'class';
    const literalBase = (node: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral) =>
      this.text.slice(node.getStart() + 1, node.end - 1) === node.text ? node.getStart() + 1 : -1;
    for (const member of config.properties) {
      if (!ts.isPropertyAssignment(member)) continue;
      const key = isString(member.name) ? member.name.text : member.name.getText();
      // `template: SHARED` names a top-level const that two parts render.
      const named = ts.isIdentifier(member.initializer) ? this.resolve(member.initializer.text, member) : undefined;
      const shared = named && typeof named !== 'string' && ts.isVariableDeclaration(named) ? named.initializer : undefined;
      const value = key === 'template' && shared ? shared : member.initializer;
      if (key === 'host' && ts.isObjectLiteralExpression(value)) {
        for (const binding of value.properties) {
          if (!ts.isPropertyAssignment(binding)) continue;
          const bound = isString(binding.name) ? binding.name.text : binding.name.getText();
          const toggled = /^\[class\.(.+)\]$/.exec(bound);
          if (toggled && isString(binding.name)) {
            skip.add(binding.name);
            this.add(this.file, this.text, toggled[1]!, binding.name.getStart() + 1 + '[class.'.length, `host of ${name}`, binding.name.getStart());
          }
          if (bound !== 'class' && bound !== '[class]' && bound !== '[attr.class]') {
            if (isString(binding.initializer)) skip.add(binding.initializer);
            continue;
          }
          if (!isString(binding.initializer)) {
            this.missNode(binding, 'is a host class binding that is not one string');
            continue;
          }
          skip.add(binding.initializer);
          if (bound === 'class') {
            this.literal(binding.initializer, `host of ${name}`);
            continue;
          }
          const base = literalBase(binding.initializer);
          const wrapped = `${HOST_PREFIX}${binding.initializer.text.replaceAll('"', "'")}"></i>`;
          const parsed = ng.parseTemplate(wrapped, this.file);
          const input = (parsed.nodes[0] as ng.TmplAstElement | undefined)?.inputs?.[0];
          if (parsed.errors?.length || !input) {
            this.missNode(binding, 'is a host class binding that does not parse');
            continue;
          }
          this.expression(input.value, this.file, this.text, base >= 0 ? base - HOST_PREFIX.length : -1, owner, `host of ${name}`, binding.getStart());
        }
      } else if (key === 'template') {
        if (!isString(value)) {
          this.miss(this.file, this.text, value.getStart(), 'template', `of ${name} is not one string, so its classes cannot be read`);
          continue;
        }
        skip.add(value);
        this.template(value.text, this.file, this.text, literalBase(value), owner, `the template of ${name}`, value.getStart());
      } else if (key === 'templateUrl' && isString(value)) {
        skip.add(value);
        const path = join(dirname(this.file), value.text);
        const html = this.read(path);
        if (html === undefined) this.miss(this.file, this.text, value.getStart(), value.text, 'is a templateUrl that does not exist');
        else this.template(html, path, html, 0, owner, `the template of ${name}`, 0);
      } else if (isString(value)) {
        skip.add(value); // selector, exportAs and the like
      }
    }
  }
}

/** The `.ts` file that owns an `.html` template through `templateUrl`, when it sits beside it. */
export function ownerOf(path: string, read: Read): string | undefined {
  if (!path.endsWith('.html')) return undefined;
  const beside = path.replace(/\.html$/, '.ts');
  const name = path.split('/').pop()!;
  return read(beside)?.includes(name) ? beside : undefined;
}

/** Every element of every template of one source file, with the class tokens written on it. */
export function extractElements(path: string, read: Read): ElementUse[] {
  const elements: ElementUse[] = [];
  extract(path, read, {}, elements);
  return elements;
}

/** Every class token of one source file. `path` is from the repo root. */
export function extract(path: string, read: Read, options: Options = {}, elements?: ElementUse[]): Extracted {
  const text = read(path);
  if (text === undefined) throw new Error(`${path} does not exist.`);
  const run = new Run(read, options);
  run.elements = elements;

  if (path.endsWith('.html')) {
    new Reader(path, text, run).template(text, path, text, 0, undefined, 'the template', 0);
    return { tokens: run.tokens, positions: run.positions, unread: run.unread, loose: [], reached: [...run.seen] };
  }

  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const reader = run.reader(path, source)!;
  const skip = new Set<ts.Node>();
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (CLASS_FUNCTIONS.has(callee) || callee === 'cva') return reader.collect(node);
    }
    if (ts.isClassDeclaration(node)) {
      for (const decorator of ts.getDecorators(node) ?? []) {
        const call = decorator.expression;
        if (!ts.isCallExpression(call) || !['Component', 'Directive'].includes(call.expression.getText())) continue;
        const config = call.arguments[0];
        if (config && ts.isObjectLiteralExpression(config)) reader.decorator(config, node, skip);
      }
    }
    node.forEachChild(visit);
  };
  visit(source);
  return { tokens: run.tokens, positions: run.positions, unread: run.unread, loose: reader.loose(source, skip), reached: [...run.seen] };
}

/** The class tokens one part of a file reaches, for K6. K2 does not use this. */
export interface Unit {
  /** The class name of a part, the const name of a cva function, or where a token outside both is written. */
  readonly name: string;
  readonly kind: 'part' | 'cva' | 'loose';
  /**
   * A part and a loose unit have one segment, `''`. A cva function has `base`, one `axis=value` per
   * variant value, and `compound`. A token that two parts reach through a shared const is in both,
   * and so is a token of a const in another file that a part imports: `Token.file` says where.
   */
  readonly segments: Readonly<Record<string, readonly Token[]>>;
}

/**
 * Every class token of one `.ts` source file, grouped by the part that reaches it. Each part is
 * read on its own, so a const that three parts name gives its tokens to all three. `extract` reads
 * the same tokens once each, and K2 keeps using that.
 */
export function extractUnits(path: string, read: Read, options: Options = {}): Unit[] {
  const text = read(path);
  if (text === undefined) throw new Error(`${path} does not exist.`);
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const units: Unit[] = [];
  const tokensOf = (walk: (reader: Reader) => void): Token[] => {
    const run = new Run(read, options);
    walk(run.reader(path, source)!);
    return run.tokens;
  };
  const calls = (reader: Reader, node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (CLASS_FUNCTIONS.has(callee) || callee === 'cva') return reader.collect(node);
    }
    node.forEachChild((child) => calls(reader, child));
  };
  const nameOf = (node: ts.PropertyName) => (isString(node) || ts.isIdentifier(node) ? node.text : node.getText());

  for (const statement of source.statements) {
    if (ts.isClassDeclaration(statement) && statement.name) {
      const tokens = tokensOf((reader) => {
        for (const decorator of ts.getDecorators(statement) ?? []) {
          const call = decorator.expression;
          if (!ts.isCallExpression(call) || !['Component', 'Directive'].includes(call.expression.getText())) continue;
          const config = call.arguments[0];
          if (config && ts.isObjectLiteralExpression(config)) reader.decorator(config, statement, new Set());
        }
        for (const member of statement.members) calls(reader, member);
      });
      units.push({ name: statement.name.text, kind: 'part', segments: { '': tokens } });
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      if (!ts.isIdentifier(declaration.name) || !init || !ts.isCallExpression(init) || init.expression.getText() !== 'cva') continue;
      const [base, config] = init.arguments;
      const segments: Record<string, Token[]> = { base: base ? tokensOf((reader) => reader.collect(base)) : [] };
      if (config && ts.isObjectLiteralExpression(config)) {
        for (const member of config.properties) {
          if (!ts.isPropertyAssignment(member)) continue;
          const key = member.name.getText();
          const value = member.initializer;
          if (key === 'variants' && ts.isObjectLiteralExpression(value)) {
            for (const axis of value.properties) {
              if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer)) continue;
              for (const entry of axis.initializer.properties) {
                if (!ts.isPropertyAssignment(entry)) continue;
                segments[`${nameOf(axis.name)}=${nameOf(entry.name)}`] = tokensOf((reader) => reader.collect(entry.initializer));
              }
            }
          } else if (key === 'compoundVariants' && ts.isArrayLiteralExpression(value)) {
            segments['compound'] = tokensOf((reader) => {
              for (const entry of value.elements) {
                if (!ts.isObjectLiteralExpression(entry)) continue;
                for (const field of entry.properties) {
                  if (ts.isPropertyAssignment(field) && /^(class|className)$/.test(field.name.getText())) reader.collect(field.initializer);
                }
              }
            });
          }
        }
      }
      units.push({ name: declaration.name.text, kind: 'cva', segments });
    }
  }

  // What no part and no cva function reaches is still a class position of the file.
  const key = (token: Token) => `${token.file}:${token.start >= 0 ? token.start : `${token.line}:${token.token}`}`;
  const reached = new Set(units.flatMap((unit) => Object.values(unit.segments).flat()).map(key));
  const loose = new Map<string, Token[]>();
  for (const token of extract(path, read, options).tokens) {
    if (reached.has(key(token))) continue;
    loose.set(token.where, [...(loose.get(token.where) ?? []), token]);
  }
  for (const [where, tokens] of loose) units.push({ name: where, kind: 'loose', segments: { '': tokens } });
  return units;
}

const decoratorConfig = (node: ts.ClassDeclaration) => {
  for (const decorator of ts.getDecorators(node) ?? []) {
    const call = decorator.expression;
    if (!ts.isCallExpression(call) || !['Component', 'Directive'].includes(call.expression.getText())) continue;
    const config = call.arguments[0];
    if (config && ts.isObjectLiteralExpression(config)) return config;
  }
  return undefined;
};

/** The class inputs of a part: member name to the attribute its consumer writes. */
function classInputs(node: ts.ClassDeclaration): Map<string, string> {
  const found = new Map<string, string>();
  for (const member of node.members) {
    if (!ts.isPropertyDeclaration(member) || !member.initializer || !ts.isCallExpression(member.initializer)) continue;
    if (!['input', 'input.required', 'model', 'model.required'].includes(member.initializer.expression.getText())) continue;
    let attribute = member.name.getText();
    for (const argument of member.initializer.arguments) {
      if (!ts.isObjectLiteralExpression(argument)) continue;
      for (const option of argument.properties) {
        if (ts.isPropertyAssignment(option) && option.name.getText() === 'alias' && isString(option.initializer)) attribute = option.initializer.text;
      }
    }
    if (CLASS_ATTRIBUTE.test(attribute)) found.set(member.name.getText(), attribute);
  }
  return found;
}

/** A host directive that a part gives the consumer's class to. */
export interface Forward {
  /** The class name of the part that has the host directive. */
  readonly part: string;
  /** The `selector` of that part's decorator. */
  readonly selector: string;
  /** The class name of the host directive. */
  readonly to: string;
  /** The attribute the consumer writes, and the attribute of the host directive it sets. */
  readonly attribute: string;
  readonly as: string;
}

export interface Merges {
  readonly merges: readonly Merge[];
  readonly forwards: readonly Forward[];
  /** `Part.attribute` of each class input that no `cn()` call of the part takes as an argument. */
  readonly unmerged: readonly string[];
}

/**
 * Every call of a class function, by any name in `functions`, of every part of one `.ts` file
 * that takes the class its consumer passes: `this.userClass()`, or any other input whose
 * attribute ends in `class`.
 */
export function extractMerges(path: string, read: Read, functions: ReadonlySet<string> = CLASS_FUNCTIONS): Merges {
  const text = read(path);
  if (text === undefined) throw new Error(`${path} does not exist.`);
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const merges: Merge[] = [];
  const forwards: Forward[] = [];
  const unmerged: string[] = [];
  const property = (object: ts.ObjectLiteralExpression, name: string) => {
    const found = object.properties.find((member) => ts.isPropertyAssignment(member) && member.name.getText() === name);
    return found && ts.isPropertyAssignment(found) ? found.initializer : undefined;
  };
  for (const statement of source.statements) {
    if (!ts.isClassDeclaration(statement) || !statement.name) continue;
    const config = decoratorConfig(statement);
    if (!config) continue;
    const selectorNode = property(config, 'selector');
    const selector = selectorNode && isString(selectorNode) ? selectorNode.text : '';
    const hosts = property(config, 'hostDirectives');
    for (const host of hosts && ts.isArrayLiteralExpression(hosts) ? hosts.elements : []) {
      if (!ts.isObjectLiteralExpression(host)) continue;
      const [directive, given] = [property(host, 'directive'), property(host, 'inputs')];
      if (!directive || !given || !ts.isArrayLiteralExpression(given)) continue;
      for (const entry of given.elements) {
        if (!isString(entry)) continue;
        const [as, attribute = as] = entry.text.split(':').map((name) => name.trim()) as [string, string?];
        if (CLASS_ATTRIBUTE.test(attribute)) forwards.push({ part: statement.name.text, selector, to: directive.getText(), attribute, as });
      }
    }
    const inputs = classInputs(statement);
    const merged = new Set<string>();
    const consumer = (node: ts.Expression) =>
      ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.expression.kind === ts.SyntaxKind.ThisKeyword ? inputs.get(node.expression.name.text) : undefined;
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && functions.has(node.expression.getText())) {
        const attribute = node.arguments.map(consumer).find((name) => name !== undefined);
        if (attribute !== undefined) {
          const run = new Run(read, { cvaWhole: true });
          const reader = run.reader(path, source)!;
          for (const argument of node.arguments) if (consumer(argument) === undefined) reader.collect(argument);
          merges.push({ part: statement.name!.text, file: path, line: lineIn(text, node.getStart()), selector, attribute, callee: node.expression.getText(), tokens: run.tokens });
          merged.add(attribute);
        }
      }
      node.forEachChild(visit);
    };
    statement.forEachChild(visit);
    for (const attribute of inputs.values()) if (!merged.has(attribute)) unmerged.push(`${statement.name.text}.${attribute}`);
  }
  return { merges, forwards, unmerged };
}
