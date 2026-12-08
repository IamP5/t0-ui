import '../../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { plainCode } from '../../code/plain-code';
import type { CodeNode, DocNode } from '../../content/types';
import { DocNodes } from './doc-nodes';

const html = (markup: string): DocNode => ({ type: 'html', html: markup });
const code = (label: string, lang: string, text: string, rest: Partial<CodeNode> = {}): CodeNode => ({
  type: 'code',
  code: plainCode(text, lang),
  title: null,
  lineNumbers: false,
  highlight: [],
  collapsed: false,
  maxLines: null,
  commands: null,
  label,
  ...rest,
});

/** One node of every type. The record fails to compile when a type is missing. */
const EVERY: Record<DocNode['type'], DocNode> = {
  html: html('<h2 id="usage">Usage</h2><p>Import the <code>Button</code> class.</p>'),
  code: code('code 1, answer.ts', 'ts', 'const answer = 42;\n  indented();', { title: 'answer.ts' }),
  'code-tabs': {
    type: 'code-tabs',
    label: 'Command or Manual',
    tabs: [
      { value: 'cli', label: 'Command', nodes: [code('code 2', 'bash', 'echo button')] },
      { value: 'manual', label: 'Manual', nodes: [html('<p>Copy the file by hand.</p>')] },
    ],
  },
  preview: { type: 'preview', name: 'no-such-example', align: 'start', hideCode: false, direction: 'ltr', previewClass: null, caption: null, block: false, label: 'preview 1' },
  steps: {
    type: 'steps',
    steps: [
      { title: 'Add the <code>alias</code>', id: null, nodes: [html('<p>Edit the config.</p>')] },
      { title: '<a href="/docs/x#add-components">Add components</a>', id: 'add-components', nodes: [html('<p>Run the command.</p>')] },
    ],
  },
  callout: { type: 'callout', variant: 'warning', title: 'Heads up', className: 'mt-4', icon: { name: 'info', className: 'translate-y-[3px]!' }, nodes: [html('<p>The registry is local.</p>')] },
  table: {
    type: 'table',
    columns: [
      { html: 'Prop', align: null },
      { html: 'Default', align: 'right' },
    ],
    rows: [['<code>variant</code>', 'default']],
  },
  'linked-cards': {
    type: 'linked-cards',
    cards: [
      { href: '/docs/installation', title: 'Installation', icon: '<svg aria-hidden="true" class="size-10"></svg>' },
      { href: 'https://ui.shadcn.com', title: 'shadcn/ui', icon: null },
    ],
  },
  'components-list': { type: 'components-list', variant: 'all' },
};

@Component({
  imports: [DocNodes],
  template: `<div class="typeset" [docsNodes]="nodes"></div>`,
})
class Host {
  nodes: readonly DocNode[] = Object.values(EVERY);
}

