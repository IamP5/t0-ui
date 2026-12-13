// Writes a file of the registry, which draws Lucide, for another of shadcn's icon libraries. It is
// the Angular twin of `transformIcons` of @shadcn/registry, which the shadcn CLI runs on a React
// file when it installs it: that one finds each `<IconPlaceholder lucide="…" tabler="…" … />` and
// writes the icon of the library components.json names. The CLI parses JSX, so it leaves an
// Angular template as it is, and the names are not in t0's source: projects/registry/icon-map.json
// holds them, for each file and lucide class (scripts/gen-icon-map.ts). So the registry build runs
// this, once per library, and so does the copy the create page previews.
//
// What it reads in a file that imports @lucide/angular:
//   <svg lucideChevronDown … />     an icon of a template
//   <svg [lucideIcon]="item.icon" … />   an icon that is data
//   icon: LucideCopy                a lucide class as a value, which is such data
//   typeof LucideCopy, LucideIcon, LucideIconInput, LucideIconData   the type of such data
//   imports: [LucideChevronDown, LucideDynamicIcon]
//   class Spinner extends LucideLoaderCircle, with `template: lucideIconTemplate`
// Anything else it finds of @lucide/angular stops it, so no use is left half written.
//
// For a library, `library(…)`: each icon is an import of the library's package and
// `<svg [t0Icon]="IconSelector" … />`, drawn by lib/icon.ts. A template reads the import through a
// member of its class, which this adds.
// For the preview, `preview(…)`: each icon is a pair, lucide's own and `[t0Icon]`, and
// create/preview-icons.ts draws the one of the chosen library.
import ts from 'typescript';

import { DATA_LIBRARIES, iconSource, type DataLibrary, type IconNames } from './icon-libraries';

/** One file's entry of `uses` in icon-map.json. */
export interface IconUse {
  readonly from: string;
  readonly icons: Readonly<Record<string, IconNames>>;
}

export interface IconMap {
  readonly uses: Readonly<Record<string, IconUse>>;
  readonly lucideOnly: Readonly<Record<string, string>>;
}

const LUCIDE = '@lucide/angular';
/** The types of @lucide/angular a file gives an icon that is data. */
const TYPES = new Set(['LucideIcon', 'LucideIconInput', 'LucideIconData']);
const DYNAMIC = 'LucideDynamicIcon';
const TEMPLATE = 'lucideIconTemplate';
/** Where a file of the registry imports the renderer from. */
const ICON_MODULE = '@/lib/icon';

export type IconTarget =
  /** `root` is the repo, where the packages are. */
  | { readonly kind: 'library'; readonly library: DataLibrary; readonly root: string }
  /** `helpers` is what the file imports create/preview-icons.ts by. */
  | { readonly kind: 'preview'; readonly helpers: string };

interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

interface Tag {
  readonly start: number;
  readonly end: number;
  /** Each attribute as it is written, in order. */
  readonly attributes: readonly string[];
}

