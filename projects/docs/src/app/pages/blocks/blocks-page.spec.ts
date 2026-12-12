// The blocks page as a reader and an agent meet it: the hero's first button has a section to
// scroll to, each block is in a frame on its bare route, the viewport toggles and the tabs change
// what the viewer shows, and the code view lists the files the registry ships and shows the one chosen.
import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { routes } from '../../app.routes';
import { VIEWS, viewNames } from '../preview/views';
import { highlightedCode } from './block-code';
import { blockImports, entryTarget, fileTree, loadBlockFiles, readBlockSource, type ReadSource } from './block-files';
import { BLOCKS, installCommand } from './blocks';
import { BlocksPage } from './blocks-page';
import { scaled } from '../../../../../registry/testing/timeouts';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(60_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const readMeta = (name: string) =>
  (import(`../../../../../registry/src/blocks/${name}/${name}.meta.json`, { with: { loader: 'text' } }) as Promise<{ default: string }>).then(
    (module) => JSON.parse(module.default) as { description: string },
  );

describe('the list of blocks', () => {
  it('is the blocks the bare routes draw, in their order', () => {
    expect(BLOCKS.map((block) => block.name)).toEqual(viewNames.filter((name) => VIEWS[name].kind === 'block'));
  });

  it.each(BLOCKS)('describes $name as its registry item does', async ({ name, description }) => {
    expect(description).toBe((await readMeta(name)).description);
  }, LOAD_TIMEOUT_MS);

  it('prints the command that installs a block from this registry', () => {
    expect(installCommand('preview')).toMatch(/^npx shadcn@\d+\.\d+\.\d+ add @t0\/preview$/);
  });
});

describe('the files of a block', () => {
  const SOURCES: Readonly<Record<string, string>> = {
    'demo/index': `import { Component } from '@angular/core';\nimport { A } from './cards/a';\nimport { B } from "./cards/b";\nimport { Button } from '@/components/ui/button/button';`,
    'demo/cards/a': `import { shared } from '@/blocks/shared';\nimport { B } from './b';`,
    'demo/cards/b': `import { A } from './a';\nconst lazy = () => import('./c');`,
    'demo/cards/c': `export const c = 1;`,
    shared: `import { cn } from '@/lib/utils';`,
  };
  const read: ReadSource = async (path) => SOURCES[path] ?? Promise.reject(new Error(`no ${path}`));

  it('reads a neighbour and a shared block file from an import, and nothing else', () => {
    expect(blockImports('demo/cards/a', SOURCES['demo/cards/a'])).toEqual(['shared', 'demo/cards/b']);
    expect(blockImports('demo/index', SOURCES['demo/index'])).toEqual(['demo/cards/a', 'demo/cards/b']);
  });

  it('follows the imports from index.ts to every file once, also around a cycle', async () => {
    const files = await loadBlockFiles('demo', read);
    expect(files.map((file) => file.target)).toEqual([
      'components/demo/cards/a.ts',
      'components/demo/cards/b.ts',
      'components/demo/cards/c.ts',
      'components/demo/index.ts',
      'components/shared.ts',
    ]);
    expect(files.find((file) => file.target === entryTarget('demo'))?.text).toBe(SOURCES['demo/index']);
  });

  it('fails when a file an import names cannot be read', async () => {
    await expect(loadBlockFiles('demo', async (path) => (path === 'demo/cards/c' ? Promise.reject(new Error('gone')) : read(path)))).rejects.toThrow('gone');
  });

  it.each(BLOCKS.filter((block) => block.name.startsWith('preview')))(
    'reads the source of $name from the registry: its index, its cards and the shared context',
    async ({ name }) => {
      const files = await loadBlockFiles(name);
      const targets = files.map((file) => file.target);
      expect(targets).toContain(entryTarget(name));
      expect(targets).toContain('components/preview-context.ts');
      expect(targets.filter((target) => target.startsWith(`components/${name}/cards/`)).length).toBeGreaterThan(20);
      expect(targets.every((target) => target === 'components/preview-context.ts' || target.startsWith(`components/${name}/`))).toBe(true);
      for (const file of files) expect(file.text, file.target).toContain('import ');
      expect(await readBlockSource(`${name}/index`)).toContain(`selector: 't0-${name}'`);
    },
    LOAD_TIMEOUT_MS,
  );

  it('reads the source of dashboard-01 from the registry: its index, its data and its ten components', async () => {
    const targets = (await loadBlockFiles('dashboard-01')).map((file) => file.target);
    expect(targets).toEqual([
      'components/dashboard-01/components/app-sidebar.ts',
      'components/dashboard-01/components/chart-area-interactive.ts',
      'components/dashboard-01/components/data-table.ts',
      'components/dashboard-01/components/icons.ts',
      'components/dashboard-01/components/nav-documents.ts',
      'components/dashboard-01/components/nav-main.ts',
      'components/dashboard-01/components/nav-secondary.ts',
      'components/dashboard-01/components/nav-user.ts',
      'components/dashboard-01/components/section-cards.ts',
      'components/dashboard-01/components/site-header.ts',
      'components/dashboard-01/data.ts',
      'components/dashboard-01/index.ts',
    ]);
    expect(await readBlockSource('dashboard-01/index')).toContain("selector: 't0-dashboard-01'");
  }, LOAD_TIMEOUT_MS);

  it('draws the tree with the folders of each level before its files', () => {
    expect(fileTree(['components/demo/index.ts', 'components/shared.ts', 'components/demo/cards/b.ts', 'components/demo/cards/a.ts'])).toEqual([
      {
        name: 'components',
        children: [
          {
            name: 'demo',
            children: [
              {
                name: 'cards',
                children: [
                  { name: 'a.ts', path: 'components/demo/cards/a.ts' },
                  { name: 'b.ts', path: 'components/demo/cards/b.ts' },
                ],
              },
              { name: 'index.ts', path: 'components/demo/index.ts' },
            ],
          },
          { name: 'shared.ts', path: 'components/shared.ts' },
        ],
      },
    ]);
  });
});

describe('the code of a file', () => {
  it('is one line of escaped HTML for each line of text when there are no tokens', () => {
    expect(highlightedCode('const a = "<b>" && 1;\r\n\r\nend\n\n', null)).toEqual({
      lang: 'ts',
      text: 'const a = "<b>" && 1;\n\nend',
      lines: ['const a = &quot;&lt;b&gt;&quot; &amp;&amp; 1;', '', 'end'],
    });
  });

  it('wraps a token in a span that carries the color of both themes, and escapes what it holds', () => {
    const style = { '--shiki-light': '#D73A49', '--shiki-dark': '#F97583' };
    const code = highlightedCode('if (a < b)\n', [[{ content: 'if', style }, { content: ' ' }, { content: '(a < b)', style: { '--shiki-light': '"x"' } }], []]);
    expect(code.lines).toEqual([
      '<span style="--shiki-light:#D73A49;--shiki-dark:#F97583">if</span> <span style="--shiki-light:&quot;x&quot;">(a &lt; b)</span>',
    ]);
  });
});

describe('/blocks', () => {
  const written: string[] = [];

  it('is the page the site routes to', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/blocks');
    await harness.fixture.whenStable();
    expect(harness.fixture.nativeElement.querySelectorAll('docs-blocks-page docs-block-viewer').length).toBe(BLOCKS.length);
    expect(screen.getByRole('banner')).toBeTruthy();
  }, LOAD_TIMEOUT_MS);

  async function open() {
    // user-event puts its own clipboard on navigator, so this one goes on after it.
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value: string) => void written.push(value) },
    });
    written.length = 0;
    // The page alone, so an agent's snapshot holds its controls and not the site chrome's.
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'blocks', component: BlocksPage }])] });
    const harness = await RouterTestingHarness.create('/blocks');
    await harness.fixture.whenStable();
    const page: HTMLElement = harness.fixture.nativeElement;
    const viewer = (name: string) => within(page.querySelector<HTMLElement>(`docs-block-viewer#${name}`)!);
    return { harness, page, viewer, user };
  }

  it('gives the hero button its section, with the nav in it on the page it shows', async () => {
    const { page } = await open();
    expect(screen.getByRole('link', { name: 'Browse Blocks' }).getAttribute('href')).toBe('/blocks#blocks');
    const nav = within(page.querySelector<HTMLElement>('#blocks')!);
    const featured = nav.getByRole('link', { name: 'Featured' });
    expect(featured.getAttribute('href')).toBe('/blocks');
    expect(featured.getAttribute('aria-current')).toBe('page');
  }, LOAD_TIMEOUT_MS);

  it('shows each block in a frame on its bare route, with a link to the same route in a new tab', async () => {
    const { page, viewer } = await open();
    expect([...page.querySelectorAll('docs-block-viewer')].map((element) => element.id)).toEqual(BLOCKS.map((block) => block.name));
    for (const { name, description } of BLOCKS) {
      const frames = [...page.querySelectorAll<HTMLIFrameElement>(`#${name} iframe`)];
      expect(frames.map((frame) => frame.getAttribute('src'))).toEqual([`/view/${name}`, `/view/${name}`]);
      expect(frames.map((frame) => frame.getAttribute('loading'))).toEqual(['lazy', 'lazy']);
      // The second is the picture a narrow screen shows, which nobody operates.
      expect(frames.map((frame) => frame.hasAttribute('inert'))).toEqual([false, true]);
      const tab = viewer(name).getByRole('link', { name: `Open the ${name} block in New Tab` });
      expect(tab.getAttribute('href')).toBe(`/view/${name}`);
      expect(tab.getAttribute('target')).toBe('_blank');
      expect(viewer(name).getByRole('link', { name: description.replace(/\.$/, '') }).getAttribute('href')).toBe(`/blocks#${name}`);
    }
  }, LOAD_TIMEOUT_MS);

  it('makes the preview as wide as the chosen viewport, and marks that viewport alone', async () => {
    const { harness, viewer, user } = await open();
    const preview = viewer('preview');
    const toggle = (name: string, of = preview) => of.getByRole('button', { name: `${name} width for the preview block` });
    const pressed = () => ['Desktop', 'Tablet', 'Mobile'].filter((name) => toggle(name).getAttribute('aria-pressed') === 'true');
    const width = () => preview.getByRole('separator', { name: 'Resize the preview block' }).getAttribute('aria-valuenow');
    expect(pressed()).toEqual(['Desktop']);
    expect(width()).toBe('100');

    await user.click(toggle('Tablet'));
    await harness.fixture.whenStable();
    expect(pressed()).toEqual(['Tablet']);
    expect(width()).toBe('60');

    await user.click(toggle('Mobile'));
    await harness.fixture.whenStable();
    expect(pressed()).toEqual(['Mobile']);
    expect(width()).toBe('30');

    // The pressed viewport stays pressed, and the other block keeps its own width.
    await user.click(toggle('Mobile'));
    await harness.fixture.whenStable();
    expect(pressed()).toEqual(['Mobile']);
    expect(viewer('preview-02').getByRole('button', { name: 'Desktop width for the preview-02 block' }).getAttribute('aria-pressed')).toBe('true');
  }, LOAD_TIMEOUT_MS);

  it('lists the files in the code view, opens on index.ts, and shows the file that is chosen', async () => {
    const { harness, page, viewer, user } = await open();
    const host = page.querySelector<HTMLElement>('docs-block-viewer#preview')!;
    const preview = viewer('preview');
    expect(host.getAttribute('data-view')).toBe('preview');
    expect(host.querySelector('figcaption')).toBeNull();

    await user.click(preview.getByRole('tab', { name: 'Code' }));
    const invoice = await preview.findByRole('button', { name: 'invoice.ts' }, { timeout: LOAD_TIMEOUT_MS });
    expect(host.getAttribute('data-view')).toBe('code');
    for (const folder of ['components', 'preview', 'cards']) expect(preview.getByRole('button', { name: folder })).toBeTruthy();
    expect(preview.getByRole('button', { name: 'index.ts' }).hasAttribute('data-active')).toBe(true);
    expect(host.querySelector('figcaption')!.textContent).toContain('components/preview/index.ts');
    expect(host.querySelector('pre')!.textContent).toContain("selector: 't0-preview'");
    expect(preview.getByRole('button', { name: 'Copy components/preview/index.ts' })).toBeTruthy();

    await user.click(invoice);
    await harness.fixture.whenStable();
    expect(invoice.hasAttribute('data-active')).toBe(true);
    expect(preview.getByRole('button', { name: 'index.ts' }).hasAttribute('data-active')).toBe(false);
    expect(host.querySelector('figcaption')!.textContent).toContain('components/preview/cards/invoice.ts');
    const source = await readBlockSource('preview/cards/invoice');
    // An empty line is drawn as one space, so it keeps its height.
    const drawn = source.replace(/\n+$/, '').split('\n').map((line) => line || ' ');
    expect(host.querySelector('pre')!.textContent).toBe(drawn.join('\n'));

    await user.click(preview.getByRole('button', { name: 'Copy components/preview/cards/invoice.ts' }));
    await vi.waitFor(() => expect(written).toEqual([source]));

    // A viewport toggle goes back to the preview, and the files are still there on return.
    await user.click(preview.getByRole('button', { name: 'Tablet width for the preview block' }));
    await harness.fixture.whenStable();
    expect(host.getAttribute('data-view')).toBe('preview');
    await user.click(preview.getByRole('tab', { name: 'Code' }));
    await harness.fixture.whenStable();
    expect(host.querySelector('figcaption')!.textContent).toContain('components/preview/cards/invoice.ts');
  }, LOAD_TIMEOUT_MS);

  it('copies the command that installs the block', async () => {
    const { viewer, user } = await open();
    await user.click(viewer('preview-02').getByRole('button', { name: 'Copy the command that adds the preview-02 block' }));
    await vi.waitFor(() => expect(written).toEqual([installCommand('preview-02')]));
  }, LOAD_TIMEOUT_MS);

  it('lets an agent find every control by name, open the code of a block and choose a file', async () => {
    const { harness, page } = await open();
    const ready = await checkAgentReady(bridge, harness.fixture, 'blocks');
    expect(ready.failures).toEqual([]);

    const result = await bridge.agent.act({
      steps: [
        { ref: 'Viewport of the preview-02 block', action: 'setValue', args: [['60']] },
        { ref: 'View of the preview-02 block', action: 'setValue', args: ['Code'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    await harness.fixture.whenStable();
    const host = page.querySelector<HTMLElement>('docs-block-viewer#preview-02')!;
    expect(host.getAttribute('data-view')).toBe('code');
    expect(within(host).getByRole('separator', { name: 'Resize the preview-02 block' }).getAttribute('aria-valuenow')).toBe('60');

    await within(host).findByRole('button', { name: 'faq.ts' }, { timeout: LOAD_TIMEOUT_MS });
    const chosen = await bridge.agent.act({ steps: [{ ref: 'faq.ts', action: 'press' }] });
    expect(chosen.ok, chosen.error?.message).toBe(true);
    await harness.fixture.whenStable();
    expect(host.querySelector('figcaption')!.textContent).toContain('components/preview-02/cards/faq.ts');
  }, LOAD_TIMEOUT_MS);
});