async function render(nodes?: readonly DocNode[]): Promise<HTMLElement> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  if (nodes) fixture.componentInstance.nodes = nodes;
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('the docs node renderer', () => {
  it('renders something readable for every node type, in page order, and never the data itself', async () => {
    const root = await render();
    expect(root.textContent).not.toContain('"type"');
    const order = ['Usage', 'const answer = 42;', 'Command', 'Manual', 'echo button', 'not found in registry', 'Add components', 'Heads up', 'Prop', 'shadcn/ui', 'Accordion'];
    const at = order.map((text) => root.textContent!.indexOf(text));
    expect(at.every((index) => index >= 0), at.join(' ')).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    // Last, because the next render destroys this one, and its prose leaves with it.
    for (const [type, node] of Object.entries(EVERY)) {
      const only = await render([node]);
      expect(only.textContent?.trim(), type).not.toBe('');
    }
  });

  it('keeps the id of a heading, which the table of contents links to', async () => {
    const root = await render([EVERY.html]);
    expect(root.querySelector('h2')?.id).toBe('usage');
    expect(root.querySelector('p code')?.textContent).toBe('Button');
  });

  it('shows code as written, with its title', async () => {
    const root = await render([EVERY.code]);
    expect([...root.querySelectorAll('pre code [data-line]')].map((line) => line.textContent)).toEqual(['const answer = 42;', '  indented();']);
    expect(root.querySelector('figcaption')?.textContent?.trim()).toBe('answer.ts');
  });

  it('says so when an example does not exist', async () => {
    const root = await render([EVERY.preview]);
    expect(root.textContent?.replace(/\s+/g, ' ')).toContain('Component no-such-example not found in registry.');
    expect(root.querySelector('[data-slot="component-preview"]')).toBeNull();
  });

  it('draws an example in the preview frame, as a child of the body, with its source under it', async () => {
    const root = await render([{ type: 'preview', name: 'button-outline', align: 'start', hideCode: false, direction: 'ltr', previewClass: null, caption: null, block: false, label: 'preview 3' }]);
    await vi.waitFor(() => expect(root.querySelector('[data-slot="component-preview"]')).not.toBeNull());
    const frame = root.querySelector('.typeset > [data-slot="component-preview"]')!;
    expect(frame, 'the frame is a child of the body').not.toBeNull();
    const preview = frame.querySelector('[data-slot="preview"] > [data-align]')!;
    expect(preview.getAttribute('data-align')).toBe('start');
    expect(preview.querySelector('button')?.textContent?.trim()).toBe('Outline');
    const strip = frame.querySelector('[data-slot="code"]')!;
    expect(strip.textContent).toContain("import { Button } from '@/components/ui/button/button';");
    expect(strip.querySelector('button[aria-label="View Code of preview 3"]')).not.toBeNull();
  });

  it('draws the language bar of a right-to-left preview, and the example in the language it starts with', async () => {
    const root = await render([{ type: 'preview', name: 'button-rtl', align: 'center', hideCode: false, direction: 'rtl', previewClass: null, caption: null, block: false, label: 'preview 2' }]);
    await vi.waitFor(() => expect(root.querySelector('[role="combobox"][aria-label="Language of preview 2"]')).not.toBeNull());
    const preview = root.querySelector('[data-slot="preview"]')!;
    expect(preview.getAttribute('dir')).toBe('rtl');
    expect(preview.getAttribute('data-lang')).toBe('ar');
    expect(preview.querySelector('button')?.textContent?.trim()).toBe('زر');
  });

  it('gives the preview area the classes of the node, over the height of the frame', async () => {
    const root = await render([{ type: 'preview', name: 'button-outline', align: 'center', hideCode: true, direction: 'ltr', previewClass: 'h-[450px]', caption: null, block: false, label: 'preview 1' }]);
    await vi.waitFor(() => expect(root.querySelector('[data-slot="component-preview"]')).not.toBeNull());
    const area = root.querySelector('[data-slot="preview"] > [data-align]')!;
    expect([...area.classList]).toContain('h-[450px]');
    expect([...area.classList]).not.toContain('h-72');
  });

  it('leaves the source out of a preview that hides its code', async () => {
    const root = await render([{ type: 'preview', name: 'button-outline', align: 'center', hideCode: true, direction: 'ltr', previewClass: null, caption: null, block: false, label: 'preview 1' }]);
    await vi.waitFor(() => expect(root.querySelector('[data-slot="component-preview"]')).not.toBeNull());
    expect(root.querySelector('[data-slot="code"]')).toBeNull();
  });

  it('draws a captioned block as upstream sidebar page does, and a captioned component frame as its ComponentPreview does', async () => {
    const preview = { type: 'preview', name: 'button-outline', align: 'center', hideCode: true, direction: 'ltr', previewClass: null, label: 'preview 1' } as const;
    const root = await render([
      { ...preview, caption: 'A block.', block: true },
      { ...preview, caption: 'A card.', block: false, label: 'preview 2' },
    ]);
    await vi.waitFor(() => expect(root.querySelectorAll('[data-slot="component-preview"]')).toHaveLength(2));
    const [block, component] = [...root.querySelectorAll('figure')];
    expect([...block!.classList]).toEqual(['flex', 'flex-col', 'gap-4']);
    expect(block!.querySelector('[data-slot="component-preview"]')!.classList).toContain('mt-6');
    expect(block!.querySelector('[data-slot="component-preview"]')!.classList).not.toContain('mt-4');
    expect(block!.querySelector('figcaption > p')?.textContent).toBe('A block.');
    expect(block!.querySelector('figcaption')!.classList).not.toContain('-mt-8');
    expect(component!.querySelector('[data-slot="component-preview"]')!.classList).toContain('mt-4');
    expect(component!.querySelector('[data-slot="component-preview"]')!.classList).toContain('mb-8');
    expect(component!.querySelector('figcaption')!.classList).toContain('-mt-8');
    expect(component!.querySelector('figcaption > p')).toBeNull();
  });

  it('shows the tabs as a tab list named by the node, with the nodes of the selected tab', async () => {
    localStorage.clear();
    const root = await render([EVERY['code-tabs']]);
    const list = root.querySelector('[role="tablist"]')!;
    expect(list.getAttribute('aria-label')).toBe('Command or Manual');
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => [tab.textContent?.trim(), tab.getAttribute('aria-selected')])).toEqual([
      ['Command', 'true'],
      ['Manual', 'false'],
    ]);
    expect(root.querySelector('[role="tabpanel"]:not([hidden]) pre')?.textContent).toBe('echo button');
    // The underline style: text tabs on a 2px line, and the selected one in the foreground color in dark too.
    for (const token of ['border-b-2', 'border-transparent', 'pb-3', 'text-base', 'text-muted-foreground', 'data-[selected]:text-foreground', 'dark:data-[selected]:text-foreground']) {
      expect(tabs[0].classList.contains(token), token).toBe(true);
    }
    for (const token of ['justify-start', 'gap-6', 'bg-transparent', 'px-0']) expect(list.classList.contains(token), token).toBe(true);
    expect(root.querySelector('[role="tabpanel"] > figure')).not.toBeNull();
  });

  it('draws each step as a heading, with the id of a step that has one, and the nodes of the step after it, all direct children of the steps', async () => {
    const root = await render([EVERY.steps]);
    const steps = root.querySelector('.typeset > .steps')!;
    expect([...steps.children].map((child) => [child.tagName, child.textContent])).toEqual([
      ['H3', 'Add the alias'],
      ['P', 'Edit the config.'],
      ['H3', 'Add components'],
      ['P', 'Run the command.'],
    ]);
    expect(steps.querySelector('h3 code')?.textContent).toBe('alias');
    expect([...steps.querySelectorAll('h3')].map((heading) => heading.id)).toEqual(['', 'add-components']);
    expect(steps.querySelector('#add-components a')?.getAttribute('href')).toBe('/docs/x#add-components');
    expect(steps.classList.contains('mb-12')).toBe(true);
  });

  it('gives the steps of a tab the two classes upstream writes on them', async () => {
    localStorage.clear();
    const root = await render([{ type: 'code-tabs', label: 'Manual', tabs: [{ value: 'manual', label: 'Manual', nodes: [EVERY.steps] }] }]);
    const steps = root.querySelector('[role="tabpanel"] > .steps')!;
    for (const token of ['mb-0', 'pt-2']) expect(steps.classList.contains(token), token).toBe(true);
    expect(steps.classList.contains('mb-12')).toBe(false);
  });

  it('renders a callout as a note with its title and its nodes, as a direct child of the page body', async () => {
    const root = await render([EVERY.callout]);
    const note = root.querySelector('.typeset > [role="note"]')!;
    expect(note.getAttribute('data-variant')).toBe('warning');
    expect(note.getAttribute('data-slot')).toBe('alert');
    expect(note.querySelector('[data-slot="alert-title"]')?.textContent).toBe('Heads up');
    expect(note.querySelector('[data-slot="alert-description"] > p')?.textContent).toBe('The registry is local.');
    // The class the directive passes wins over the callout's own margin.
    expect(note.classList).toContain('mt-4');
    expect(note.classList).not.toContain('mt-6');
    // The icon comes first, with the class the directive gives it.
    const icon = note.firstElementChild!;
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon.classList).toContain('lucide-info');
    expect(icon.classList).toContain('translate-y-[3px]!');
  });

  it('renders a table in its scroller with its header, its cells and their alignment', async () => {
    const root = await render([EVERY.table]);
    expect(root.querySelector('.typeset > .typeset-scroll > table')).not.toBeNull();
    expect([...root.querySelectorAll('th')].map((cell) => cell.textContent)).toEqual(['Prop', 'Default']);
    expect([...root.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['variant', 'default']);
    expect([...root.querySelectorAll('th, td')].map((cell) => cell.getAttribute('align'))).toEqual([null, 'right', null, 'right']);
  });

  it('renders linked cards as links named by their titles: a route of the site and a whole URL', async () => {
    const root = await render([EVERY['linked-cards']]);
    const cards = [...root.querySelectorAll<HTMLAnchorElement>('.typeset > div > a[data-not-typeset]')];
    expect(cards.map((card) => [card.textContent?.trim(), card.getAttribute('href')])).toEqual([
      ['Installation', '/docs/installation'],
      ['shadcn/ui', 'https://ui.shadcn.com'],
    ]);
    // The logo's wrapper draws no box, so the logo is a flex item of the card, as upstream's is.
    const logo = cards[0]!.querySelector('svg')!;
    expect([logo.parentElement!.className, logo.parentElement!.parentElement]).toEqual(['contents', cards[0]]);
    expect(cards[1]!.querySelector('svg')).toBeNull();
    expect(cards.map((card) => card.querySelector('p')!.classList.contains('mt-2'))).toEqual([true, false]);
  });

  it('puts no element between the page body and its prose, so the typeset rules for children and neighbours apply', async () => {
    const root = await render([EVERY.html, EVERY.table, html('<p>After the table.</p>')]);
    expect([...root.querySelector('.typeset')!.children].map((child) => child.tagName)).toEqual(['H2', 'P', 'DIV', 'P']);
  });
});
