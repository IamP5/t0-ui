// Every component has a page in projects/registry/src/agent/components, and a page names only
// parts and bindings that exist. guideExtras reads a page only if it is there, so a missing page
// leaves the component's section of the guide without its notes and no other test sees it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { LIB_DIR, UI_DIR } from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES_DIR = 'projects/registry/src/agent/components';

const components = readdirSync(join(ROOT, UI_DIR), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const pages = readdirSync(join(ROOT, PAGES_DIR))
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -'.md'.length))
  .sort();

const sources = [
  ...components.map((name) => `${UI_DIR}/${name}/${name}.ts`),
  ...readdirSync(join(ROOT, LIB_DIR))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .map((file) => `${LIB_DIR}/${file}`),
]
  .filter((file) => existsSync(join(ROOT, file)))
  .map((file) => readFileSync(join(ROOT, file), 'utf8'));

/** The t0 attributes every `selector` in the components and helpers matches. */
const attributes = new Set(
  sources.flatMap((source) =>
    [...source.matchAll(/selector:\s*(['"`])([^'"`]+)\1/g)].flatMap(([, , selector]) => selector.match(/t0[A-Z]\w*/g) ?? []),
  ),
);

/** Every input and output a part declares or forwards from a host directive, by its public name. */
const bindings = new Set([
  ...sources.flatMap((source) => [
    ...[...source.matchAll(/(?:inputs|outputs):\s*\[([^\]]*)\]/g)].flatMap(([, list]) =>
      [...list.matchAll(/'([^']+)'/g)].map(([, name]) => name.split(':').pop()!.trim()),
    ),
    ...[...source.matchAll(/readonly (\w+) = (?:input|output|model)\b/g)].map(([, name]) => name),
    ...[...source.matchAll(/alias: '(\w+)'/g)].map(([, name]) => name),
  ]),
  // Angular's own form directives, which pages name to say what a control supports.
  'formField',
  'formControl',
  'ngModel',
]);

const text = (name: string) => readFileSync(join(ROOT, PAGES_DIR, `${name}.md`), 'utf8');

describe('agent guide pages', () => {
  it('has a page for every component, and a component for every page', () => {
    expect(pages).toEqual(components);
  });

  it.for(pages.filter((name) => components.includes(name)))('%s names only t0 attributes that a selector matches', (name) => {
    // "there is no `t0CarouselContent`" names a part to say it does not exist.
    const named = [...text(name).matchAll(/(?<!\bno `)(?<![@\w/])t0[A-Z]\w*/g)].map(([attribute]) => attribute);
    expect([...new Set(named)].filter((attribute) => !attributes.has(attribute))).toEqual([]);
  });

  it.for(pages.filter((name) => components.includes(name)))('%s binds only inputs and outputs that a part has', (name) => {
    const bound = [...text(name).matchAll(/`[[(](\w+)[\])]/g)].map(([, binding]) => binding).filter((binding) => !binding.startsWith('t0'));
    expect([...new Set(bound)].filter((binding) => !bindings.has(binding))).toEqual([]);
  });
});
