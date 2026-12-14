// The variant demos of the trace page, as a reader sees and uses them: each line with its title and status,
// the rows that expand, the links, the dialog and sheets their lines open, the two recorded streams, and each
// demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TraceCollapsibleDemo } from './collapsible-demo';
import { TraceCommitDemo } from './commit-demo';
import { TraceDescriptionDemo } from './description-demo';
import { TraceDialogDemo } from './dialog-demo';
import { TraceGroupDemo } from './group-demo';
import { TraceLinkDemo } from './link-demo';
import { TraceOpenDemo } from './open-demo';
import { TraceSheetDemo } from './sheet-demo';
import { TraceSourcesDemo } from './sources-demo';
import { TraceStaggerDemo } from './stagger-demo';
import { TraceStaticDemo } from './static-demo';
import { TraceStatusDemo } from './status-demo';
import { TraceStepsDemo } from './steps-demo';
import { TraceThinkingDemo } from './thinking-demo';
import { TraceToolCallsDemo } from './tool-calls-demo';
import { TraceTurnDemo } from './turn-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the title and status of every line it draws first, in order (a closed row's detail is not drawn),
// and whether it has a control an agent can use.
type Line = readonly [title: string, status?: string];
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, lines: readonly Line[], usable: boolean])[] = [
  ['trace-static', TraceStaticDemo, [['Created branch fix/frozen-lockfile']], false],
  [
    'trace-status',
    TraceStatusDemo,
    [['Ran pnpm install'], ['Failed to run pnpm lint', 'error'], ['Running pnpm build', 'running'], ['Run pnpm test', 'pending']],
    false,
  ],
  [
    'trace-description',
    TraceDescriptionDemo,
    [['Edited components/settings/notification-preferences-form.tsx'], ['Ran pnpm test'], ['Searched for useChat']],
    false,
  ],
  ['trace-collapsible', TraceCollapsibleDemo, [['Ran node --version']], true],
  ['trace-open', TraceOpenDemo, [['Ran node --version'], ['Ran pnpm --version']], true],
  ['trace-link', TraceLinkDemo, [['Read apps/v4/lib/docs.ts'], ['Install Astro | docs.astro.build (opens in a new tab)']], true],
  ['trace-dialog', TraceDialogDemo, [['Searched the web for cache keys']], true],
  ['trace-sheet', TraceSheetDemo, [['Explored 4 files']], true],
  ['trace-group', TraceGroupDemo, [['Searched for minimumReleaseAge'], ['Read pnpm-workspace.yaml'], ['Ran pnpm install']], false],
  [
    'trace-sources',
    TraceSourcesDemo,
    [
      ['Used 3 sources'],
      ['Install Astro | docs.astro.build (opens in a new tab)'],
      ['create-astro | npmjs.com (opens in a new tab)'],
      ['Settings: minimumReleaseAge | pnpm.io (opens in a new tab)'],
    ],
    true,
  ],
  [
    'trace-steps',
    TraceStepsDemo,
    [
      ['Looking into the slow deploy', 'running'],
      ['Searched for the checkout build log'],
      ['Read the last twelve deploys'],
      ['Searching for the cache key', 'running'],
    ],
    true,
  ],
  [
    'trace-commit',
    TraceCommitDemo,
    [['Committed a1b2c3: Fix the login redirect'], ['Edited app/login/page.tsx'], ['Added lib/auth/redirect.ts']],
    true,
  ],
  [
    'trace-turn',
    TraceTurnDemo,
    [
      ['Worked for 2m 4s, 1 command failed', 'error'],
      ['Thought'],
      ['Ran 2 commands, 1 failed', 'error'],
      ['Ran node --version'],
      ['Failed to run pnpm --version', 'error'],
      ['Read apps/v4/lib/docs.ts'],
    ],
    true,
  ],
  ['trace-thinking', TraceThinkingDemo, [], true],
  ['trace-tool-calls', TraceToolCallsDemo, [], true],
  [
    'trace-stagger',
    TraceStaggerDemo,
    [
      ['Fixing the login redirect', 'running'],
      ['Searched for the redirect'],
      ['Read lib/auth/redirect.ts'],
      ['Editing app/login/page.tsx', 'running'],
    ],
    true,
  ],
];

const linesOf = (container: Element): Line[] =>
  [...container.querySelectorAll<HTMLElement>('[data-slot=trace-line]')].map((line) => {
    const title = line.querySelector('[data-slot=trace-title]')!.textContent!.trim();
    const status = line.getAttribute('data-status');
    return status ? [title, status] : [title];
  });

const trigger = (name: string) => screen.getByRole('button', { name });

