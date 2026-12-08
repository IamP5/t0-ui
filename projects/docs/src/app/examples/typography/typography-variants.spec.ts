// The typography demos, as a reader sees them: each draws upstream's element with upstream's classes,
// the article demos hold their one link (ui-sdk's uiButton on the <a>, so an agent sees it), the RTL demo follows the frame's language, and each demo is
// clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { TypographyBlockquoteDemo } from './blockquote-demo';
import { TypographyDemoDemo } from './demo-demo';
import { TypographyH1Demo } from './h1-demo';
import { TypographyH2Demo } from './h2-demo';
import { TypographyH3Demo } from './h3-demo';
import { TypographyH4Demo } from './h4-demo';
import { TypographyInlineCodeDemo } from './inline-code-demo';
import { TypographyLargeDemo } from './large-demo';
import { TypographyLeadDemo } from './lead-demo';
import { TypographyListDemo } from './list-demo';
import { TypographyMutedDemo } from './muted-demo';
import { TypographyPDemo } from './p-demo';
import { TypographyRtlDemo } from './rtl-demo';
import { TypographySmallDemo } from './small-demo';
import { TypographyTableDemo } from './table-demo';

// The root element of each one-element demo, its classes as upstream writes them, and its text.
const ELEMENTS: readonly (readonly [key: string, demo: Type<unknown>, tag: string, classes: string, text: string])[] = [
  ['typography-h1', TypographyH1Demo, 'H1', 'scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance', 'Taxing Laughter: The Joke Tax Chronicles'],
  ['typography-h2', TypographyH2Demo, 'H2', 'scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0', 'The People of the Kingdom'],
  ['typography-h3', TypographyH3Demo, 'H3', 'scroll-m-20 text-2xl font-semibold tracking-tight', 'The Joke Tax'],
  ['typography-h4', TypographyH4Demo, 'H4', 'scroll-m-20 text-xl font-semibold tracking-tight', 'People stopped telling jokes'],
  [
    'typography-p',
    TypographyPDemo,
    'P',
    'leading-7 [&:not(:first-child)]:mt-6',
    'The king, seeing how much happier his subjects were, realized the error of his ways and repealed the joke tax.',
  ],
  [
    'typography-blockquote',
    TypographyBlockquoteDemo,
    'BLOCKQUOTE',
    'mt-6 border-l-2 pl-6 italic',
    `"After all," he said, "everyone enjoys a good joke, so it's only fair that they should pay for the privilege."`,
  ],
  [
    'typography-list',
    TypographyListDemo,
    'UL',
    'my-6 ml-6 list-disc [&>li]:mt-2',
    '1st level of puns: 5 gold coins2nd level of jokes: 10 gold coins3rd level of one-liners : 20 gold coins',
  ],
  [
    'typography-inline-code',
    TypographyInlineCodeDemo,
    'CODE',
    'relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold',
    '@radix-ui/react-alert-dialog',
  ],
  [
    'typography-lead',
    TypographyLeadDemo,
    'P',
    'text-xl text-muted-foreground',
    'A modal dialog that interrupts the user with important content and expects a response.',
  ],
  ['typography-large', TypographyLargeDemo, 'DIV', 'text-lg font-semibold', 'Are you absolutely sure?'],
  ['typography-small', TypographySmallDemo, 'SMALL', 'text-sm leading-none font-medium', 'Email address'],
  ['typography-muted', TypographyMutedDemo, 'P', 'text-sm text-muted-foreground', 'Enter your email address.'],
];

// Every demo, and whether it holds a control an agent can use: the two articles hold one link.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, usable: boolean])[] = [
  ['typography-demo', TypographyDemoDemo, true],
  ...ELEMENTS.map(([key, demo]) => [key, demo, false] as const),
  ['typography-table', TypographyTableDemo, false],
  ['typography-rtl', TypographyRtlDemo, true],
];

const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();

const cells = (container: Element) => [...container.querySelectorAll('tr')].map((row) => [...row.children].map(text));

const TREASURY = [
  ["King's Treasury", "People's happiness"],
  ['Empty', 'Overflowing'],
  ['Modest', 'Satisfied'],
  ['Full', 'Ecstatic'],
];

describe('typography demos', () => {
  it.each(ELEMENTS)('%s draws its element with upstream classes', async (_key, demo, tag, classes, words) => {
    const { container } = await render(demo);
    const root = container.firstElementChild!;
    expect(root.tagName).toBe(tag);
    expect(root.getAttribute('class')).toBe(classes);
    expect(text(root)).toBe(words);
  });

  it('draws the table as a header row and three body rows, each cell bordered', async () => {
    const { container } = await render(TypographyTableDemo);
    expect(cells(container)).toEqual(TREASURY);
    expect(container.querySelector('th')!.classList).toContain('border');
    expect(container.querySelector('table')!.parentElement!.classList).toContain('overflow-y-auto');
  });

  it('draws the article with its headings in order, its list, its table and its link', async () => {
    const { container } = await render(TypographyDemoDemo);
    expect([...container.querySelectorAll('h1, h2, h3')].map((heading) => `${heading.tagName} ${text(heading)}`)).toEqual([
      'H1 Taxing Laughter: The Joke Tax Chronicles',
      "H2 The King's Plan",
      'H3 The Joke Tax',
      "H3 Jokester's Revolt",
      "H3 The People's Rebellion",
    ]);
    expect(container.querySelectorAll('li')).toHaveLength(3);
    expect(cells(container)).toEqual(TREASURY);
    expect(screen.getByRole('link', { name: 'a brilliant plan' }).getAttribute('href')).toBe('#');
  });

  it('draws the RTL demo right to left in Arabic, with logical classes on the quote, the list and the cells', async () => {
    const { container } = await render(TypographyRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(text(container.querySelector('h1')!)).toBe('فرض الضرائب على الضحك: سجلات ضريبة النكتة');
    expect(container.querySelector('blockquote')!.className).toBe('mt-6 border-s-2 ps-6 italic');
    expect(container.querySelector('ul')!.className).toBe('my-6 ms-6 list-disc [&>li]:mt-2');
    expect(container.querySelector('td')!.className).toBe('border px-4 py-2 text-start');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(TypographyRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('link').textContent).toBe('תוכנית גאונית');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(text(container.querySelector('h1')!)).toBe('Taxing Laughter: The Joke Tax Chronicles');
    expect(cells(container)).toEqual(TREASURY);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });
});
