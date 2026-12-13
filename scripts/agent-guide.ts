// Renders the guide that agents read: served as /llms.txt and installed as a skill by `@t0/skill`.
// The prose is projects/registry/src/agent/guide.md. The component tables, the examples, the item
// list, the Popups and Forms name lists and the shadcn name table come from the source tree, so
// they cannot drift from the code. What is true of one component only is written in
// projects/registry/src/agent/components/<name>.md and lands in that component's section.
import { UI_DIR } from '../verification/ui-dir';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { componentTraits } from './conventions';


const PROSE_DIR = 'projects/registry/src/agent/components';

export interface ComponentPart {
  readonly selector: string;
  readonly className: string;
}

export interface GuideComponent {
  readonly name: string;
  readonly description: string;
  readonly parts: readonly ComponentPart[];
  /** The template of the component's demo in the docs app. The docs build compiles the same text. */
  readonly example: string;
}

export interface GuideItem {
  readonly name: string;
  readonly type: string;
  readonly description: string;
}

/** One row of the "Names that differ from shadcn/ui" table, from `shadcnNames` in a meta.json. */
export interface ShadcnName {
  readonly shadcn: string;
  readonly t0: string;
}

/** What the guide says about single components, read from files named after each component. */
export interface GuideExtras {
  /** Components whose content provides POPUP_CONTENT, so `*t0PopupLazy` works inside it. */
  readonly popups: readonly string[];
  /** Components that compose FormTouch, so `[formField]` binds them. */
  readonly forms: readonly string[];
  readonly shadcnNames: readonly ShadcnName[];
  /** The text of `agent/components/<name>.md`, by component name. */
  readonly prose: Readonly<Record<string, string>>;
}

export interface GuideInput {
  readonly template: string;
  readonly url: string;
  readonly shadcnVersion: string;
  /** The styles the registry serves, and the one an app gets from the plain init. Left out, the guide has no style to name. */
  readonly styles?: readonly string[];
  readonly defaultStyle?: string;
  /** The first half of a style's name in components.json, such as `ui-sdk` in `ui-sdk-rhea`. */
  readonly base?: string;
  readonly components: readonly GuideComponent[];
  readonly items: readonly GuideItem[];
  /** Left out, it is read from the repo this script is in. */
  readonly extras?: GuideExtras;
}

export function guideExtras(root: string): GuideExtras {
  const popups: string[] = [];
  const forms: string[] = [];
  const shadcnNames: ShadcnName[] = [];
  const prose: Record<string, string> = {};
  const names = readdirSync(join(root, UI_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const name of names) {
    const path = `${UI_DIR}/${name}/${name}.ts`;
    if (existsSync(join(root, path))) {
      const traits = componentTraits({ path, text: readFileSync(join(root, path), 'utf8') });
      if (traits.popup) popups.push(name);
      if (traits.form) forms.push(name);
    }
    const meta = join(root, UI_DIR, name, `${name}.meta.json`);
    if (existsSync(meta)) {
      const rows = (JSON.parse(readFileSync(meta, 'utf8')) as { shadcnNames?: ShadcnName[] }).shadcnNames ?? [];
      for (const row of rows) {
        if (typeof row.shadcn !== 'string' || typeof row.t0 !== 'string') {
          throw new Error(`${UI_DIR}/${name}/${name}.meta.json: each shadcnNames entry needs a string "shadcn" and a string "t0".`);
        }
        shadcnNames.push(row);
      }
    }
    const text = join(root, PROSE_DIR, `${name}.md`);
    if (existsSync(text)) prose[name] = readFileSync(text, 'utf8').trim();
  }
  return { popups, forms, shadcnNames, prose };
}

/** "Dialog, menu, and popover", to start a sentence. */
function nameList(names: readonly string[]): string {
  const words = names.map((name) => name.replace(/-/g, ' '));
  const list =
    words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')}, and ${words[words.length - 1]}`;
  return list.charAt(0).toUpperCase() + list.slice(1);
}

const PART = /selector:\s*(['"`])([^'"`]+)\1[\s\S]*?^[ \t]*(export\s+)?(?:abstract\s+)?class\s+(\w+)/gm;

/** Every `selector` of a class a component file exports, paired with the class its decorator sits on. */
export function componentParts(source: string): ComponentPart[] {
  return [...source.matchAll(PART)]
    .filter(([, , , exported]) => exported)
    .map(([, , selector, , className]) => ({ selector: selector.replace(/\s+/g, ' ').trim(), className }));
}

/** The inline template of the one component a demo file declares, with its indentation removed. */
export function demoTemplate(source: string, file: string): string {
  const templates: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'template') {
      if (!ts.isNoSubstitutionTemplateLiteral(node.initializer) && !ts.isStringLiteral(node.initializer)) {
        throw new Error(`${file}: the template must be one string with no \${} substitutions.`);
      }
      templates.push(node.initializer.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true));
  if (templates.length !== 1) {
    throw new Error(`${file}: expected one inline template, found ${templates.length}.`);
  }
  return dedent(templates[0]);
}

function dedent(text: string): string {
  const lines = text.replace(/^\s*\n/, '').trimEnd().split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length));
  return lines.map((l) => l.slice(indent)).join('\n');
}

