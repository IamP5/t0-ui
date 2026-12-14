// The code system as a reader and an agent meet it: a page with every kind of block, drawn by the
// node renderer from data in the shape scripts/gen-docs.ts writes.
import '../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge, type AgentReadyMeta } from '../../../../../registry/testing/agent';
import type { CodeNode, DocNode, HighlightedCode, PackageManager } from '../content/types';
import { DocNodes } from '../layout/nodes/doc-nodes';
import { INSTALL_TYPE_KEY, PACKAGE_MANAGER_KEY } from './code-preferences';
import { PlainCode, plainCode } from './plain-code';

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const token = (light: string, dark: string, text: string) => `<span style="--shiki-light:${light};--shiki-dark:${dark}">${text}</span>`;

/** Four lines as the generator writes them: one string of HTML for each line, colored for both themes. */
const highlighted: HighlightedCode = {
  lang: 'ts',
  text: 'const answer = 42;\n\nif (answer &lt; 50) {\n  log("&");\n}'.replace('&lt;', '<'),
  lines: [
    `${token('#D73A49', '#F97583', 'const')} ${token('#005CC5', '#79B8FF', 'answer')} = 42;`,
    '',
    `${token('#D73A49', '#F97583', 'if')} (answer &lt; 50) {`,
    `  log(${token('#032F62', '#9ECBFF', '&quot;&amp;&quot;')});`,
    '}',
  ],
};

const code = (label: string, rest: Partial<CodeNode> = {}): CodeNode => ({
  type: 'code',
  code: highlighted,
  title: null,
  lineNumbers: false,
  highlight: [],
  collapsed: false,
  maxLines: null,
  commands: null,
  label,
  ...rest,
});

const commands = (rest: string): Record<PackageManager, string> => ({
  pnpm: `pnpm dlx ${rest}`,
  npm: `npx ${rest}`,
  yarn: `yarn dlx ${rest}`,
  bun: `bunx --bun ${rest}`,
});

const command = (label: string, rest: string): CodeNode => code(label, { code: plainCode(`npx ${rest}`, 'bash'), commands: commands(rest) });

const long = plainCode(Array.from({ length: 40 }, (_, index) => `line ${index + 1}`).join('\n'), 'ts');

const NODES: readonly DocNode[] = [
  code('code 1, answer.ts', { title: 'answer.ts', lineNumbers: true, highlight: [1, 3] }),
  code('code 2'),
  command('code 3', 'shadcn add button'),
  {
    type: 'code-tabs',
    label: 'Command or Manual, tabs 1',
    tabs: [
      { value: 'cli', label: 'Command', nodes: [command('code 4', 'shadcn add card')] },
      { value: 'manual', label: 'Manual', nodes: [code('code 5, card.ts', { code: long, title: 'card.ts', lineNumbers: true, collapsed: true })] },
    ],
  },
  {
    type: 'code-tabs',
    label: 'Command or Manual, tabs 2',
    tabs: [
      { value: 'cli', label: 'Command', nodes: [command('code 6', 'shadcn add input')] },
      { value: 'manual', label: 'Manual', nodes: [{ type: 'html', html: '<p>Copy the input by hand.</p>' }] },
    ],
  },
  code('code 7, cut.ts', { code: long, title: 'cut.ts', maxLines: 3 }),
  {
    type: 'code-tabs',
    label: 'Angular or React',
    tabs: [
      { value: 'angular', label: 'Angular', nodes: [{ type: 'html', html: '<p>The Angular way.</p>' }] },
      { value: 'react', label: 'React', nodes: [{ type: 'html', html: '<p>The React way.</p>' }] },
    ],
  },
];

@Component({ imports: [DocNodes], template: `<div class="typeset" [docsNodes]="nodes"></div>` })
class Page {
  readonly nodes = NODES;
}

const figures = () => [...document.querySelectorAll<HTMLElement>('figure[data-rehype-pretty-code-figure]')];
const selectedTabs = (name: RegExp) =>
  screen.getAllByRole('tablist', { name }).map((list) => within(list).getByRole('tab', { selected: true }).textContent?.trim());
const shownCommands = () => [...document.querySelectorAll<HTMLElement>('figure code[data-language="bash"]')].filter((element) => !element.closest('[hidden]')).map((element) => element.textContent);

