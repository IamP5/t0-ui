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
    expect(items.map((item) => item.textContent?.trim())).toEqual(['View as Markdown', 'Open in ChatGPT', 'Open in Claude']);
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
    const chatGpt = prompt(within(menu).getByRole('menuitem', { name: 'Open in ChatGPT' }).getAttribute('href'), 'https://chatgpt.com/');
    const claude = prompt(within(menu).getByRole('menuitem', { name: 'Open in Claude' }).getAttribute('href'), 'https://claude.ai/new');
    expect(chatGpt).toContain(`t0-ui documentation: ${page}.`);
    expect(claude).toBe(chatGpt);
    expect(within(menu).queryByRole('menuitem', { name: /v0/ })).toBeNull();
  });

  it('opens by keyboard, moves with arrows, and Escape returns focus to the trigger', async () => {
    const { user, trigger } = await setup();
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    const first = await screen.findByRole('menuitem', { name: 'View as Markdown' });
    await vi.waitFor(() => expect(document.activeElement).toBe(first));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Open in ChatGPT' }));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Open in Claude' }));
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

  it('still copies the page as markdown', async () => {
    const { user, written } = await setup();
    await user.click(screen.getByRole('button', { name: 'Copy Page' }));
    expect(written).toEqual([MARKDOWN]);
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
