import '../../../testing/jsdom';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { CopyPage } from './copy-page';

const MARKDOWN = '# Button\n\nDisplays a button.';
const BLOB_URL = 'blob:http://localhost/markdown';

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const agent = createAgent();

// jsdom has no object URLs, and its popover stubs never open, so the UA sheet hides the menu.
URL.createObjectURL = vi.fn(() => BLOB_URL);
URL.revokeObjectURL = vi.fn();
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

async function setup() {
  const user = userEvent.setup();
  const written: string[] = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (value: string) => void written.push(value) },
  });
  await render(CopyPage, { inputs: { markdown: MARKDOWN } });
  return { user, written, trigger: screen.getByRole('button', { name: 'Open this page in' }) };
}

function prompt(href: string | null, base: string): string {
  const url = new URL(href!);
  expect(url.origin + url.pathname).toBe(base);
  return url.searchParams.get('q')!;
}

describe('docs copy page', () => {
  it('opens the menu by click and lists each item as a link by name', async () => {
    const { user, trigger } = await setup();
    expect(trigger.getAttribute('aria-haspopup')).toEqual('menu');
    expect(screen.queryByRole('menu')).toBeNull();

    await user.click(trigger);
    const menu = await screen.findByRole('menu', { name: 'Open this page in' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'View as Markdown',
      'Open in v0',
      'Open in ChatGPT',
      'Open in Claude',
      'Open in Scira',
    ]);
    for (const item of items) {
      expect(item.tagName).toBe('A');
      expect(item.getAttribute('target')).toEqual('_blank');
      expect(item.getAttribute('rel')).toEqual('noopener noreferrer');
    }

    const markdown = within(menu).getByRole('menuitem', { name: 'View as Markdown' });
    expect(markdown.getAttribute('href')).toEqual(BLOB_URL);
    const blob = vi.mocked(URL.createObjectURL).mock.lastCall![0] as Blob;
    expect(await blob.text()).toBe(MARKDOWN);

    const page = location.href;
    const href = (name: string) => within(menu).getByRole('menuitem', { name }).getAttribute('href');
    const chatGpt = prompt(href('Open in ChatGPT'), 'https://chatgpt.com/');
    expect(chatGpt).toContain(`t0-ui documentation: ${page}.`);
    expect(prompt(href('Open in v0'), 'https://v0.dev/')).toBe(chatGpt);
    expect(prompt(href('Open in Claude'), 'https://claude.ai/new')).toBe(chatGpt);
    expect(prompt(href('Open in Scira'), 'https://scira.ai/')).toBe(chatGpt);
  });

  it('opens by keyboard, moves with arrows, and Escape returns focus to the trigger', async () => {
    const { user, trigger } = await setup();
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    const first = await screen.findByRole('menuitem', { name: 'View as Markdown' });
    await vi.waitFor(() => expect(document.activeElement).toBe(first));
    for (const name of ['Open in v0', 'Open in ChatGPT', 'Open in Claude', 'Open in Scira']) {
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(screen.getByRole('menuitem', { name }));
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('makes a fresh markdown link on each open and frees the last one', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await user.keyboard('{Escape}');
    vi.mocked(URL.revokeObjectURL).mockClear();
    await user.click(trigger);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(BLOB_URL);
  });

  it('copies the page as markdown and shows a check until the copy is old', async () => {
    const { user, written } = await setup();
    const copy = screen.getByRole('button', { name: 'Copy Page' });
    const icon = () => copy.querySelector('svg')!.innerHTML;
    const idle = icon();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await user.click(copy);
      expect(written).toEqual([MARKDOWN]);
      await vi.waitFor(() => expect(icon()).not.toBe(idle));
      await vi.advanceTimersByTimeAsync(2000);
      await vi.waitFor(() => expect(icon()).toBe(idle));
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows no check when the browser refuses the copy', async () => {
    const { user } = await setup();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('denied')) } });
    const copy = screen.getByRole('button', { name: 'Copy Page' });
    const idle = copy.querySelector('svg')!.innerHTML;
    await user.click(copy);
    await settle();
    expect(copy.querySelector('svg')!.innerHTML).toBe(idle);
  });

  it('lets an agent find the copy button and open the menu by name', async () => {
    const { written } = await setup();
    const labels = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== 'more')
      .map((entry) => entry.label);
    expect(labels).toEqual(expect.arrayContaining(['Copy Page', 'Open this page in']));

    const result = await agent.act({
      steps: [
        { ref: 'Copy Page', action: 'press' },
        { ref: 'Open this page in', action: 'setOpen', args: [true] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(written).toEqual([MARKDOWN]);
    const menu = await screen.findByRole('menu', { name: 'Open this page in' });
    expect(within(menu).getByRole('menuitem', { name: 'Open in Claude' }).getAttribute('href')).toEqual(expect.stringContaining('claude.ai'));
  });
});
