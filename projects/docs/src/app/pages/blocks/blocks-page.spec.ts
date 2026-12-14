// The blocks page as a reader and an agent meet it: the hero's first button has a section to
// scroll to, each block is in a frame on its bare route, the viewport toggles and the tabs change
// what the viewer shows, and the code view lists the files the registry ships and shows the one chosen.
import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { routes } from '../../app.routes';
import { VIEWS, viewNames } from '../preview/views';
import { highlightedCode } from './block-code';
import { blockImports, entryTarget, fileTree, loadBlockFiles, readBlockSource, type ReadSource } from './block-files';
import { BLOCKS, FEATURED_BLOCKS, blocksIn, featuredBlocks, findCategory, installCommand, type Block } from './blocks';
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

  it('features the blocks of upstream\'s FEATURED_BLOCKS that are ported, in its order', () => {
    expect(featuredBlocks().map((block) => block.name)).toEqual(FEATURED_BLOCKS.filter((name) => BLOCKS.some((block) => block.name === name)));
    expect(featuredBlocks().map((block) => block.name)).toEqual(expect.arrayContaining(['login-03', 'login-04']));
  });

  it('lists the blocks of a category under its slug', () => {
    expect(blocksIn('login').map((block) => block.name)).toEqual(['login-01', 'login-02', 'login-03', 'login-04', 'login-05']);
    expect(blocksIn('signup').map((block) => block.name)).toEqual(['signup-01', 'signup-02', 'signup-03', 'signup-04', 'signup-05']);
    expect(blocksIn('nothing')).toEqual([]);
  });

  it('lists each block of the registry\'s own under one category that has a link in the nav', () => {
    const own = BLOCKS.filter((block) => block.upstream === false);
    const listed = ({ categories }: Block) => categories.length === 1 && !!findCategory(categories[0]!);
    expect(own.filter((block) => !listed(block)).map(({ name }) => name)).toEqual([]);
  });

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

  const walls = BLOCKS.filter(({ name }) => name.startsWith('preview'));
  const sidebars = BLOCKS.filter(({ name }) => name.startsWith('sidebar-'));

  it.each(walls)('reads the source of $name from the registry: its index, its cards and the shared context', async ({ name }) => {
    const files = await loadBlockFiles(name);
    const targets = files.map((file) => file.target);
    expect(targets).toContain(entryTarget(name));
    expect(targets).toContain('components/preview-context.ts');
    expect(targets.filter((target) => target.startsWith(`components/${name}/cards/`)).length).toBeGreaterThan(20);
    expect(targets.every((target) => target === 'components/preview-context.ts' || target.startsWith(`components/${name}/`))).toBe(true);
    for (const file of files) expect(file.text, file.target).toContain('import ');
    expect(await readBlockSource(`${name}/index`)).toContain(`selector: 't0-${name}'`);
  }, LOAD_TIMEOUT_MS);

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

  it.each(sidebars)('reads the source of $name from the registry: its index and its own components', async ({ name }) => {
    const files = await loadBlockFiles(name);
    const targets = files.map((file) => file.target);
    expect(targets).toContain(entryTarget(name));
    expect(targets.every((target) => target.startsWith(`components/${name}/`))).toBe(true);
    expect(await readBlockSource(`${name}/index`)).toContain(`selector: 't0-${name}'`);
  }, LOAD_TIMEOUT_MS);

  it.each(BLOCKS.filter(({ name }) => /^(login|signup)-/.test(name)))('reads the source of $name: its page and its form', async ({ name }) => {
    const form = name.startsWith('login') ? 'login-form' : 'signup-form';
    const files = await loadBlockFiles(name);
    expect(files.map((file) => file.target)).toEqual([`components/${name}/components/${form}.ts`, entryTarget(name)]);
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
    expect(harness.fixture.nativeElement.querySelectorAll('docs-blocks-page docs-block-viewer').length).toBe(featuredBlocks().length);
    expect(screen.getByRole('banner')).toBeTruthy();
  }, LOAD_TIMEOUT_MS);

  it('routes /blocks/<category> to the same page, which lists that category and marks it in the nav', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
    const harness = await RouterTestingHarness.create('/blocks/signup');
    await harness.fixture.whenStable();
    const page: HTMLElement = harness.fixture.nativeElement;
    expect([...page.querySelectorAll('docs-block-viewer')].map((element) => element.id)).toEqual(blocksIn('signup').map((block) => block.name));
    const nav = within(page.querySelector<HTMLElement>('#blocks')!);
    expect(nav.getByRole('link', { name: 'Signup blocks' }).getAttribute('aria-current')).toBe('page');
    expect(nav.getByRole('link', { name: 'Featured blocks' }).getAttribute('aria-current')).toBeNull();
    expect(within(page).queryByRole('link', { name: 'Browse more blocks' })).toBeNull();
    expect(document.title).toBe('Signup Blocks · t0-ui');
  }, LOAD_TIMEOUT_MS);

  // The window is under lg unless a test opens the page in a wide one: the matchMedia of testing/jsdom.ts matches nothing.
  const media = window.matchMedia;
  let resizeTo = (_: 'wide' | 'narrow'): void => {};
  afterEach(() => (window.matchMedia = media));
  const inWideWindow = () => {
    let wide = true;
    const changed = new Set<() => void>();
    window.matchMedia = (query) =>
      ({
        ...media(query),
        get matches() {
          return wide && query === '(min-width: 64rem)';
        },
        addEventListener: (_: string, listener: () => void) => changed.add(listener),
        removeEventListener: (_: string, listener: () => void) => changed.delete(listener),
      }) as unknown as MediaQueryList;
    resizeTo = (size) => {
      wide = size === 'wide';
      changed.forEach((listener) => listener());
    };
  };

  async function open() {
    // user-event puts its own clipboard on navigator, so this one goes on after it.
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value: string) => void written.push(value) },
    });
    written.length = 0;
    // The page alone, so an agent's snapshot holds its controls and not the site chrome's.
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'blocks', component: BlocksPage },
          { path: 'blocks/:category', component: BlocksPage },
        ], withComponentInputBinding()),
      ],
    });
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
    expect(nav.getAllByRole('link').map((link) => [link.textContent!.replace(/\s+/g, ' ').trim(), link.getAttribute('href')])).toEqual([
      ['Featured blocks', '/blocks'],
      ['Sidebar blocks', '/blocks/sidebar'],
      ['Login blocks', '/blocks/login'],
      ['Signup blocks', '/blocks/signup'],
      ['Application blocks', '/blocks/application'],
      ['Marketing blocks', '/blocks/marketing'],
      ['Chart blocks', '/blocks/charts'],
      ['Navigation blocks', '/blocks/navigation'],
      ['AI blocks', '/blocks/ai'],
      ['Browse all blocks', '/blocks/sidebar'],
    ]);
    expect(nav.getByRole('link', { name: 'Featured blocks' }).getAttribute('aria-current')).toBe('page');
    expect(nav.getByRole('link', { name: 'Login blocks' }).getAttribute('aria-current')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Open in v0' })).toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('shows the featured blocks, then a link to more', async () => {
    const { page } = await open();
    expect([...page.querySelectorAll('docs-block-viewer')].map((element) => element.id)).toEqual(featuredBlocks().map((block) => block.name));
    expect(within(page).getByRole('link', { name: 'Browse more blocks' }).getAttribute('href')).toBe('/blocks/sidebar');
  }, LOAD_TIMEOUT_MS);

  it('loads each block in the one frame that the window shows', async () => {
    inWideWindow();
    const { harness, page } = await open();
    await harness.navigateByUrl('/blocks/application');
    await harness.fixture.whenStable();
    const frames = (place: string) => [...page.querySelectorAll(`[data-slot=block-viewer-${place}] iframe`)].map((frame) => frame.getAttribute('src'));
    const names = blocksIn('application').map(({ name }) => name);
    const loaded = names.map((name) => `/view/${name}`);
    const empty = names.map(() => null);
    expect([frames('view'), frames('mobile')]).toEqual([loaded, empty]);
    resizeTo('narrow');
    await harness.fixture.whenStable();
    expect([frames('view'), frames('mobile')]).toEqual([empty, loaded]);
    resizeTo('wide');
    await harness.fixture.whenStable();
    expect([frames('view'), frames('mobile')]).toEqual([loaded, empty]);
  }, LOAD_TIMEOUT_MS);

  it('scrolls the nav, and not the page, to the category it lists when the link is out of view', async () => {
    const boxes = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.matches('a[href="/blocks/navigation"]')) return new DOMRect(700, 0, 120, 28);
      if (this.matches('docs-blocks-nav a')) return new DOMRect(200, 0, 80, 28);
      return this.matches('nav section') ? new DOMRect(20, 0, 350, 28) : new DOMRect();
    });
    const scrolled: [Element, unknown][] = [];
    const scrollBy = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollBy');
    Element.prototype.scrollBy = function (this: Element, options: unknown) {
      scrolled.push([this, options]);
    } as Element['scrollBy'];
    try {
      const { harness, page } = await open();
      await harness.navigateByUrl('/blocks/login');
      await harness.fixture.whenStable();
      expect(scrolled).toEqual([]);
      await harness.navigateByUrl('/blocks/navigation');
      await harness.fixture.whenStable();
      expect(scrolled).toEqual([[page.querySelector('docs-blocks-nav section'), { left: 565 }]]);
    } finally {
      boxes.mockRestore();
      if (scrollBy) Object.defineProperty(Element.prototype, 'scrollBy', scrollBy);
      else delete (Element.prototype as Partial<Element>).scrollBy;
    }
  }, LOAD_TIMEOUT_MS);

  it('shows each block in a frame on its bare route, with a link to the same route in a new tab', async () => {
    inWideWindow();
    const { page, viewer } = await open();
    for (const { name, description } of featuredBlocks()) {
      // One frame: under lg a featured block is a stored picture.
      const frames = [...page.querySelectorAll<HTMLIFrameElement>(`#${name} iframe`)];
      expect(frames.map((frame) => frame.getAttribute('src'))).toEqual([`/view/${name}`]);
      expect(frames.map((frame) => frame.getAttribute('loading'))).toEqual(['lazy']);
      expect(frames.map((frame) => frame.hasAttribute('inert'))).toEqual([false]);
      const tab = viewer(name).getByRole('link', { name: `Open the ${name} block in New Tab` });
      expect(tab.getAttribute('href')).toBe(`/view/${name}`);
      expect(tab.getAttribute('target')).toBe('_blank');
      expect(viewer(name).getByRole('link', { name: description.replace(/\.$/, '') }).getAttribute('href')).toBe(`/blocks#${name}`);
    }
  }, LOAD_TIMEOUT_MS);

  it('shows under lg a stored picture of the block for each color scheme, where upstream has one', async () => {
    const { page } = await open();
    for (const { name } of featuredBlocks()) {
      const mobile = page.querySelector(`#${name} [data-slot=block-viewer-mobile]`)!;
      expect(mobile.classList.contains('lg:hidden')).toBe(true);
      const images = [...mobile.querySelectorAll('img')];
      expect(images.map((image) => ['src', 'alt', 'width', 'height', 'loading'].map((attribute) => image.getAttribute(attribute)))).toEqual([
        [`/images/blocks/${name}-light.png`, name, '1440', '900', 'lazy'],
        [`/images/blocks/${name}-dark.png`, name, '1440', '900', 'lazy'],
      ]);
      expect(images.map((image) => [image.classList.contains('dark:hidden'), image.classList.contains('hidden') && image.classList.contains('dark:block')])).toEqual([
        [true, false],
        [false, true],
      ]);
      expect(mobile.querySelector('iframe')).toBeNull();
    }
  }, LOAD_TIMEOUT_MS);

  it('shows under lg the block itself, scaled and inert, where upstream has no picture', async () => {
    const { harness, page } = await open();
    await harness.navigateByUrl('/blocks/signup');
    await harness.fixture.whenStable();
    const unpictured = blocksIn('signup');
    expect(unpictured.map((block) => block.picture ?? false)).toEqual(unpictured.map(() => false));
    for (const { name } of unpictured) {
      const mobile = page.querySelector(`#${name} [data-slot=block-viewer-mobile]`)!;
      expect(mobile.querySelector('img')).toBeNull();
      const frame = mobile.querySelector('iframe')!;
      expect([frame.getAttribute('src'), frame.getAttribute('loading'), frame.hasAttribute('inert')]).toEqual([`/view/${name}`, 'lazy', true]);
    }
  }, LOAD_TIMEOUT_MS);

  it('makes the preview as wide as the chosen viewport, and marks that viewport alone', async () => {
    const { harness, viewer, user } = await open();
    const preview = viewer('login-03');
    const toggle = (name: string, of = preview) => of.getByRole('button', { name: `${name} width for the login-03 block` });
    const pressed = () => ['Desktop', 'Tablet', 'Mobile'].filter((name) => toggle(name).getAttribute('aria-pressed') === 'true');
    const width = () => preview.getByRole('separator', { name: 'Resize the login-03 block' }).getAttribute('aria-valuenow');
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
    expect(viewer('login-04').getByRole('button', { name: 'Desktop width for the login-04 block' }).getAttribute('aria-pressed')).toBe('true');
  }, LOAD_TIMEOUT_MS);

  it('lists the files in the code view, opens on index.ts, and shows the file that is chosen', async () => {
    const { harness, page, viewer, user } = await open();
    const host = page.querySelector<HTMLElement>('docs-block-viewer#login-03')!;
    const preview = viewer('login-03');
    expect(host.getAttribute('data-view')).toBe('preview');
    expect(host.querySelector('figcaption')).toBeNull();

    await user.click(preview.getByRole('tab', { name: 'Code' }));
    const loginForm = await preview.findByRole('button', { name: 'login-form.ts' }, { timeout: LOAD_TIMEOUT_MS });
    expect(host.getAttribute('data-view')).toBe('code');
    expect(preview.getAllByRole('button', { name: 'components' })).toHaveLength(2);
    expect(preview.getByRole('button', { name: 'login-03' })).toBeTruthy();
    expect(preview.getByRole('button', { name: 'index.ts' }).hasAttribute('data-active')).toBe(true);
    expect(host.querySelector('figcaption')!.textContent).toContain('components/login-03/index.ts');
    expect(host.querySelector('pre')!.textContent).toContain("selector: 't0-login-03'");
    expect(preview.getByRole('button', { name: 'Copy components/login-03/index.ts' })).toBeTruthy();

    await user.click(loginForm);
    await harness.fixture.whenStable();
    expect(loginForm.hasAttribute('data-active')).toBe(true);
    expect(preview.getByRole('button', { name: 'index.ts' }).hasAttribute('data-active')).toBe(false);
    expect(host.querySelector('figcaption')!.textContent).toContain('components/login-03/components/login-form.ts');
    const source = await readBlockSource('login-03/components/login-form');
    // An empty line is drawn as one space, so it keeps its height.
    const drawn = source.replace(/\n+$/, '').split('\n').map((line) => line || ' ');
    expect(host.querySelector('pre')!.textContent).toBe(drawn.join('\n'));

    await user.click(preview.getByRole('button', { name: 'Copy components/login-03/components/login-form.ts' }));
    await vi.waitFor(() => expect(written).toEqual([source]));

    // A viewport toggle goes back to the preview, and the files are still there on return.
    await user.click(preview.getByRole('button', { name: 'Tablet width for the login-03 block' }));
    await harness.fixture.whenStable();
    expect(host.getAttribute('data-view')).toBe('preview');
    await user.click(preview.getByRole('tab', { name: 'Code' }));
    await harness.fixture.whenStable();
    expect(host.querySelector('figcaption')!.textContent).toContain('components/login-03/components/login-form.ts');
  }, LOAD_TIMEOUT_MS);

  it('copies the command that installs the block', async () => {
    const { viewer, user } = await open();
    await user.click(viewer('login-04').getByRole('button', { name: 'Copy the command that adds the login-04 block' }));
    await vi.waitFor(() => expect(written).toEqual([installCommand('login-04')]));
  }, LOAD_TIMEOUT_MS);

  it('lets an agent find every control by name, open the code of a block and choose a file', async () => {
    const { harness, page } = await open();
    const ready = await checkAgentReady(bridge, harness.fixture, 'blocks');
    expect(ready.failures).toEqual([]);

    const result = await bridge.agent.act({
      steps: [
        { ref: 'Viewport of the login-04 block', action: 'setValue', args: [['60']] },
        { ref: 'View of the login-04 block', action: 'setValue', args: ['Code'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    await harness.fixture.whenStable();
    const host = page.querySelector<HTMLElement>('docs-block-viewer#login-04')!;
    expect(host.getAttribute('data-view')).toBe('code');
    expect(within(host).getByRole('separator', { name: 'Resize the login-04 block' }).getAttribute('aria-valuenow')).toBe('60');

    await within(host).findByRole('button', { name: 'login-form.ts' }, { timeout: LOAD_TIMEOUT_MS });
    const chosen = await bridge.agent.act({ steps: [{ ref: 'login-form.ts', action: 'press' }] });
    expect(chosen.ok, chosen.error?.message).toBe(true);
    await harness.fixture.whenStable();
    expect(host.querySelector('figcaption')!.textContent).toContain('components/login-04/components/login-form.ts');
  }, LOAD_TIMEOUT_MS);
});
