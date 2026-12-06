import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { componentParts, demoTemplate, renderAgentGuide, renderSkill } from './agent-guide';
import { DEMOS_DIR, UI_DIR, agentGuide, buildRegistry, generatedFiles, type SourceTree } from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const tree: SourceTree = { root: ROOT, url: 'https://t0.example', versions: pkg.dependencies };

describe('componentParts', () => {
  it('pairs each selector with the class its decorator sits on', () => {
    const source = `
      @Directive({ selector: '[t0Tabs]', hostDirectives: [TabsPrimitive] })
      export class Tabs {}
      @Component({
        selector: 'span[t0Badge],
          a[t0Badge]',
        template: '<ng-content />',
      })
      export class Badge {}`;
    expect(componentParts(source)).toEqual([
      { selector: '[t0Tabs]', className: 'Tabs' },
      { selector: 'span[t0Badge], a[t0Badge]', className: 'Badge' },
    ]);
  });
});

describe('demoTemplate', () => {
  const demo = (template: string) => `@Component({ selector: 'docs-x-demo', imports: [Button], template: ${template} })\nexport class XDemo {}`;

  it('returns the template without its indentation', () => {
    const source = demo('`\n    <div t0Card>\n      <p>Text</p>\n    </div>\n  `');
    expect(demoTemplate(source, 'x-demo.ts')).toBe('<div t0Card>\n  <p>Text</p>\n</div>');
  });

  it('fails on a template with a substitution, which the guide could not quote', () => {
    expect(() => demoTemplate(demo('`<p>${label}</p>`'), 'x-demo.ts')).toThrow(/x-demo\.ts: the template must be one string/);
  });

  it('fails on a file with no inline template', () => {
    expect(() => demoTemplate(`@Component({ templateUrl: './x.html' }) export class XDemo {}`, 'x-demo.ts')).toThrow(
      /expected one inline template, found 0/,
    );
  });
});

describe('renderAgentGuide', () => {
  const input = { url: 'https://t0.example', shadcnVersion: '1.2.3', components: [], items: [] };

  it('fails on a placeholder it cannot fill', () => {
    expect(() => renderAgentGuide({ ...input, template: 'See {{nope}}.' })).toThrow(/unknown placeholder \{\{nope\}\}/);
  });

  it('fails when a component file shows no selector', () => {
    const components = [{ name: 'slider', description: 'A slider.', parts: [], example: '<div></div>' }];
    expect(() => renderAgentGuide({ ...input, template: '{{components}}', components })).toThrow(/no selector in the slider/);
  });

  it('fails on an item type it has no group for', () => {
    const items = [{ name: 'x', type: 'registry:block', description: 'A block.' }];
    expect(() => renderAgentGuide({ ...input, template: '{{items}}', items })).toThrow(/no group for item type "registry:block"/);
  });
});

describe('the guide for this repo', () => {
  const registry = buildRegistry(tree);
  const guide = agentGuide(registry, tree);

  it('fills every placeholder and pins the registry URL and CLI version', () => {
    // Demo templates hold Angular's own {{ }} bindings, so look for the prose placeholders by name.
    expect(guide).not.toMatch(/\{\{(url|shadcn|components|items)\}\}/);
    expect(guide).toContain('https://t0.example/r/init.json');
    expect(guide).toMatch(/npx shadcn@\d+\.\d+\.\d+ add @t0\/<name>/);
  });

  it('lists every selector of every component', () => {
    for (const name of readdirSync(join(ROOT, UI_DIR))) {
      const source = readFileSync(join(ROOT, UI_DIR, name, `${name}.ts`), 'utf8');
      const selectors = componentParts(source).map((p) => p.selector);
      expect(selectors.length, name).toBe(source.match(/\bselector:/g)?.length);
      expect(guide).toContain(`### ${name}\n`);
      for (const selector of selectors) expect(guide).toContain(`| \`${selector}\` |`);
    }
  });

  it('quotes the demo the docs app compiles for every component', () => {
    for (const name of readdirSync(join(ROOT, UI_DIR))) {
      const file = `${DEMOS_DIR}/${name}-demo.ts`;
      const template = demoTemplate(readFileSync(join(ROOT, file), 'utf8'), file);
      expect(template.length, name).toBeGreaterThan(0);
      expect(guide).toContain(`\`\`\`html\n${template}\n\`\`\``);
    }
  });

  it('names every registry item', () => {
    for (const { name } of registry.items) expect(guide).toContain(`- \`${name}\`: `);
  });

  it('ships as a skill file with front matter', () => {
    const skill = generatedFiles(registry, tree).find((f) => f.path.endsWith('skill/SKILL.md'));
    expect(skill?.content).toBe(renderSkill(guide));
    expect(skill?.content.startsWith('---\nname: t0-ui\n')).toBe(true);
  });
});
