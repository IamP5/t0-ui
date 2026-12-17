import { componentNames } from '../../examples';
import { docsTree } from '../content';
import type { DocSection } from '../content/types';
import { isActiveItem, sidebarGroups } from './sidebar-nav';

const link = (slug: string, title: string) => ({ slug, url: slug === 'index' ? '/docs' : `/docs/${slug}`, title });
const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim()} `;

describe('the docs sidebar groups', () => {
  const groups = sidebarGroups(docsTree);
  const items = groups.flatMap((group) => group.items);

  it('lists the Sections group first, then upstream groups in the order of meta.json', () => {
    expect(groups.map((group) => group.title)).toEqual(['Sections', 'Components', 'AI Elements', 'Get Started', 'Forms', 'Utilities', 'Registry']);
    expect(groups[0].items.map((item) => [item.title, item.url])).toEqual([
      ['Introduction', '/docs'],
      ['Components', '/docs/components'],
      ['AI Elements', '/docs/ai-elements'],
      ['Installation', '/docs/installation'],
      ['Theming', '/docs/theming'],
      ['CLI', '/docs/cli'],
      ['Typeset', '/docs/typeset'],
      ['Skills', '/docs/skills'],
      ['Registry', '/docs/registry'],
      ['Changelog', '/docs/changelog'],
    ]);
  });

  it('lists every component that has a route, written or not', () => {
    const urls = new Set(groups[1].items.map((item) => item.url));
    expect(componentNames.filter((name) => !urls.has(`/docs/components/${name}`))).toEqual([]);
    expect(groups[1].items[0].title).toBe('Accordion');
  });

  it('leaves out what upstream leaves out of a group', () => {
    const urls = groups.slice(1).flatMap((group) => group.items.map((item) => item.url));
    for (const url of ['/docs', '/docs/components', '/docs/ai-elements', '/docs/changelog', '/docs/rtl', '/docs/installation/angular', '/docs/dark-mode/angular']) {
      expect(urls).not.toContain(url);
    }
    expect(urls).toContain('/docs/installation');
    expect(urls).toContain('/docs/dark-mode');
  });

  it('leaves a section link out when meta.json does not plan its page, and a group out when it is empty', () => {
    const tree: DocSection[] = [
      { id: 'get-started', title: 'Get Started', pages: [link('index', 'Introduction'), link('ai-elements', 'AI Elements'), link('theming', 'Theming')] },
      { id: 'rtl', title: 'RTL', pages: [link('rtl/angular', 'Angular')] },
      { id: 'empty', title: 'Empty', pages: [link('changelog', 'Changelog')] },
    ];
    expect(sidebarGroups(tree).map((group) => [group.title, group.items.map((item) => item.title)])).toEqual([
      ['Sections', ['Introduction', 'AI Elements', 'Theming', 'Changelog']],
      ['Get Started', ['Theming']],
    ]);
  });

  it('marks the pages upstream marks as new', () => {
    expect(items.filter((item) => item.isNew).map((item) => item.url)).toEqual(['/docs/components/code-block', '/docs/components/trace']);
  });

  it('names every link so that no name holds the words of another', () => {
    const labels = items.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);
    const held = labels.flatMap((label) => labels.filter((other) => other !== label && words(other).includes(words(label))).map((other) => `"${label}" is in "${other}"`));
    expect(held).toEqual([]);
    for (const item of items) expect(words(item.label)).toContain(words(item.title));
  });

  it('keeps a section link active on the pages under it, and a page link on its own page', () => {
    const [introduction, components] = groups[0].items;
    const button = groups[1].items.find((item) => item.url === '/docs/components/button')!;
    expect(isActiveItem(introduction, '/docs')).toBe(true);
    expect(isActiveItem(introduction, '/docs/installation')).toBe(false);
    expect(isActiveItem(components, '/docs/components')).toBe(true);
    expect(isActiveItem(components, '/docs/components/button')).toBe(true);
    expect(isActiveItem(components, '/docs/components-json')).toBe(false);
    expect(isActiveItem(button, '/docs/components/button')).toBe(true);
    expect(isActiveItem(button, '/docs/components/button-group')).toBe(false);
  });
});
