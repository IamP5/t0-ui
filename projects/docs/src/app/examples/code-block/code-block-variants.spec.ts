// The variant demos of the code block page, as a reader sees them: the blocks each draws, the
// controls by role and name, what pressing each does, and each usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CodeBlockActionsDemo } from './actions-demo';
import { CodeBlockAnsiDemo } from './ansi-demo';
import { CodeBlockBasicDemo } from './basic-demo';
import { CodeBlockChatDemo } from './chat-demo';
import { CodeBlockDestructiveDemo } from './destructive-demo';
import { CodeBlockDiffDemo } from './diff-demo';
import { CodeBlockFloatingActionsDemo } from './floating-actions-demo';
import { CodeBlockHeaderDemo } from './header-demo';
import { CodeBlockHeightDemo } from './height-demo';
import { CodeBlockHighlightedLinesDemo } from './highlighted-lines-demo';
import { CodeBlockHighlightingDemo } from './highlighting-demo';
import { CodeBlockLanguagesDemo } from './languages-demo';
import { CodeBlockLineNumbersDemo } from './line-numbers-demo';
import { CodeBlockRtlDemo } from './rtl-demo';
import { CodeBlockShowMoreDemo } from './show-more-demo';
import { CodeBlockShowMoreScrollDemo } from './show-more-scroll-demo';
import { CodeBlockSizeDemo } from './size-demo';
import { CodeBlockStartLineDemo } from './start-line-demo';
import { CodeBlockStreamingDemo } from './streaming-demo';
import { CodeBlockTabsDemo } from './tabs-demo';
import { CodeBlockTraceDemo } from './trace-demo';
import { CodeBlockTypesetDemo } from './typeset-demo';
import { CodeBlockWrapDemo } from './wrap-demo';
import { scaled } from '../../../../../registry/testing/timeouts';

// Each demo, the number of code blocks it draws, and the name of every button in it, in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, blocks: number, buttons: readonly string[]])[] = [
  ['code-block-basic', CodeBlockBasicDemo, 1, []],
  ['code-block-header', CodeBlockHeaderDemo, 1, ['Copy']],
  ['code-block-actions', CodeBlockActionsDemo, 1, ['Wrap lines', 'Download', 'Copy']],
  ['code-block-floating-actions', CodeBlockFloatingActionsDemo, 1, ['Copy']],
  ['code-block-line-numbers', CodeBlockLineNumbersDemo, 1, []],
  ['code-block-start-line', CodeBlockStartLineDemo, 1, []],
  ['code-block-wrap', CodeBlockWrapDemo, 2, []],
  ['code-block-highlighted-lines', CodeBlockHighlightedLinesDemo, 1, []],
  ['code-block-diff', CodeBlockDiffDemo, 1, ['Copy']],
  ['code-block-height', CodeBlockHeightDemo, 1, ['Copy']],
  ['code-block-show-more', CodeBlockShowMoreDemo, 1, ['Copy', 'Show more']],
  ['code-block-show-more-scroll', CodeBlockShowMoreScrollDemo, 1, ['Copy', 'Show more']],
  ['code-block-size', CodeBlockSizeDemo, 2, ['Copy the default output', 'Copy the small output']],
  ['code-block-destructive', CodeBlockDestructiveDemo, 1, ['Copy']],
  ['code-block-trace', CodeBlockTraceDemo, 2, ['Ran node --version', 'Failed to run pnpm dev']],
  [
    'code-block-tabs',
    CodeBlockTabsDemo,
    3,
    ['route.ts', 'chat.tsx', '.env.local', 'Copy the route handler', 'Copy the chat component', 'Copy the environment file'],
  ],
  ['code-block-chat', CodeBlockChatDemo, 1, ['Copy']],
  ['code-block-typeset', CodeBlockTypesetDemo, 1, ['Copy']],
  ['code-block-rtl', CodeBlockRtlDemo, 1, ['Copy']],
  ['code-block-highlighting', CodeBlockHighlightingDemo, 1, []],
  ['code-block-languages', CodeBlockLanguagesDemo, 3, []],
  ['code-block-ansi', CodeBlockAnsiDemo, 1, ['Copy']],
  [
    'code-block-streaming',
    CodeBlockStreamingDemo,
    5,
    ['Copy hooks/use-debounce.ts', 'Copy components/search.tsx', 'Copy app/api/chat/route.ts', 'Copy .env.local', 'Replay'],
  ],
];