async function open() {
  const user = userEvent.setup();
  const view = await render(Page);
  await view.fixture.whenStable();
  return { user, view };
}

/** A second visit: a new app, which reads what the first one saved. */
function reload(): void {
  TestBed.resetTestingModule();
}

beforeEach(() => localStorage.clear());

describe('a block of code', () => {
  it('draws the tokens of both themes, the title with the icon of its language, the line numbers and the marked lines', async () => {
    await open();
    const [first, second] = figures();
    expect(first.querySelector('figcaption')?.textContent?.trim()).toBe('answer.ts');
    expect(first.querySelector('figcaption')?.getAttribute('data-language')).toBe('ts');
    expect(first.querySelector('figcaption svg')).not.toBeNull();
    const block = first.querySelector('pre > code')!;
    expect(block.hasAttribute('data-line-numbers')).toBe(true);
    const lines = [...block.querySelectorAll<HTMLElement>('[data-line]')];
    expect(lines.map((line) => line.textContent)).toEqual(['const answer = 42;', ' ', 'if (answer < 50) {', '  log("&");', '}']);
    expect(lines.map((line) => line.hasAttribute('data-highlighted-line'))).toEqual([true, false, true, false, false]);
    expect(block.textContent).toBe('const answer = 42;\n \nif (answer < 50) {\n  log("&");\n}');
    const [keyword] = lines[0].querySelectorAll('span');
    expect([keyword.style.getPropertyValue('--shiki-light'), keyword.style.getPropertyValue('--shiki-dark')]).toEqual(['#D73A49', '#F97583']);
    expect(lines[0].className).toContain('[&_span]:text-(--shiki-light)');
    expect(lines[0].className).toContain('dark:[&_span]:text-(--shiki-dark)');

    expect(second.querySelector('figcaption')).toBeNull();
    expect(second.querySelector('pre > code')!.hasAttribute('data-line-numbers')).toBe(false);
    expect(second.querySelectorAll('[data-highlighted-line]')).toHaveLength(0);
  });

  it('copies the text as written and shows that it did', async () => {
    const { user } = await open();
    const button = screen.getByRole('button', { name: 'Copy code 1, answer.ts' });
    // The button holds both of its icons, and the one that is out has `data-swap="out"`.
    const shown = () => [...button.querySelectorAll('svg:not([data-swap="out"])')].map((icon) => ['lucide-copy', 'lucide-check'].filter((name) => icon.classList.contains(name)));
    expect(button.hasAttribute('data-copied')).toBe(false);
    expect(shown()).toEqual([['lucide-copy']]);
    await user.click(button);
    await vi.waitFor(() => expect(button.hasAttribute('data-copied')).toBe(true));
    expect(await navigator.clipboard.readText()).toBe('const answer = 42;\n\nif (answer < 50) {\n  log("&");\n}');
    expect(shown()).toEqual([['lucide-check']]);
    expect(screen.getByRole('button', { name: 'Copy code 2' }).hasAttribute('data-copied')).toBe(false);
  });

  it('cuts a file to its first lines, shows its title, and copies only what it shows', async () => {
    const { user } = await open();
    const cut = figures().find((figure) => figure.querySelector('figcaption')?.textContent?.trim() === 'cut.ts')!;
    expect([...cut.querySelectorAll('[data-line]')].map((line) => line.textContent)).toEqual(['line 1', 'line 2', 'line 3']);
    expect(cut.closest('[data-slot="collapsible"]')).toBeNull();
    await user.click(within(cut).getByRole('button', { name: 'Copy code 7, cut.ts' }));
    await vi.waitFor(async () => expect(await navigator.clipboard.readText()).toBe('line 1\nline 2\nline 3'));
  });

  it('draws text a page builds at run time in the same figure', async () => {
    const view = await render(`<docs-plain-code label="theme.css" [code]="css" />`, { imports: [PlainCode], componentProperties: { css: '.a > .b { color: red; }\n' } });
    await view.fixture.whenStable();
    const [figure] = figures();
    expect(figure.querySelector('figcaption')?.textContent?.trim()).toBe('theme.css');
    expect(figure.querySelector('pre > code')?.getAttribute('data-language')).toBe('css');
    expect([...figure.querySelectorAll('[data-line]')].map((line) => line.textContent)).toEqual(['.a > .b { color: red; }']);
    expect(screen.getByRole('button', { name: 'Copy theme.css' })).toBeTruthy();
  });
});

