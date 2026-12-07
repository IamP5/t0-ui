import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from './code-block';

const imports = [
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
];

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const lines = () => [...document.querySelectorAll<HTMLElement>('[data-slot="code-block-line"]')];
const announced = () => [...document.querySelectorAll('[aria-live]')].map((region) => region.textContent).join('');

const block = `
  <div t0CodeBlock>
    <div t0CodeBlockHeader>
      <div t0CodeBlockTitle>route.ts</div>
      <div t0CodeBlockActions>
        <button t0CodeBlockCopyButton value="const a = 1" (action)="pressed($event.source)"></button>
      </div>
    </div>
    <pre t0CodeBlockContent code="const a = 1"></pre>
    <div t0CodeBlockFooter>1 line</div>
  </div>`;

describe('CodeBlock', () => {
  // ui-sdk's live region stays on the page body after the last test. The specs share one page, and
  // a spec that looks for the one element with role="status" would find it.
  afterAll(() => {
    document.querySelectorAll('[data-ui-sdk-announcer]').forEach((region) => region.remove());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks the block with its variant and size, default and given', async () => {
    await render(`<div t0CodeBlock></div><div t0CodeBlock variant="destructive" size="sm"></div>`, { imports });
    const [plain, failed] = [...document.querySelectorAll('[data-slot="code-block"]')];
    expect(plain).toHaveAttribute('data-variant', 'default');
    expect(plain).toHaveAttribute('data-size', 'default');
    expect(plain).toHaveClass('text-foreground');
    expect(failed).toHaveAttribute('data-variant', 'destructive');
    expect(failed).toHaveAttribute('data-size', 'sm');
    expect(failed).toHaveClass('text-destructive');
  });

  it('renders the code as left-to-right text that the keyboard can reach and scroll', async () => {
    await render(block, { imports, componentProperties: { pressed: () => {} } });
    const content = slot('code-block-content');
    expect(content.tagName).toBe('PRE');
    expect(content).toHaveAttribute('dir', 'ltr');
    expect(content).toHaveAttribute('tabindex', '0');
    expect(content).not.toHaveAttribute('data-wrap');
    expect(content).not.toHaveAttribute('data-numbered');
    expect(slot('code-block-code').textContent).toBe('const a = 1');
    expect(lines()).toHaveLength(0);
  });

  it('keeps the whitespace of code written as content', async () => {
    await render(`<pre t0CodeBlockContent>const a = [\n  1,\n]</pre>`, { imports });
    expect(slot('code-block-code').textContent).toBe('const a = [\n  1,\n]');
  });

  it('splits numbered code into one line each, counted from startLine, without the last newline', async () => {
    await render(`<pre t0CodeBlockContent lineNumbers wrap startLine="7" [code]="code"></pre>`, {
      imports,
      componentProperties: { code: 'first\n\nthird\n' },
    });
    const content = slot('code-block-content');
    expect(content).toHaveAttribute('data-numbered', '');
    expect(content).toHaveAttribute('data-wrap', '');
    expect(content.style.counterReset).toBe('line 6');
    expect(lines().map((line) => line.textContent)).toEqual(['first', '\n', 'third']);
  });

  it('puts a newline in an empty line, so a copied selection keeps it, and takes it out when the line fills', async () => {
    const view = await render(
      `<pre t0CodeBlockContent>@for (line of lines; track $index) {<span t0CodeBlockLine [variant]="$index ? 'added' : 'default'">@for (token of line; track $index) {<span>{{ token }}</span>}</span>}</pre>`,
      { imports, componentProperties: { lines: [['const', ' a'], []] } },
    );
    const content = () => [...document.querySelectorAll('[data-slot="code-block-line-content"]')].map((line) => line.textContent);
    expect(content()).toEqual(['const a', '\n']);
    expect(lines().map((line) => line.getAttribute('data-variant'))).toEqual(['default', 'added']);

    await view.rerender({ componentProperties: { lines: [[], ['b']] } });
    await view.fixture.whenStable();
    expect(content()).toEqual(['\n', 'b']);
  });

  it('copies its value, says so for two seconds, and goes back to Copy', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    const pressed = vi.fn();
    const view = await render(block, { imports, componentProperties: { pressed } });
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button).toHaveAttribute('data-slot', 'button');
    expect(button).toHaveAttribute('data-variant', 'ghost');
    expect(button).toHaveAttribute('data-size', 'icon-xs');
    expect(button).not.toHaveAttribute('data-copied');
    expect(button.querySelector('svg')).toHaveClass('lucide-copy');

    await user.click(button);
    await vi.advanceTimersByTimeAsync(0);
    expect(await navigator.clipboard.readText()).toBe('const a = 1');
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(button).toHaveAccessibleName('Copied');
    expect(button).toHaveAttribute('data-copied', '');
    expect(button.querySelector('svg')).toHaveClass('lucide-check');
    expect(button.querySelectorAll('svg')).toHaveLength(1);
    // ui-sdk writes to its live region a moment later, so a screen reader hears the change.
    await vi.advanceTimersByTimeAsync(500);
    expect(announced()).toContain('Copied');

    await vi.advanceTimersByTimeAsync(1400);
    expect(button).toHaveAccessibleName('Copied');
    await vi.advanceTimersByTimeAsync(200);
    await view.fixture.whenStable();
    expect(button).toHaveAccessibleName('Copy');
    expect(button).not.toHaveAttribute('data-copied');
    expect(button.querySelector('svg')).toHaveClass('lucide-copy');
  });

  it('copies with Enter and with Space', async () => {
    const user = userEvent.setup();
    await render(`<button t0CodeBlockCopyButton [value]="value"></button>`, {
      imports,
      componentProperties: { value: 'one' },
    });
    const button = screen.getByRole('button', { name: 'Copy' });
    button.focus();
    await user.keyboard('{Enter}');
    expect(await navigator.clipboard.readText()).toBe('one');
    await navigator.clipboard.writeText('');
    await user.keyboard(' ');
    expect(await navigator.clipboard.readText()).toBe('one');
  });

  it('stays Copy when the browser refuses the clipboard, and copies nothing while disabled', async () => {
    const user = userEvent.setup();
    await render(
      `<button t0CodeBlockCopyButton value="refused" aria-label="Copy the token"></button>
       <button t0CodeBlockCopyButton value="off" disabled aria-label="Copy the key"></button>`,
      { imports },
    );
    await navigator.clipboard.writeText('before');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    const refused = screen.getByRole('button', { name: 'Copy the token' });
    await user.click(refused);
    expect(refused).not.toHaveAttribute('data-copied');

    const disabled = screen.getByRole('button', { name: 'Copy the key' });
    expect(disabled).toBeDisabled();
    await user.click(disabled);
    expect(disabled).not.toHaveAttribute('data-copied');
    expect(await navigator.clipboard.readText()).toBe('before');
  });

  it('keeps a name of its own while it shows the copied state', async () => {
    const user = userEvent.setup();
    await render(`<button t0CodeBlockCopyButton value="a" aria-label="Copy the command"></button>`, { imports });
    const button = screen.getByRole('button', { name: 'Copy the command' });
    await user.click(button);
    expect(button).toHaveAttribute('data-copied', '');
    expect(button).toHaveAccessibleName('Copy the command');
  });

  it('lets an agent find the copy button by name, press it, and read that it copied', async () => {
    userEvent.setup();
    const pressed = vi.fn();
    await render(block, { imports, componentProperties: { pressed } });
    const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries()) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries().map((entry) => `${entry.component} ${entry.label}`)).toEqual(['button Copy']);

    const result = await agent.act({ steps: [{ ref: 'Copy', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(pressed).toHaveBeenCalledWith('agent');
    expect(await navigator.clipboard.readText()).toBe('const a = 1');
    await screen.findByRole('button', { name: 'Copied' });
    expect(entries().map((entry) => `${entry.component} ${entry.label}`)).toEqual(['button Copied']);
  });
});
