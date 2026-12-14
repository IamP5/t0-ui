// The marketing blocks as one landing page: the same edges, the same headings and the same room, and
// nothing that sticks or is linked to under the sticky header of header-01. jsdom has no layout.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('landing-page', ['projects/registry/src/blocks', 'projects/registry/styles/ui-sdk-nova/ui', 'projects/registry/src/lib']);

const HEADER = 64;
/** The blocks with a heading of a section. The text over the logos is a label, and the hero has the heading of the page. */
const SECTIONS = ['pricing', 'comparison', 'faq', 'blog', 'changelog', 'contact', 'newsletter', 'cta'];

describeMotion('landing page', source, ({ open }) => {
  it.each([
    [375, 24, 30],
    [768, 24, 36],
    [1280, 128, 36],
  ])('has the same edges, headings and room in each block at %i px', async (width, edge, size) => {
    const page = await open({ motion: 'none', viewport: { width, height: 800 } });
    const seen = await page.evaluate((sections) => {
      const left = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().left;
      const right = (selector: string) => innerWidth - document.querySelector(selector)!.getBoundingClientRect().right;
      return {
        wide: document.documentElement.scrollWidth - innerWidth,
        // The content of the header and of the footer stands over that of the blocks.
        edges: [
          left('#header header'),
          right('#header header'),
          ...['logos', 'pricing', 'comparison', 'faq', 'blog', 'contact', 'cta'].flatMap((id) => [left(`#${id} section`), right(`#${id} section`)]),
          left('#footer footer > div'),
          right('#footer footer > div'),
        ],
        headings: sections.map((id) => {
          const heading = document.querySelector<HTMLElement>(`#${id} h2`)!;
          const style = getComputedStyle(heading);
          const text = heading.nextElementSibling!.getBoundingClientRect();
          return [parseFloat(style.fontSize), style.fontWeight, style.letterSpacing, Math.round(text.top - heading.getBoundingClientRect().bottom)].join(' ');
        }),
        room: ['logos', ...sections].map((id) => getComputedStyle(document.getElementById(id)!).paddingBlock),
      };
    }, SECTIONS);
    expect(seen.wide).toBeLessThanOrEqual(0);
    expect([...new Set(seen.edges)]).toEqual([edge]);
    expect(new Set(seen.headings).size).toBe(1);
    expect(seen.headings[0]).toMatch(new RegExp(`^${size} 600 .* 12$`));
    expect([...new Set(seen.room)]).toEqual([width < 768 ? '64px' : '96px']);
  });

  it('keeps the names of the compared columns below the site header', async () => {
    const page = await open({ motion: 'none', viewport: { width: 1280, height: 700 } });
    const seen = await page.evaluate(() => {
      document.querySelector('#comparison tbody:nth-of-type(2)')!.scrollIntoView({ block: 'center', behavior: 'instant' });
      return [...document.querySelectorAll('#comparison thead th')].map((head) => {
        const { left, top, width, height } = head.getBoundingClientRect();
        return [top, head.contains(document.elementFromPoint(left + width / 2, top + 1)) && head.contains(document.elementFromPoint(left + width / 2, top + height / 2))];
      });
    });
    expect(seen).toEqual(Array(5).fill([HEADER, true]));
  });

  it('gives the header its height also on a page that names none', async () => {
    const page = await open({ motion: 'none' });
    const heights = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('#header')!;
      const named = header.offsetHeight;
      document.querySelector<HTMLElement>('app-root')!.style.setProperty('--header-height', 'initial');
      return [named, header.offsetHeight];
    });
    expect(heights).toEqual([HEADER, HEADER]);
  });

  it('stops a link to a version, and the heading of the questions, below the site header', async () => {
    const page = await open({ motion: 'none', viewport: { width: 1280, height: 700 } });
    const seen = await page.evaluate(() => {
      const release = document.querySelector('#changelog [data-slot=timeline-item]:nth-child(2)')!;
      release.scrollIntoView({ behavior: 'instant' });
      const version = Math.round(release.getBoundingClientRect().top);
      const questions = document.querySelector('#faq section')!.getBoundingClientRect();
      scrollBy({ top: questions.top, behavior: 'instant' });
      return { version, heading: Math.round(document.querySelector('#faq h2')!.getBoundingClientRect().top) };
    });
    expect(seen).toEqual({ version: HEADER + 24, heading: HEADER + 32 });
  });

  it('draws no line of a style at the start of the bar over the hero, which has no edge there', async () => {
    const page = await open({ motion: 'none' });
    // Sera draws one with `::after`, and this tree has none, so this asks for what takes it away.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('#hero [data-slot=announcement-bar-panel]')!, '::after').display)).toBe('none');
  });
});
