// The components index as a reader meets it: one link to each page of the Components section of the
// sidebar, in sidebar order, with the new ones marked. Harm when it breaks: a component missing from
// the index, a link to the index itself, or a new component that nobody can spot.
import '../../../testing/jsdom';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { docsTree } from '../content';
import { ComponentsList } from './components-list';

@Component({
  imports: [ComponentsList],
  template: `<div docsComponentsList [variant]="variant()"></div>`,
})
class Host {
  readonly variant = input<'all' | 'new'>('all');
}

async function render(variant: 'all' | 'new'): Promise<HTMLElement> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput('variant', variant);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const links = (root: HTMLElement) =>
  [...root.querySelectorAll('a')].map((link) => ({ name: link.textContent!.replace(/\s+/g, ' ').trim(), href: link.getAttribute('href') }));

describe('the components list', () => {
  it('links to every page of the Components section, and not to the index itself', async () => {
    const section = docsTree.find((candidate) => candidate.id === 'components')!;
    const all = links(await render('all'));
    expect(all).toHaveLength(section.pages.length - 1);
    expect(all[0]).toEqual({ name: 'Accordion', href: '/docs/components/accordion' });
    expect(all.find((link) => link.href === '/docs/components')).toBeUndefined();
  });

  // `pnpm parity` compares the places of upstream's links, so a component of t0's own may not move one.
  it("lists t0's own components after upstream's, under a heading", async () => {
    const root = await render('all');
    const own = root.querySelector('h2')!;
    expect(own.textContent!.trim()).toBe('Only in t0');
    const before = (link: Element) => !!(link.compareDocumentPosition(own) & Node.DOCUMENT_POSITION_FOLLOWING);
    const slugs = (upstream: boolean) =>
      [...root.querySelectorAll('a')].filter((link) => before(link) === upstream).map((link) => link.getAttribute('href')!.split('/').at(-1)!);
    expect(slugs(true)).toHaveLength(66);
    expect(slugs(true).at(0)).toBe('accordion');
    expect(slugs(true).at(-1)).toBe('typography');
    expect(slugs(false)).toEqual(expect.arrayContaining(['action-swap', 'segmented-control']));
    expect((await render('new')).querySelector('h2')).toBeNull();
  });

  it('lists only the new pages under `new`, and marks them in the full list for sight and for a screen reader', async () => {
    expect(links(await render('new'))).toEqual([
      { name: 'Code Block', href: '/docs/components/code-block' },
      { name: 'Trace', href: '/docs/components/trace' },
    ]);
    const root = await render('all');
    const marked = [...root.querySelectorAll('a')].filter((link) => link.querySelector('.sr-only'));
    expect(marked.map((link) => link.querySelector('.sr-only')!.textContent)).toEqual(['New', 'New']);
    expect(marked.map((link) => link.getAttribute('href'))).toEqual(['/docs/components/code-block', '/docs/components/trace']);
    expect(marked.every((link) => link.querySelector('[aria-hidden="true"].rounded-full'))).toBe(true);
  });

  it('sits outside the typeset styles, in two columns and three from md', async () => {
    const grid = (await render('all')).querySelector('[docsComponentsList]')!;
    expect(grid.hasAttribute('data-not-typeset')).toBe(true);
    expect([...grid.classList]).toEqual(expect.arrayContaining(['grid', 'grid-cols-2', 'md:grid-cols-3']));
  });
});
