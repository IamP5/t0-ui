import { docsTree } from '../../docs/content';
import { siteConfig } from '../config';
import { mobileNavGroups } from './groups';

describe('the mobile nav groups', () => {
  const groups = mobileNavGroups(docsTree, siteConfig.navItems);

  it('lists the header links under Menu', () => {
    expect(groups.menu.links.map((link) => [link.title, link.url])).toEqual(siteConfig.navItems.map((item) => [item.label, item.href]));
  });

  it("lists upstream's mobile sections that meta.json plans, in upstream's order", () => {
    expect(groups.sections.links.map((link) => [link.title, link.url])).toEqual([
      ['Introduction', '/docs'],
      ['Components', '/docs/components'],
      ['AI Elements', '/docs/ai-elements'],
      ['Installation', '/docs/installation'],
      ['Theming', '/docs/theming'],
      ['CLI', '/docs/cli'],
      ['RTL', '/docs/rtl'],
      ['Skills', '/docs/skills'],
      ['Registry', '/docs/registry'],
      ['Forms', '/docs/forms'],
      ['Changelog', '/docs/changelog'],
    ]);
  });

  it('gives every section of the tree a group, so every planned page but the components index has a link', () => {
    expect(groups.tree.map((group) => group.title)).toEqual(docsTree.map((section) => section.title));
    const urls = new Set(groups.tree.flatMap((group) => group.links.map((link) => link.url)));
    const pages = docsTree.flatMap((section) => section.pages).filter((page) => page.slug !== 'components');
    expect(pages.filter((page) => !urls.has(page.url))).toEqual([]);
    expect(urls.has('/docs/components')).toBe(false);
    expect(groups.tree[0].links[0].title).toBe('Accordion');
  });

  it('marks the pages upstream marks new', () => {
    const marked = groups.tree.flatMap((group) => group.links.filter((link) => link.isNew).map((link) => link.url));
    expect(marked).toEqual(['/docs/components/code-block', '/docs/components/trace']);
  });
});
