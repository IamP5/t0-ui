import '../../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
    const order = ['Usage', 'const answer = 42;', 'Command', 'Manual', 'echo button', 'No example is named', 'Add components', 'Heads up', 'Prop'];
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
    expect([...root.querySelectorAll('pre code [data-line]')].map((line) => line.textContent)).toEqual(['const answer = 42;', '  indented();']);
    expect(root.querySelector('figcaption')?.textContent?.trim()).toBe('answer.ts');
  });

  it('says so when an example does not exist, and lets a wide one scroll inside its frame', async () => {
    const root = await render([EVERY.preview]);
    expect(root.textContent).toContain('No example is named no-such-example.');
    const frame = root.querySelector('[data-align]')!;
    expect(frame.getAttribute('data-align')).toBe('start');
    for (const token of ['overflow-x-auto', 'justify-center-safe', 'data-[align=center]:items-center-safe']) expect(frame.classList.contains(token), token).toBe(true);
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