function componentSection({ name, description, parts, example }: GuideComponent, prose: string | undefined): string {
  return [
    `### ${name}`,
    '',
    `${description} Add it with \`@t0/${name}\`.`,
    '',
    '| Selector | Class |',
    '| --- | --- |',
    ...parts.map((p) => `| \`${p.selector}\` | \`${p.className}\` |`),
    '',
    '```html',
    example,
    '```',
    ...(prose ? ['', prose] : []),
  ].join('\n');
}

const GROUPS: readonly (readonly [type: string, heading: string])[] = [
  ['registry:ui', 'Components'],
  ['registry:lib', 'Helpers'],
  ['registry:hook', 'Hooks'],
  ['registry:component', 'Example frame'],
  ['registry:example', 'Examples'],
  ['registry:block', 'Blocks'],
  ['registry:item', 'Setup and stylesheets'],
  ['registry:style', 'Style'],
  ['registry:theme', 'Themes'],
  ['registry:font', 'Fonts'],
];

function itemList(items: readonly GuideItem[]): string {
  const unknown = items.find((i) => !GROUPS.some(([type]) => type === i.type));
  if (unknown) throw new Error(`The agent guide has no group for item type "${unknown.type}".`);
  return GROUPS.map(([type, heading]) =>
    [
      `### ${heading}`,
      '',
      ...items.filter((i) => i.type === type).map((i) => `- \`${i.name}\`: ${i.description}`),
    ].join('\n'),
  ).join('\n\n');
}

export function renderAgentGuide(input: GuideInput): string {
  for (const component of input.components) {
    if (component.parts.length === 0) {
      throw new Error(`The agent guide found no selector in the ${component.name} component.`);
    }
  }
  const extras = input.extras ?? guideExtras(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
  const values: Readonly<Record<string, string>> = {
    url: input.url,
    shadcn: input.shadcnVersion,
    styles: (input.styles ?? []).map((style) => `\`${style}\``).join(', '),
    style: input.defaultStyle ?? '',
    base: input.base ?? '',
    components: input.components.map((c) => componentSection(c, extras.prose[c.name])).join('\n\n'),
    items: itemList(input.items),
    popups: nameList(extras.popups),
    forms: nameList(extras.forms),
    names: extras.shadcnNames.map((row) => `| ${row.shadcn} | ${row.t0} |`).join('\n'),
  };
  const guide = input.template.replace(/\{\{(\w+)\}\}/g, (placeholder, key: string) => {
    if (!(key in values)) throw new Error(`The agent guide template uses unknown placeholder ${placeholder}.`);
    return values[key];
  });
  return guide.endsWith('\n') ? guide : `${guide}\n`;
}

/** The guide with the front matter a skill file needs. */
export function renderSkill(guide: string): string {
  return [
    '---',
    'name: t0-ui',
    'description: Builds Angular interfaces with t0-ui components, themes, typesets and motion. Use when the app has a components.json with the @t0 registry, or the user mentions t0-ui.',
    '---',
    '',
    guide,
  ].join('\n');
}
