import '../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { CommandMenu } from './command-menu';

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const agent = createAgent();

// jsdom's popover stubs never open, so the UA sheet would hide the open dialog.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover]:not([hidden]) { display: block !important }' }));

@Component({ template: '' })
class Blank {}

@Component({
  imports: [CommandMenu],
  template: `<input aria-label="Notes" /><site-command-menu />`,
})
class Host {}

async function setup() {
  const user = userEvent.setup();
  await render(Host, { providers: [provideRouter([{ path: '**', component: Blank }])] });
  const written: string[] = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (value: string) => void written.push(value) },
  });
  return { user, written, trigger: screen.getByRole('button', { name: /Search documentation/ }) };
}

const dialog = () => screen.findByRole('dialog', { name: 'Command menu' });

describe('site command menu', () => {
  it('opens on Ctrl+K, finds a page, and goes to it', async () => {
    const { user } = await setup();
    await user.keyboard('{Control>}k{/Control}');
    const menu = await dialog();
    const input = within(menu).getByRole('combobox');
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
    expect(within(menu).getByRole('option', { name: 'Home' })).toBeTruthy();

    await user.type(input, 'accordion');
    const options = within(menu).getAllByRole('option').filter((option) => !option.closest('[hidden]'));
    expect(options.map((option) => option.textContent?.trim())).toEqual(['Accordion']);
    expect(menu.textContent).toContain('pnpm dlx shadcn@latest add @t0/accordion');

    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/docs/components/accordion'));
    expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull();
  });

  it('opens from the button and returns focus to it on Escape', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    const menu = await dialog();
    await vi.waitFor(() => expect(document.activeElement).toBe(within(menu).getByRole('combobox')));
    expect(menu.textContent).toContain('Go to Page');
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on the first Escape with a search typed, as upstream does', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    const menu = await dialog();
    const input = within(menu).getByRole('combobox');
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
    await user.type(input, 'button');
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('opens on "/" but not while the reader types in a field', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('textbox', { name: 'Notes' }));
    await user.keyboard('/');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Notes' }).value).toBe('/');
    expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull();

    (document.activeElement as HTMLElement).blur();
    await user.keyboard('/');
    expect(await dialog()).toBeTruthy();
  });

  it('copies a color as OKLCH', async () => {
    const { user, written } = await setup();
    await user.keyboard('{Control>}k{/Control}');
    const menu = await dialog();
    await user.type(within(menu).getByRole('combobox'), 'red-500');
    expect(menu.textContent).toContain('Copy OKLCH');
    await user.keyboard('{Enter}');
    expect(written).toEqual(['oklch(0.64 0.21 25)']);
  });

  it('lets an agent open the menu and go to a page by name', async () => {
    await setup();
    const named = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component !== 'more');
    const opened = await agent.act({ steps: [{ ref: 'Search documentation', action: 'press' }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    await dialog();

    const entries = named();
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const labels = entries.map((entry) => (entry.label ?? '').toLowerCase().split(/\W+/).filter(Boolean));
    for (const [i, words] of labels.entries()) {
      for (const [j, other] of labels.entries()) {
        if (i !== j) expect(words.every((word) => other.includes(word)), `"${entries[i].label}" names "${entries[j].label}" too`).toBe(false);
      }
    }

    const found = await agent.query({ within: 'Find a page', text: 'Accordion' });
    if ('error' in found) throw new Error(found.error);
    const items = found.flatMap((entry) => (entry['items'] ?? []) as { value: string; label: string }[]);
    expect(items).toEqual([{ value: 'Components Accordion', label: 'Accordion' }]);
    const ran = await agent.act({ steps: [{ ref: 'Find a page', action: 'run', args: [items[0].value] }] });
    expect(ran.ok, ran.error?.message).toBe(true);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/docs/components/accordion'));
    expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull();
  });
});