/** Every `<svg … />` of a template that draws a lucide icon. A `>` inside an attribute's quotes does not end the tag. */
function iconTags(text: string, offset: number, path: string): Tag[] {
  const tags: Tag[] = [];
  for (const open of text.matchAll(/<svg(?=[\s/>])/g)) {
    const attributes: string[] = [];
    let at = open.index + 4;
    let end = -1;
    while (at < text.length) {
      if (/\s/.test(text[at]!)) at++;
      else if (text.startsWith('/>', at)) {
        end = at + 2;
        break;
      } else if (text[at] === '>') break;
      else {
        const attribute = /^[^\s=>]+(?:=(?:"[^"]*"|'[^']*'))?/.exec(text.slice(at));
        if (!attribute) break;
        attributes.push(attribute[0]);
        at += attribute[0].length;
      }
    }
    if (!attributes.some((attribute) => /^(lucide[A-Z]\w*|\[lucideIcon\]=)/.test(attribute))) continue;
    if (end === -1) throw new Error(`${path}: a lucide icon is written as <svg …>…</svg>. Write it self-closed, <svg … />, so its library can be changed.`);
    tags.push({ start: offset + open.index, end: offset + end, attributes });
  }
  return tags;
}

const valueOf = (attribute: string) => attribute.slice(attribute.indexOf('=') + 2, -1);

/**
 * `text`, the source of the file at `path` under projects/registry/src, for `target`. A file that
 * draws no lucide icon, and a file of `lucideOnly`, is returned as it is.
 */
export function transformIcons(text: string, path: string, map: IconMap, target: IconTarget): string {
  if (!text.includes(LUCIDE) || path in map.lucideOnly) return text;
  const use = map.uses[path];
  if (!use) throw new Error(`${path} imports ${LUCIDE} and projects/registry/icon-map.json has no names for it. Run scripts/gen-icon-map.ts, or name the icons of a file shadcn does not have in projects/registry/icon-additions.`);
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const fail = (node: ts.Node, message: string): never => {
    throw new Error(`${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${message}`);
  };

  const declaration = source.statements.find((statement): statement is ts.ImportDeclaration => ts.isImportDeclaration(statement) && (statement.moduleSpecifier as ts.StringLiteral).text === LUCIDE);
  if (!declaration) return text;
  const bindings = declaration.importClause?.namedBindings;
  if (!bindings || !ts.isNamedImports(bindings)) return fail(declaration, `import ${LUCIDE} by name.`);
  const imported = new Set<string>();
  for (const element of bindings.elements) {
    if (element.propertyName) fail(element, `import ${element.propertyName.text} under its own name.`);
    imported.add(element.name.text);
  }
  const isIcon = (name: string) => name in use.icons;
  for (const name of imported) if (!isIcon(name) && !TYPES.has(name) && name !== DYNAMIC && name !== TEMPLATE) fail(declaration, `${name} has no names in icon-map.json. Run scripts/gen-icon-map.ts, or name the icons of a file shadcn does not have in projects/registry/icon-additions.`);

  // What an icon is called in the output: the names of the pair, or the import of the library's icon.
  const preview = target.kind === 'preview';
  const names = (cls: string) => DATA_LIBRARIES.map((library) => use.icons[cls]![library]).join(' ');
  const data = new Map<string, string>();
  const local = (cls: string): string => {
    if (target.kind !== 'library') throw new Error('The preview imports no icon data.');
    const name = use.icons[cls]![target.library];
    // A name the file already uses for something else is imported under another.
    const free = identifiers.has(name) ? `${name}Data` : name;
    data.set(name, free);
    return free;
  };

  const identifiers = new Set<string>();
  const collect = (node: ts.Node): void => {
    if (ts.isIdentifier(node)) identifiers.add(node.text);
    node.forEachChild(collect);
  };
  collect(source);

  const edits: Edit[] = [];
  const members = new Map<ts.ClassDeclaration, Set<string>>();
  const helpers = new Set<string>();
  let draws = false;

  const classOf = (node: ts.Node): ts.ClassDeclaration | undefined => {
    for (let at: ts.Node | undefined = node; at; at = at.parent) if (ts.isClassDeclaration(at)) return at;
    return undefined;
  };
  const decoratorProperty = (node: ts.Node, name: string): ts.PropertyAssignment | undefined => {
    const property = node.parent;
    if (!property || !ts.isPropertyAssignment(property) || property.initializer !== node || property.name.getText() !== name) return undefined;
    for (let at: ts.Node | undefined = property; at; at = at.parent) if (ts.isDecorator(at)) return property;
    return undefined;
  };
  /** The classes whose template the string is: its own, or each that names the const it is the value of. */
  const owners = (literal: ts.Node): ts.ClassDeclaration[] => {
    const own = classOf(literal);
    if (own) return [own];
    const variable = literal.parent;
    if (!ts.isVariableDeclaration(variable) || !ts.isIdentifier(variable.name)) return [];
    const name = variable.name.text;
    const found: ts.ClassDeclaration[] = [];
    const visit = (node: ts.Node): void => {
      if (ts.isIdentifier(node) && node.text === name && decoratorProperty(node, 'template')) found.push(classOf(node)!);
      node.forEachChild(visit);
    };
    visit(source);
    return found;
  };

  const template = (literal: ts.StringLiteralLike): void => {
    const body = literal.getStart() + 1;
    for (const tag of iconTags(literal.text === text.slice(body, literal.end - 1) ? literal.text : text.slice(body, literal.end - 1), body, path)) {
      draws = true;
      const lucide = tag.attributes.find((attribute) => /^lucide[A-Z]/.test(attribute));
      const bound = tag.attributes.find((attribute) => attribute.startsWith('[lucideIcon]='));
      const structural = tag.attributes.find((attribute) => attribute.startsWith('*'));
      const rest = tag.attributes.filter((attribute) => attribute !== lucide && attribute !== bound && attribute !== structural);
      const reference = rest.find((attribute) => attribute.startsWith('#'));
      if (reference) throw new Error(`${path}: an icon has the template reference ${reference}, which the two icons of a pair cannot both have.`);
      const tail = rest.length ? ` ${rest.join(' ')}` : '';
      let cls: string | undefined;
      if (lucide) {
        cls = [...Object.keys(use.icons)].find((name) => name.slice('Lucide'.length).toLowerCase() === lucide.slice('lucide'.length).toLowerCase() && imported.has(name));
        if (!cls) throw new Error(`${path}: <svg ${lucide}> draws an icon the file does not import, or one icon-map.json has no names for.`);
      }
      let written: string;
      if (preview) {
        helpers.add('PreviewLucide').add('PreviewIcon');
        const pair = cls
          ? `<svg *previewLucide ${lucide}${tail} /><svg *previewIcon="'${names(cls)}'; let icon" [t0Icon]="icon"${tail} />`
          : `<svg *previewLucide="${valueOf(bound!)}; let lucide" [lucideIcon]="lucide"${tail} /><svg *previewIcon="let icon of ${valueOf(bound!)}" [t0Icon]="icon"${tail} />`;
        written = structural ? `<ng-container ${structural}>${pair}</ng-container>` : pair;
      } else {
        const head = structural ? ` ${structural}` : '';
        if (cls) {
          const name = local(cls);
          const classes = owners(literal);
          if (classes.length === 0) throw new Error(`${path}: <svg ${lucide}> is in a string that is no component's template, so no class can hold its icon.`);
          for (const owner of classes) members.set(owner, (members.get(owner) ?? new Set()).add(name));
          written = `<svg${head} [t0Icon]="${name}"${tail} />`;
        } else written = `<svg${head} [t0Icon]="${valueOf(bound!)}"${tail} />`;
      }
      edits.push({ start: tag.start, end: tag.end, text: written });
    }
  };

  const visit = (node: ts.Node): void => {
    if (node === declaration) return;
    if (ts.isStringLiteralLike(node) && node.text.includes('<svg')) template(node);
    else if (ts.isTemplateExpression(node) && /<svg[^`]*\slucide[A-Z]|\[lucideIcon\]/.test(node.getText())) fail(node, 'a template with ${…} draws a lucide icon. Write the template as a plain string.');
    if (ts.isIdentifier(node) && imported.has(node.text)) reference(node);
    node.forEachChild(visit);
  };

  const reference = (node: ts.Identifier): void => {
    const name = node.text;
    const parent = node.parent;
    // `imports: [LucideCheck, LucideDynamicIcon]` of a decorator: rewritten as one list, below.
    if (ts.isArrayLiteralExpression(parent) && decoratorProperty(parent, 'imports')) return;
    if (name === TEMPLATE) {
      if (!decoratorProperty(node, 'template')) fail(node, `${TEMPLATE} is read outside a component's template.`);
      edits.push({ start: node.getStart(), end: node.end, text: "''" });
      return;
    }
    if (ts.isTypeReferenceNode(parent) && TYPES.has(name)) {
      if (preview) helpers.add('type PreviewIconInput');
      edits.push({ start: parent.getStart(), end: parent.end, text: preview ? 'PreviewIconInput' : 'IconData' });
      return;
    }
    if (ts.isTypeQueryNode(parent) && isIcon(name)) {
      if (preview) helpers.add('type PreviewIconInput');
      edits.push({ start: parent.getStart(), end: parent.end, text: preview ? 'PreviewIconInput' : 'IconData' });
      return;
    }
    if (!isIcon(name)) return fail(node, `${name} is used where no icon can be written for another library.`);
    // `class Spinner extends LucideLoaderCircle`: the component is the <svg> of the icon.
    if (ts.isExpressionWithTypeArguments(parent) && ts.isHeritageClause(parent.parent) && parent.parent.token === ts.SyntaxKind.ExtendsKeyword) {
      const owner = classOf(node)!;
      if (preview) {
        helpers.add('PreviewIconHost').add('named');
        edits.push({ start: node.getStart(), end: node.end, text: 'PreviewIconHost' });
        edits.push({ start: owner.members.pos, end: owner.members.pos, text: `\n  protected readonly ref = named(${name}, '${names(name)}');` });
      } else {
        draws = true;
        edits.push({ start: node.getStart(), end: node.end, text: 'IconDrawing' });
        edits.push({ start: owner.members.pos, end: owner.members.pos, text: `\n  protected readonly icon = () => ${local(name)};` });
      }
      return;
    }
    // A value: the icon as data.
    if (preview) helpers.add('named');
    edits.push({ start: node.getStart(), end: node.end, text: preview ? `named(${name}, '${names(name)}')` : local(name) });
  };
  visit(source);

  // The `imports` of each component that drew a lucide icon.
  const lists: ts.ArrayLiteralExpression[] = [];
  const findLists = (node: ts.Node): void => {
    if (ts.isArrayLiteralExpression(node) && decoratorProperty(node, 'imports') && node.elements.some((element) => ts.isIdentifier(element) && imported.has(element.text))) lists.push(node);
    node.forEachChild(findLists);
  };
  findLists(source);
  for (const list of lists) {
    const kept = list.elements.map((element) => element.getText()).filter((name) => preview || !imported.has(name));
    edits.push({ start: list.getStart(), end: list.end, text: `[${[...kept, ...(preview ? ['PreviewLucide', 'PreviewIcon', 'Icon'] : ['Icon'])].join(', ')}]` });
  }

  // A member for each icon a template of the class reads.
  for (const [owner, wanted] of members) {
    const has = new Set(owner.members.map((member) => member.name?.getText()));
    for (const name of [...wanted].sort().reverse()) {
      if (has.has(name)) throw new Error(`${path}: ${owner.name?.text} has a member ${name}, the name of the icon its template draws.`);
      edits.push({ start: owner.members.pos, end: owner.members.pos, text: `\n  protected readonly ${name} = ${name};` });
    }
  }

  // The imports.
  const lines: string[] = [];
  const extended = edits.some((edit) => edit.text === 'IconDrawing' || edit.text === 'PreviewIconHost');
  if (preview) {
    const kept = [...imported].filter((name) => name !== TEMPLATE);
    lines.push(`import { ${kept.map((name) => (TYPES.has(name) ? `type ${name}` : name)).join(', ')} } from '${LUCIDE}';`);
    if (lists.length) lines.push(`import { Icon } from '${ICON_MODULE}';`);
    if (helpers.size) lines.push(`import { ${[...helpers].sort((a, b) => a.replace('type ', '').localeCompare(b.replace('type ', ''))).join(', ')} } from '${target.helpers}';`);
  } else {
    const typed = edits.some((edit) => edit.text === 'IconData');
    const wanted = [...(lists.length ? ['Icon'] : []), ...(extended ? ['IconDrawing'] : []), ...(typed ? ['type IconData'] : [])];
    if (wanted.length) lines.push(`import { ${wanted.join(', ')} } from '${ICON_MODULE}';`);
    const byName = [...data].sort(([a], [b]) => a.localeCompare(b));
    const sources = byName.map(([name, free]) => {
      const found = iconSource(target.root, target.library, name);
      if (!found) throw new Error(`${path}: the installed package of ${target.library} has no ${name}. Run scripts/gen-icon-map.ts.`);
      return { name, free, found };
    });
    const namedImports = sources.filter(({ found }) => found.kind === 'named');
    if (namedImports.length) lines.push(`import { ${namedImports.map(({ name, free }) => (name === free ? name : `${name} as ${free}`)).join(', ')} } from '${namedImports[0]!.found.specifier}';`);
    for (const { free, found } of sources) if (found.kind === 'text') lines.push(`import ${free} from '${found.specifier}' with { loader: 'text' };`);
  }
  if (!draws && !preview && lines.length === 0 && edits.length === 0) return text;
  edits.push({ start: declaration.getStart(), end: declaration.end, text: lines.join('\n') });

  // Two insertions at one place keep the order they were made in.
  let result = text;
  for (const edit of edits.map((edit, index) => ({ ...edit, index })).sort((a, b) => b.start - a.start || b.index - a.index)) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return result;
}
