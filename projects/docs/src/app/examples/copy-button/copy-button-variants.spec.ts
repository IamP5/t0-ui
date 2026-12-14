// The demos of the copy-button page, as a reader sees them: each button with its name, a press that
// puts the text on the clipboard, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { CopyButtonDemo } from '../copy-button-demo';
import { CopyButtonIconDemo } from './icon-demo';
import { CopyButtonInputDemo } from './input-demo';
import { CopyButtonSizesDemo } from './sizes-demo';
import { CopyButtonStableDemo } from './stable-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, names: readonly string[]])[] = [
  ['copy-button', CopyButtonDemo, ['Copy link']],
  ['copy-button-icon', CopyButtonIconDemo, ['Copy the project ID', 'Copy the region', 'Copy the commit']],
  ['copy-button-input', CopyButtonInputDemo, ['Copy it']],
  ['copy-button-stable', CopyButtonStableDemo, ['Copy key', 'Roll key']],
  [
    'copy-button-sizes',
    CopyButtonSizesDemo,
    ['Copy hex', 'Copy RGB', 'Copy HSL', 'Copy OKLCH', 'Copy the name', 'Copy the variable', 'Copy the background class', 'Copy the text class'],
  ],
];

describe('copy-button demos', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(DEMOS)('%s draws its buttons with their names', async (_key, demo, names) => {
    const { container } = await render(demo);
    const buttons = within(container as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(names.length);
    for (const name of names) expect(screen.getByRole('button', { name })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('copies the link and says so', async () => {
    const user = userEvent.setup();
    await render(CopyButtonDemo);
    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe('https://example.com/invite/9f2c');
  });

  it('selects the address when the browser refuses the clipboard', async () => {
    const user = userEvent.setup();
    await render(CopyButtonInputDemo);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Webhook address' });
    const select = vi.spyOn(field, 'select');
    await user.click(screen.getByRole('button', { name: 'Copy it' }));
    await vi.waitFor(() => expect(select).toHaveBeenCalledOnce());
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length]);
  });
});
