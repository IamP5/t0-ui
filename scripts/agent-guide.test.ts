import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { componentParts, demoTemplate, guideExtras, renderAgentGuide, renderSkill } from './agent-guide';
import { DATA_LIBRARIES } from './icon-libraries';
import { DEFAULT_STYLE, DEMOS_DIR, STYLES, UI_DIR, agentGuide, buildRegistry, generatedFiles, styleId, type SourceTree } from './registry-manifest';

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

  it('leaves out a class the file does not export, and keeps the selector of the exported class after it', () => {
    const source = `
      @Directive({ selector: '[t0MenuScope]' })
      class MenuScope {}
      @Component({ selector: '[t0Menu]', host: { '[class]': 'classes()' }, template: '<ng-content />' })
      export class Menu {}
      @Directive({ selector: '[t0MenuItem]' })
      export abstract class MenuItem {}`;
    expect(componentParts(source)).toEqual([
      { selector: '[t0Menu]', className: 'Menu' },
      { selector: '[t0MenuItem]', className: 'MenuItem' },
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
  const extras = { popups: [], forms: [], shadcnNames: [], prose: {} };
  const input = { url: 'https://t0.example', shadcnVersion: '1.2.3', components: [], items: [], extras };

  it('writes the popup and form names as the start of a sentence', () => {
    const lists = { ...extras, popups: ['alert-dialog', 'menu', 'popover'], forms: ['input', 'switch'] };
    const guide = renderAgentGuide({ ...input, template: '{{popups}} content stays.\n{{forms}} work.', extras: lists });
    expect(guide).toBe('Alert dialog, menu, and popover content stays.\nInput and switch work.\n');
  });

  it('adds a row to the name table for each shadcnNames entry', () => {
    const shadcnNames = [{ shadcn: '`TabsTrigger`', t0: '`t0TabsTab`' }];
    const guide = renderAgentGuide({ ...input, template: '{{names}}', extras: { ...extras, shadcnNames } });
    expect(guide).toBe('| `TabsTrigger` | `t0TabsTab` |\n');
  });

  it('puts the prose of a component at the end of its section', () => {
    const components = [{ name: 'dialog', description: 'A dialog.', parts: [{ selector: '[t0Dialog]', className: 'Dialog' }], example: '<p></p>' }];
    const guide = renderAgentGuide({ ...input, template: '{{components}}', components, extras: { ...extras, prose: { dialog: 'Give it a title.' } } });
    expect(guide.endsWith('```html\n<p></p>\n```\n\nGive it a title.\n')).toBe(true);
  });

  it('names the styles, the default one and the base of their names', () => {
    const guide = renderAgentGuide({ ...input, template: '{{styles}}. Default {{style}}, as {{base}}-{{style}}.', styles: ['vega', 'nova'], defaultStyle: 'nova', base: 'ui-sdk' });
    expect(guide).toBe('`vega`, `nova`. Default nova, as ui-sdk-nova.\n');
  });

  it('fails on a placeholder it cannot fill', () => {
    expect(() => renderAgentGuide({ ...input, template: 'See {{nope}}.' })).toThrow(/unknown placeholder \{\{nope\}\}/);
  });

  it('fails when a component file shows no selector', () => {
    const components = [{ name: 'slider', description: 'A slider.', parts: [], example: '<div></div>' }];
    expect(() => renderAgentGuide({ ...input, template: '{{components}}', components })).toThrow(/no selector in the slider/);
  });

  it('fails on an item type it has no group for', () => {
    const items = [{ name: 'x', type: 'registry:page', description: 'A block.' }];
    expect(() => renderAgentGuide({ ...input, template: '{{items}}', items })).toThrow(/no group for item type "registry:page"/);
  });
});

describe('the guide for this repo', () => {
  const registry = buildRegistry(tree);
  const guide = agentGuide(registry, tree);

  it('fills every placeholder and pins the registry URL and CLI version', () => {
    // Demo templates hold Angular's own {{ }} bindings, so look for the prose placeholders by name.
    expect(guide).not.toMatch(/\{\{(url|shadcn|styles|style|base|components|items|popups|forms|names)\}\}/);
    expect(guide).toContain('https://t0.example/r/init.json');
    expect(guide).toMatch(/npx shadcn@\d+\.\d+\.\d+ add @t0\/<name>/);
  });

  it('says which styles there are, where each is served and how an app names its own', () => {
    const section = guide.split('## Styles\n\n')[1]!.split('\n## ')[0]!;
    for (const style of STYLES) expect(section).toContain(`\`${style}\``);
    expect(section).toContain(`The default is \`${DEFAULT_STYLE}\`.`);
    expect(section).toContain('`https://t0.example/r/styles/ui-sdk-<style>/`');
    expect(section).toContain(`\`https://t0.example/r/\` serves the \`${DEFAULT_STYLE}\` style`);
    expect(section).toContain(`such as \`${styleId(DEFAULT_STYLE)}\``);
    expect(section).toContain('`https://t0.example/r/styles/ui-sdk-<style>/init.json`');
    // The item list names the style item of the build.
    expect(guide).toContain('### Style\n\n- `index`: ');
  });

  it('says which icon libraries there are, where each is served and how an app names its own', () => {
    const section = guide.split('## Icons\n\n')[1]!.split('\n## ')[0]!;
    for (const library of DATA_LIBRARIES) expect(section).toContain(`\`${library}\``);
    expect(section).toContain('`https://t0.example/r/styles/ui-sdk-<style>/<library>/`');
    expect(section).toContain('`https://t0.example/r/styles/ui-sdk-<style>/<library>/init.json`');
    expect(section).toContain('`"iconLibrary": "<library>"`');
    expect(section).toContain('`<svg [t0Icon]="IconCheck" class="size-4" />`');
  });

  it('is the same guide in the folder of an icon library, so the skill does not depend on the library installed', () => {
    const phosphor: SourceTree = { ...tree, style: DEFAULT_STYLE, folder: 'style', iconLibrary: 'phosphor' };
    const lucide: SourceTree = { ...phosphor, iconLibrary: 'lucide' };
    expect(agentGuide(buildRegistry(phosphor), phosphor)).toBe(agentGuide(buildRegistry(lucide), lucide));
  });

  it('is the same guide in the folder of every style, so the skill does not depend on the style installed', () => {
    const nova: SourceTree = { ...tree, style: 'nova', folder: 'style' };
    const other = agentGuide(buildRegistry(nova), nova);
    expect(other.split('### Style\n')[0]).toBe(guide.split('### Style\n')[0]);
    expect(other).toContain('The Nova style of t0 on ui-sdk.');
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

  it('names the popup and form components that the code marks as such', () => {
    const { popups, forms, shadcnNames, prose } = guideExtras(ROOT);
    // No full list here: a new component must not have to edit this file.
    expect(popups).toContain('dialog');
    expect(forms).toContain('input');
    const sentence = (heading: string) => guide.split(`## ${heading}\n\n`)[1].split('. ')[0].toLowerCase();
    expect(sentence('Popups')).toMatch(/ content stays in the page/);
    for (const name of popups) expect(sentence('Popups')).toContain(name.replace(/-/g, ' '));
    expect(sentence('Forms')).toMatch(/ work with angular signal forms/);
    for (const name of forms) expect(sentence('Forms')).toContain(name.replace(/-/g, ' '));
    for (const row of shadcnNames) expect(guide).toContain(`| ${row.shadcn} | ${row.t0} |`);
    for (const text of Object.values(prose)) expect(guide).toContain(`\`\`\`\n\n${text}\n`);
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
