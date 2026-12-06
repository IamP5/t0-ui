// Renders the guide that agents read: served as /llms.txt and installed as a skill by `@t0/skill`.
// The prose is projects/registry/src/agent/guide.md. The component tables, the examples and the
// item list come from the source tree, so they cannot drift from the code.
import ts from 'typescript';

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

export interface GuideInput {
  readonly template: string;
  readonly url: string;
  readonly shadcnVersion: string;
  readonly components: readonly GuideComponent[];
  readonly items: readonly GuideItem[];
}

const PART = /selector:\s*(['"`])([^'"`]+)\1[\s\S]*?export class (\w+)/g;

/** Every `selector` in a component file, paired with the class the decorator sits on. */
export function componentParts(source: string): ComponentPart[] {
  return [...source.matchAll(PART)].map(([, , selector, className]) => ({
    selector: selector.replace(/\s+/g, ' ').trim(),
    className,
  }));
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

function componentSection({ name, description, parts, example }: GuideComponent): string {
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
  ].join('\n');
}

const GROUPS: readonly (readonly [type: string, heading: string])[] = [
  ['registry:ui', 'Components'],
  ['registry:lib', 'Helpers'],
  ['registry:item', 'Setup and stylesheets'],
  ['registry:theme', 'Themes'],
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
  const values: Readonly<Record<string, string>> = {
    url: input.url,
    shadcn: input.shadcnVersion,
    components: input.components.map(componentSection).join('\n\n'),
    items: itemList(input.items),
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