describe('the package manager', () => {
  it('starts on pnpm, and one choice changes every command of the page', async () => {
    const { user } = await open();
    expect(selectedTabs(/^Package manager for/)).toEqual(['pnpm', 'pnpm', 'pnpm']);
    expect(shownCommands()).toEqual(['pnpm dlx shadcn add button', 'pnpm dlx shadcn add card', 'pnpm dlx shadcn add input']);

    await user.click(within(screen.getByRole('tablist', { name: 'Package manager for code 4' })).getByRole('tab', { name: 'yarn' }));
    await vi.waitFor(() => expect(selectedTabs(/^Package manager for/)).toEqual(['yarn', 'yarn', 'yarn']));
    expect(shownCommands()).toEqual(['yarn dlx shadcn add button', 'yarn dlx shadcn add card', 'yarn dlx shadcn add input']);
    expect(localStorage.getItem(PACKAGE_MANAGER_KEY)).toContain('yarn');

    await user.click(screen.getByRole('button', { name: 'Copy the command of code 3' }));
    await vi.waitFor(async () => expect(await navigator.clipboard.readText()).toBe('yarn dlx shadcn add button'));
  });

  it('survives a reload, and the first render already shows the saved choice', async () => {
    const { user } = await open();
    await user.click(within(screen.getByRole('tablist', { name: 'Package manager for code 3' })).getByRole('tab', { name: 'bun' }));
    await vi.waitFor(() => expect(selectedTabs(/^Package manager for/)).toEqual(['bun', 'bun', 'bun']));

    reload();
    const fixture = TestBed.createComponent(Page);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const first = [...root.querySelectorAll<HTMLElement>('[role="tablist"][aria-label^="Package manager for"]')].map(
      (list) => list.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(),
    );
    expect(first).toEqual(['bun', 'bun', 'bun']);
    expect([...root.querySelectorAll<HTMLElement>('figure code[data-language="bash"]')].filter((element) => !element.closest('[hidden]')).map((element) => element.textContent)).toEqual([
      'bunx --bun shadcn add button',
      'bunx --bun shadcn add card',
      'bunx --bun shadcn add input',
    ]);
  });

  it('ignores a saved value that is not a package manager', async () => {
    localStorage.setItem(PACKAGE_MANAGER_KEY, 'cargo');
    await open();
    expect(selectedTabs(/^Package manager for/)).toEqual(['pnpm', 'pnpm', 'pnpm']);
  });

  it('works when the browser blocks storage: the choice lasts for the visit', async () => {
    const blocked = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    try {
      const { user } = await open();
      expect(selectedTabs(/^Package manager for/)).toEqual(['pnpm', 'pnpm', 'pnpm']);
      await user.click(within(screen.getByRole('tablist', { name: 'Package manager for code 6' })).getByRole('tab', { name: 'npm' }));
      await vi.waitFor(() => expect(selectedTabs(/^Package manager for/)).toEqual(['npm', 'npm', 'npm']));
      expect(shownCommands()).toEqual(['npx shadcn add button', 'npx shadcn add card', 'npx shadcn add input']);
    } finally {
      get.mockRestore();
      set.mockRestore();
    }
  });
});

describe('the Command and Manual tabs', () => {
  it('follow one choice across the page and across a reload, and other tabs keep their own', async () => {
    const { user } = await open();
    expect(selectedTabs(/^Command or Manual/)).toEqual(['Command', 'Command']);
    expect(screen.getByText('Copy the input by hand.').closest('[hidden]')).not.toBeNull();

    await user.click(within(screen.getByRole('tablist', { name: 'Command or Manual, tabs 1' })).getByRole('tab', { name: 'Manual' }));
    await vi.waitFor(() => expect(selectedTabs(/^Command or Manual/)).toEqual(['Manual', 'Manual']));
    expect(screen.getByText('Copy the input by hand.').closest('[hidden]')).toBeNull();
    expect(localStorage.getItem(INSTALL_TYPE_KEY)).toContain('manual');
    expect(selectedTabs(/^Angular or React$/)).toEqual(['Angular']);

    await user.click(within(screen.getByRole('tablist', { name: 'Angular or React' })).getByRole('tab', { name: 'React' }));
    await vi.waitFor(() => expect(selectedTabs(/^Angular or React$/)).toEqual(['React']));
    expect(selectedTabs(/^Command or Manual/)).toEqual(['Manual', 'Manual']);

    reload();
    await open();
    expect(selectedTabs(/^Command or Manual/)).toEqual(['Manual', 'Manual']);
    expect(selectedTabs(/^Angular or React$/)).toEqual(['Angular']);
  });
});