describe('trace variant demos', () => {
  it.each(DEMOS)('%s draws its lines with their titles and statuses', async (_key, demo, lines) => {
    const { container } = await render(demo);
    expect(linesOf(container)).toEqual(lines);
    for (const icon of container.querySelectorAll('[data-slot=trace-icon]')) expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _lines, usable) => {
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

  it('puts the description after the title of each description line', async () => {
    const { container } = await render(TraceDescriptionDemo);
    const descriptions = [...container.querySelectorAll('[data-slot=trace-description]')].map((element) => element.textContent!.trim());
    expect(descriptions).toEqual(['+48 −12', '14s', '8 results']);
  });

  it('opens the collapsible row to show the node output, and closes it again', async () => {
    const user = userEvent.setup();
    await render(TraceCollapsibleDemo);
    expect(trigger('Ran node --version').getAttribute('aria-expanded')).toBe('false');
    const panel = () => document.querySelector('[data-slot=collapsible-panel]')!;
    expect(panel().hasAttribute('hidden')).toBe(true);
    await user.click(trigger('Ran node --version'));
    expect(trigger('Ran node --version').getAttribute('aria-expanded')).toBe('true');
    expect(panel().hasAttribute('hidden')).toBe(false);
    expect(panel().textContent).toContain('v24.18.0');
    await user.click(trigger('Ran node --version'));
    expect(trigger('Ran node --version').getAttribute('aria-expanded')).toBe('false');
  });

  it('starts the first row open and drives the second from the button, which follows a click on the row', async () => {
    const user = userEvent.setup();
    await render(TraceOpenDemo);
    expect(trigger('Ran node --version').getAttribute('aria-expanded')).toBe('true');
    expect(trigger('Ran pnpm --version').getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger('Show the pnpm output'));
    expect(trigger('Ran pnpm --version').getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/10\.33\.4/)).toBeTruthy();
    await user.click(trigger('Ran pnpm --version'));
    expect(trigger('Ran pnpm --version').getAttribute('aria-expanded')).toBe('false');
    expect(trigger('Show the pnpm output')).toBeTruthy();
  });

  it('draws each link line as a real link, and opens the external one in a new tab', async () => {
    await render(TraceLinkDemo);
    expect(screen.getByRole('link', { name: 'Read apps/v4/lib/docs.ts' }).getAttribute('href')).toBe('#link');
    const external = screen.getByRole('link', { name: /^Install Astro \| docs\.astro\.build ?\(opens in a new tab\)$/ });
    expect(external.getAttribute('target')).toBe('_blank');
    expect(external.getAttribute('rel')).toBe('noreferrer');
  });

  it('opens the dialog from its line with the three results, and Escape gives focus back to the line', async () => {
    const user = userEvent.setup();
    await render(TraceDialogDemo);
    const line = trigger('Searched the web for cache keys');
    await user.click(line);
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Searched the web for cache keys' });
    expect(within(dialog).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://nextjs.org/docs/app/guides/caching',
      'https://nextjs.org/docs/app/api-reference/components/image',
      'https://vercel.com/docs/deploy-hooks',
    ]);
    await user.keyboard('{Escape}');
    await settle();
    expect(line.hasAttribute('data-closed')).toBe(true);
    expect(document.activeElement).toBe(line);
  });

  it('opens the sheet from its line with the four files it explored', async () => {
    const user = userEvent.setup();
    await render(TraceSheetDemo);
    await user.click(trigger('Explored 4 files'));
    await settle();
    const sheet = screen.getByRole('dialog', { name: 'Explored 4 files' });
    expect(within(sheet).getAllByRole('listitem').map((item) => item.textContent!.trim())).toEqual([
      'apps/v4/lib/docs.ts',
      'apps/v4/lib/components.ts',
      'apps/v4/next.config.mjs',
      'apps/v4/package.json',
    ]);
  });

  it('opens the diff of a committed file in a sheet, with its added and removed lines marked', async () => {
    const user = userEvent.setup();
    await render(TraceCommitDemo);
    // The description is part of the name, as in shadcn: "Edited app/login/page.tsx +2 −2".
    await user.click(screen.getByRole('button', { name: /^Edited app\/login\/page\.tsx/ }));
    await settle();
    const sheet = screen.getByRole('dialog', { name: 'app/login/page.tsx' });
    const lines = [...sheet.querySelectorAll('[data-slot=code-block-line]')];
    expect(lines).toHaveLength(10);
    expect(lines[0].textContent).toMatch(/^@@ -14,7 \+14,7 @@/);
    expect(lines[0].classList).toContain('text-muted-foreground');
    expect(lines.map((line) => line.getAttribute('data-variant'))).toEqual([
      'default',
      'default',
      'default',
      'default',
      'removed',
      'removed',
      'added',
      'added',
      'default',
      'default',
    ]);
    expect(lines[6].textContent!.trim()).toBe('const redirectTo = safeRedirect(next)');
  });

  it('keeps the nested rows of the chain of thought mounted when the summary closes', async () => {
    const user = userEvent.setup();
    const { container } = await render(TraceStepsDemo);
    await user.click(trigger('Searched for the checkout build log'));
    expect(within(container).getAllByText(/\.com$/).map((badge) => badge.textContent)).toEqual(['vercel.com', 'github.com']);
    await user.click(trigger('Looking into the slow deploy'));
    await user.click(trigger('Looking into the slow deploy'));
    expect(trigger('Searched for the checkout build log').getAttribute('aria-expanded')).toBe('true');
  });

  it('shows the failed command of the whole turn in a destructive code block', async () => {
    const user = userEvent.setup();
    const { container } = await render(TraceTurnDemo);
    await user.click(trigger('Failed to run pnpm --version'));
    const block = container.querySelector('[data-slot=code-block][data-variant=destructive]');
    expect(block?.textContent).toContain('command not found: pnpm');
    expect(screen.getByText('Node is installed and pnpm is not. Reading the docs config.')).toBeTruthy();
  });

  it('adds a step to the staggered list with each press, with a pulse on the one that runs', async () => {
    const user = userEvent.setup();
    const { container } = await render(TraceStaggerDemo);
    // The steps are in the panel, so the first press opens it and adds nothing.
    expect(trigger('Fixing the login redirect').getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger('Show the steps'));
    expect(trigger('Fixing the login redirect').getAttribute('aria-expanded')).toBe('true');
    expect(linesOf(container).slice(1)).toEqual([
      ['Searched for the redirect'],
      ['Read lib/auth/redirect.ts'],
      ['Editing app/login/page.tsx', 'running'],
    ]);
    expect(container.querySelector('[data-slot=trace]')!.hasAttribute('data-stagger')).toBe(true);
    expect(container.querySelectorAll('[data-status=running] > [data-slot=trace-icon][data-pulse]')).toHaveLength(1);

    const first = container.querySelector('[data-slot=trace] > span');
    for (const line of ['Running pnpm test', 'Committing the change']) {
      await user.click(trigger('Next step'));
      expect(linesOf(container).at(-1)).toEqual([line, 'running']);
    }
    // The rows stay the same elements, so only the new one comes in.
    expect(container.querySelector('[data-slot=trace] > span')).toBe(first);
    await user.click(trigger('Next step'));
    expect(linesOf(container)[0]).toEqual(['Fixed the login redirect']);
    expect(linesOf(container).some(([, status]) => status === 'running')).toBe(false);
    await user.click(trigger('Start again'));
    expect(linesOf(container)).toHaveLength(4);
  });

  describe('recorded streams', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    async function play(demo: Type<unknown>) {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const view = await render(demo);
      await user.click(trigger('Send message'));
      return { user, view };
    }

    it('streams the reasoning open with a running title, then closes it as Thought and answers', async () => {
      const { user, view } = await play(TraceThinkingDemo);
      expect(screen.queryByRole('button', { name: 'Send message' })).toBeNull();
      expect(screen.getByText('Why is the checkout deploy so slow?')).toBeTruthy();
      expect(linesOf(view.container)).toEqual([['Thinking', 'running']]);

      await vi.advanceTimersByTimeAsync(500);
      view.fixture.detectChanges();
      expect(trigger('Thinking').getAttribute('aria-expanded')).toBe('true');
      expect(linesOf(view.container)).toEqual([['Thinking', 'running']]);

      await vi.advanceTimersByTimeAsync(5000);
      view.fixture.detectChanges();
      expect(trigger('Thought').getAttribute('aria-expanded')).toBe('false');
      expect(screen.getByText(/^Image optimization is the bottleneck\./)).toBeTruthy();

      await user.click(trigger('Reset'));
      expect(linesOf(view.container)).toEqual([]);
      expect(trigger('Send message')).toBeTruthy();
    });

    it('runs each tool call as a running line, then a row that holds its output or its error, and answers', async () => {
      const { user, view } = await play(TraceToolCallsDemo);
      await vi.advanceTimersByTimeAsync(100);
      view.fixture.detectChanges();
      expect(linesOf(view.container)).toEqual([['Running node --version', 'running']]);

      await vi.advanceTimersByTimeAsync(5000);
      view.fixture.detectChanges();
      expect(linesOf(view.container)).toEqual([['Ran node --version'], ['Ran npm --version'], ['Failed to run pnpm --version', 'error']]);
      expect(screen.getByText('Node 24 and npm 11 are installed. pnpm is not.')).toBeTruthy();

      await user.click(trigger('Failed to run pnpm --version'));
      expect(screen.getByText('command not found: pnpm')).toBeTruthy();
      await user.click(trigger('Reset'));
      expect(linesOf(view.container)).toEqual([]);
    });
  });
});
