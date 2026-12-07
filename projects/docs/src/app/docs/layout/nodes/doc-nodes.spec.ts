import '../../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { DocNode } from '../../content/types';
import { DocNodes } from './doc-nodes';

const html = (markup: string): DocNode => ({ type: 'html', html: markup });

/** One node of every type. The record fails to compile when a type is missing. */
const EVERY: Record<DocNode['type'], DocNode> = {
  html: html('<h2 id="usage">Usage</h2><p>Import the <code>Button</code> class.</p>'),
  code: { type: 'code', source: { kind: 'inline', lang: 'ts', code: 'const answer = 42;\n  indented();' }, title: 'answer.ts', lineNumbers: false },
  'code-tabs': {
    type: 'code-tabs',
    tabs: [
      { value: 'cli', label: 'Command', nodes: [{ type: 'code', source: { kind: 'inline', lang: 'bash', code: 'npx shadcn add button' }, title: null, lineNumbers: false }] },
      { value: 'manual', label: 'Manual', nodes: [html('<p>Copy the file by hand.</p>')] },
    ],
  },
  preview: { type: 'preview', name: 'no-such-example', align: 'start', hideCode: false },
  steps: {
    type: 'steps',
    steps: [
      { title: 'Add the <code>alias</code>', nodes: [html('<p>Edit the config.</p>')] },
      { title: 'Add components', nodes: [html('<p>Run the command.</p>')] },
    ],
  },
  callout: { type: 'callout', variant: 'warning', title: 'Heads up', nodes: [html('<p>The registry is local.</p>')] },
  table: {
    type: 'table',
    columns: [
      { html: 'Prop', align: null },
      { html: 'Default', align: 'right' },
    ],
    rows: [['<code>variant</code>', 'default']],
  },
};

@Component({
  imports: [DocNodes],
  template: `<div class="typeset" [docsNodes]="nodes"></div>`,
})
class Host {
  nodes: readonly DocNode[] = Object.values(EVERY);
}

async function render(nodes?: readonly DocNode[]): Promise<HTMLElement> {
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
    for (const [type, node] of Object.entries(EVERY)) {
      const only = await render([node]);
      expect(only.textContent?.trim(), type).not.toBe('');
    }
    expect(root.textContent).not.toContain('"type"');
    const order = ['Usage', 'const answer = 42;', 'Command', 'Manual', 'No example is named', 'Add components', 'Heads up', 'Prop'];
    const at = order.map((text) => root.textContent!.indexOf(text));
    expect(at.every((index) => index >= 0), at.join(' ')).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('keeps the id of a heading, which the table of contents links to', async () => {
    const root = await render([EVERY.html]);
    expect(root.querySelector('h2')?.id).toBe('usage');
    expect(root.querySelector('p code')?.textContent).toBe('Button');
  });

  it('shows code as written, with its title', async () => {
    const root = await render([EVERY.code]);
    expect(root.querySelector('pre code')?.textContent).toBe('const answer = 42;\n  indented();');
    expect(root.querySelector('figcaption')?.textContent).toBe('answer.ts');
  });

  it('says so when a registry item or an example has no source to show', async () => {
    const root = await render([{ type: 'code', source: { kind: 'registry', name: 'no-such-item' }, title: null, lineNumbers: false }, EVERY.preview]);
    expect(root.querySelector('pre code')?.textContent).toBe('// The registry has no item named no-such-item.');
    expect(root.textContent).toContain('No example is named no-such-example.');
  });

  it('shows every tab under its label', async () => {
    const root = await render([EVERY['code-tabs']]);
    const sections = [...root.querySelectorAll('section')];
    expect(sections.map((section) => section.getAttribute('aria-label'))).toEqual(['Command', 'Manual']);
    expect(sections[0].querySelector('pre')?.textContent).toBe('npx shadcn add button');
    expect(sections[1].textContent).toContain('Copy the file by hand.');
  });

  it('numbers the steps and renders the nodes of each', async () => {
    const root = await render([EVERY.steps]);
    const steps = [...root.querySelectorAll('ol > li')];
    expect(steps.map((step) => step.querySelector('strong')?.textContent)).toEqual(['Add the alias', 'Add components']);
    expect(steps[0].querySelector('strong code')?.textContent).toBe('alias');
    expect(steps[1].textContent).toContain('Run the command.');
  });

  it('renders a callout as a note with its title and its nodes', async () => {
    const root = await render([EVERY.callout]);
    const note = root.querySelector('[role="note"]')!;
    expect(note.getAttribute('data-variant')).toBe('warning');
    expect(note.textContent).toContain('Heads up');
    expect(note.textContent).toContain('The registry is local.');
  });

  it('renders a table with its header, its cells and their alignment', async () => {
    const root = await render([EVERY.table]);
    expect([...root.querySelectorAll('th')].map((cell) => cell.textContent)).toEqual(['Prop', 'Default']);
    expect([...root.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['variant', 'default']);
    expect(root.querySelectorAll<HTMLElement>('td')[1].style.textAlign).toBe('right');
  });
});