describe('the source of a file', () => {
  it('opens cut to a fixed height with its whole text in the page, and one control expands and collapses it', async () => {
    localStorage.setItem(INSTALL_TYPE_KEY, 'manual');
    const { user } = await open();
    const wrapper = document.querySelector<HTMLElement>('[data-slot="collapsible"]')!;
    const content = wrapper.querySelector<HTMLElement>('[data-slot="code-collapsible-content"]')!;
    expect(within(wrapper).getByText('card.ts')).toBeTruthy();
    expect(content.querySelectorAll('[data-line]')).toHaveLength(40);
    expect(content.classList.contains('max-h-64')).toBe(true);
    expect(wrapper.hasAttribute('data-closed')).toBe(true);

    const expand = screen.getByRole('button', { name: 'Expand code 5, card.ts' });
    expect(expand.textContent?.trim()).toBe('Expand');
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    await user.click(expand);
    const collapse = await screen.findByRole('button', { name: 'Collapse code 5, card.ts' });
    expect(collapse).toBe(expand);
    expect(collapse.textContent?.trim()).toBe('Collapse');
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    expect(content.classList.contains('max-h-64')).toBe(false);
    expect(wrapper.hasAttribute('data-open')).toBe(true);
    expect(wrapper.querySelector('button[aria-hidden="true"]')).toBeNull();

    await user.click(collapse);
    await vi.waitFor(() => expect(content.classList.contains('max-h-64')).toBe(true));
  });

  it('expands from the strip over its last lines too, which a pointer reaches and nothing else does', async () => {
    localStorage.setItem(INSTALL_TYPE_KEY, 'manual');
    const { user } = await open();
    const strip = document.querySelector<HTMLElement>('[data-slot="collapsible"] > button[aria-hidden="true"]')!;
    expect([strip.textContent?.trim(), strip.tabIndex]).toEqual(['Expand', -1]);
    await user.click(strip);
    expect(await screen.findByRole('button', { name: 'Collapse code 5, card.ts' })).toBeTruthy();
  });
});

describe('a page with several blocks', () => {
  it('is agent-ready: an agent finds every control of every block by a name of its own', async ({ task }) => {
    localStorage.setItem(INSTALL_TYPE_KEY, 'manual');
    const { view } = await open();
    const ready = await checkAgentReady(bridge, view.fixture, 'docs code');
    const meta: AgentReadyMeta = {
      kind: 'K5',
      proof: false,
      summary:
        `K5 docs code: ${ready.entries} entries of the bridge, ${ready.probes} steps sent by label, one for each action an entry offers and each refused before it ran, ` +
        `${ready.natives} native interactive elements, and ${ready.claimed} other elements that act as a control. First render in jsdom of a page with two figures, three command blocks, ` +
        'two Command and Manual tab strips on Manual, one other tab strip, a collapsed source and a cut source. ' +
        (ready.failures.length ? `${ready.failures.length} failed.` : 'Every entry has a name that means it alone, and every one of those elements is a ui-sdk part.'),
      failures: ready.failures,
    };
    (task.meta as { t0?: AgentReadyMeta }).t0 = meta;
    expect(ready.failures, meta.summary).toEqual([]);
    expect(ready.natives).toBeGreaterThan(15);
  });

  it('lets an agent choose a package manager and expand a file by name', async () => {
    localStorage.setItem(INSTALL_TYPE_KEY, 'manual');
    const { view } = await open();
    const chosen = await bridge.agent.act({ steps: [{ ref: 'bun', action: 'press' }] });
    expect(chosen.ok).toBe(false);
    const expanded = await bridge.agent.act({ steps: [{ ref: 'Expand code 5, card.ts', action: 'press' }] });
    expect(expanded.ok, expanded.error?.message).toBe(true);
    await view.fixture.whenStable();
    expect(screen.getByRole('button', { name: 'Collapse code 5, card.ts' })).toBeTruthy();
  });
});