const nameOf = (button: HTMLElement) => button.getAttribute('aria-label') ?? button.textContent!.replace(/\s+/g, ' ').trim();
const content = (root: Element) => root.querySelector<HTMLElement>('[data-slot=code-block-content]')!;
const lineVariants = (root: Element) =>
  [...root.querySelectorAll('[data-slot=code-block-line]')].map((line) => line.getAttribute('data-variant'));

describe('code block variant demos', () => {
  it.each(DEMOS)('%s draws its blocks and buttons', async (_key, demo, blocks, buttons) => {
    const { container } = await render(demo);
    expect(container.querySelectorAll('[data-slot=code-block]')).toHaveLength(blocks);
    expect([...container.querySelectorAll<HTMLElement>('button')].map(nameOf)).toEqual(buttons);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _blocks, buttons) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThanOrEqual(buttons.length ? 1 : 0);
    } finally {
      fixture.destroy();
    }
  });

  it('copies the command of the header demo and names the button Copied', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      const { fixture } = await render(CodeBlockHeaderDemo);
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
      await fixture.whenStable();
      expect(writeText).toHaveBeenCalledWith('pnpm add ai @ai-sdk/react zod');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy());
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('wraps the lines of the actions demo until the toggle is pressed', async () => {
    const { container, fixture } = await render(CodeBlockActionsDemo);
    const toggle = screen.getByRole('button', { name: 'Wrap lines' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(content(container).hasAttribute('data-wrap')).toBe(true);
    fireEvent.click(toggle);
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(content(container).hasAttribute('data-wrap')).toBe(false);
  });

  it('floats the actions of the floating demo inside the block, with no header', async () => {
    const { container } = await render(CodeBlockFloatingActionsDemo);
    const actions = container.querySelector('[data-slot=code-block-actions]')!;
    expect(actions.parentElement!.getAttribute('data-slot')).toBe('code-block');
    expect(container.querySelector('[data-slot=code-block-header]')).toBeNull();
  });

  it('numbers the eight lines of the line numbers demo', async () => {
    const { container } = await render(CodeBlockLineNumbersDemo);
    expect(content(container).hasAttribute('data-numbered')).toBe(true);
    expect(container.querySelectorAll('[data-slot=code-block-line]')).toHaveLength(8);
  });

  it('numbers the start line demo from line 995', async () => {
    const { container } = await render(CodeBlockStartLineDemo);
    expect(content(container).style.counterReset).toBe('line 994');
  });

  it('wraps only the second block of the wrap demo', async () => {
    const { container } = await render(CodeBlockWrapDemo);
    const contents = [...container.querySelectorAll('[data-slot=code-block-content]')];
    expect(contents.map((element) => element.hasAttribute('data-wrap'))).toEqual([false, true]);
  });

  it('marks the third and fourth lines of the highlighted lines demo', async () => {
    const { container } = await render(CodeBlockHighlightedLinesDemo);
    expect(lineVariants(container)).toEqual(['default', 'default', 'highlighted', 'highlighted', 'default', 'default', 'default', 'default', 'default']);
  });

  it('marks the removed and added lines of the diff demo, without their markers in the text', async () => {
    const { container } = await render(CodeBlockDiffDemo);
    expect(lineVariants(container)).toEqual(['default', 'removed', 'added', 'added', 'added', 'default']);
    expect(container.querySelectorAll('[data-slot=code-block-line]')[1].textContent).toBe('  return <p>Hello, {name}</p>');
  });

  it('caps the height of the height demo', async () => {
    const { container } = await render(CodeBlockHeightDemo);
    expect(content(container).classList).toContain('max-h-48');
  });

  it.each<readonly [string, Type<unknown>, readonly string[]]>([
    ['show more', CodeBlockShowMoreDemo, []],
    ['max height', CodeBlockShowMoreScrollDemo, ['max-h-96']],
  ])('expands and collapses the %s demo', async (_name, demo, expandedClasses) => {
    const { container, fixture } = await render(demo);
    const pre = content(container);
    const toggle = screen.getByRole('button', { name: 'Show more' });
    expect(toggle.getAttribute('aria-controls')).toBe(pre.id);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(pre.classList).toContain('max-h-64');
    expect(pre.classList).toContain('overflow-y-hidden');

    fireEvent.click(toggle);
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Show less' })).toBe(toggle);
    expect(pre.classList).not.toContain('max-h-64');
    expect(pre.classList).not.toContain('overflow-y-hidden');
    for (const name of expandedClasses) expect(pre.classList).toContain(name);
  });

  it('draws the small block of the size demo with the small size', async () => {
    const { container } = await render(CodeBlockSizeDemo);
    expect([...container.querySelectorAll('[data-slot=code-block]')].map((block) => block.getAttribute('data-size'))).toEqual(['default', 'sm']);
  });

  it('draws the destructive demo in the destructive tone', async () => {
    const { container } = await render(CodeBlockDestructiveDemo);
    expect(container.querySelector('[data-slot=code-block]')!.getAttribute('data-variant')).toBe('destructive');
  });

  it('opens both steps of the trace demo and closes one when its trigger is pressed', async () => {
    const { container, fixture } = await render(CodeBlockTraceDemo);
    const trigger = screen.getByRole('button', { name: 'Ran node --version' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Failed to run pnpm dev' }).getAttribute('aria-expanded')).toBe('true');
    expect([...container.querySelectorAll('[data-slot=code-block]')].map((block) => block.getAttribute('data-variant'))).toEqual([
      'default',
      'destructive',
    ]);
    fireEvent.click(trigger);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the file of the chosen tab in the tabs demo', async () => {
    const { fixture } = await render(CodeBlockTabsDemo);
    expect(screen.getByRole('tab', { name: 'route.ts' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'chat.tsx' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByRole('tab', { name: 'chat.tsx' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toContain('components/chat.tsx');
  });

  it('puts the block of the typeset demo inside a typeset container', async () => {
    const { container } = await render(CodeBlockTypesetDemo);
    expect(container.querySelector('.typeset [data-slot=code-block]')).not.toBeNull();
  });

  it('draws the RTL demo right to left, with the code left to right', async () => {
    const { container } = await render(CodeBlockRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(container.querySelector('[data-slot=code-block-title]')!.textContent).toBe('الطرفية');
    expect(content(container).getAttribute('dir')).toBe('ltr');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(CodeBlockRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(container.querySelector('[data-slot=code-block-title]')!.textContent).toBe('מסוף');
    preview.language.set('en');
    fixture.detectChanges();
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('[data-slot=code-block-title]')!.textContent).toBe('Terminal');
  });

  it('colors the tokens of the highlighting demo once the language has loaded', async () => {
    const { container, fixture } = await render(CodeBlockHighlightingDemo);
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(container.querySelector('[data-slot=code-block-line] span[style]')).not.toBeNull();
      },
      { timeout: scaled(10_000) },
    );
    expect(content(container).textContent).toContain('"location": "San Francisco"');
  });

  it('colors the escape codes of the ANSI demo and copies the output without them', async () => {
    const { container, fixture } = await render(CodeBlockAnsiDemo);
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(content(container).textContent).not.toContain('\x1b');
      },
      { timeout: scaled(10_000) },
    );
    expect(content(container).textContent).toContain('✗ src/stream.test.ts');
  });

  it('replays the streaming demo from an empty stream', async () => {
    const { container, fixture } = await render(CodeBlockStreamingDemo);
    const replay = screen.getByRole('button', { name: 'Replay' });
    expect(replay.hasAttribute('disabled')).toBe(false);
    fireEvent.click(replay);
    fixture.detectChanges();
    expect(replay.hasAttribute('disabled')).toBe(true);
    expect(container.querySelectorAll('[data-slot=code-block]')).toHaveLength(0);
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(container.querySelectorAll('[data-slot=code-block]')).toHaveLength(1);
        expect(screen.getByRole('button', { name: 'Copy hooks/use-debounce.ts' }).hasAttribute('disabled')).toBe(true);
      },
      { timeout: scaled(5_000) },
    );
  });
});
