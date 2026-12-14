// The variant demos of the command page, as a reader uses them: typing filters the commands, the arrow keys
// move the highlight, Enter runs a command and closes a dialog, Escape clears the search and then closes the
// dialog, a shortcut runs its command, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CommandBasicDemo } from './basic-demo';
import { CommandGroupsDemo } from './groups-demo';
import { CommandPaletteDemo } from './palette-demo';
import { CommandRtlDemo } from './rtl-demo';
import { CommandScrollableDemo } from './scrollable-demo';
import { CommandShortcutsDemo } from './shortcuts-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each dialog demo, its command count, a query, and the commands that query leaves.
const DIALOGS: readonly (readonly [key: string, demo: Type<unknown>, count: number, query: string, left: string[]])[] = [
  ['command-basic', CommandBasicDemo, 3, 'calc', ['Calculator']],
  ['command-shortcuts', CommandShortcutsDemo, 3, 'bill', ['Billing']],
  ['command-groups', CommandGroupsDemo, 6, 'cal', ['Calendar', 'Calculator']],
  ['command-scrollable', CommandScrollableDemo, 23, 'zoom', ['Zoom In', 'Zoom Out']],
  ['command-palette', CommandPaletteDemo, 6, 'zoom', ['Zoom in', 'Zoom out']],
];

const names = (root: HTMLElement) =>
  within(root)
    .queryAllByRole('option')
    .map((option) => option.querySelector('span:not([data-slot])')?.textContent?.trim() ?? option.textContent?.trim());

async function open(demo: Type<unknown>) {
  const user = userEvent.setup();
  await render(demo);
  const button = screen.getByRole('button', { name: 'Open Menu' });
  await user.click(button);
  await settle();
  const dialog = screen.getByRole('dialog', { name: 'Command Palette' });
  return { user, button, dialog, field: within(dialog).getByRole('combobox') as HTMLInputElement };
}

describe('command variant demos', () => {
  it.each(DIALOGS)('%s opens from its button with the field focused', async (_key, demo, count) => {
    const { dialog, field } = await open(demo);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(field);
    expect(within(dialog).getAllByRole('option')).toHaveLength(count);
    expect(within(dialog).queryAllByRole('button', { name: 'Close' })).toHaveLength(0);
  });

  it.each(DIALOGS)('%s filters as the reader types, and says so when nothing matches', async (_key, demo, _count, query, left) => {
    const { user, dialog, field } = await open(demo);
    await user.type(field, query);
    await settle();
    expect(names(dialog)).toEqual(left);
    await user.type(field, 'qqq');
    await settle();
    expect(within(dialog).queryAllByRole('option')).toHaveLength(0);
    expect(within(dialog).getByText('No results found.')).toBeTruthy();
  });

  it.each(DIALOGS)('%s moves the highlight with the arrow keys and closes when Enter runs a command', async (_key, demo) => {
    const { user, button, dialog, field } = await open(demo);
    const options = within(dialog).getAllByRole('option');
    expect(field.getAttribute('aria-activedescendant')).toBe(options[0].id);
    await user.keyboard('{ArrowDown}');
    expect(field.getAttribute('aria-activedescendant')).toBe(options[1].id);
    expect(options[1].hasAttribute('data-highlighted')).toBe(true);
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it.each(DIALOGS)('%s clears the search on the first Escape and closes on the second', async (_key, demo, _count, query) => {
    const { user, button, field } = await open(demo);
    await user.type(field, query);
    await user.keyboard('{Escape}');
    await settle();
    expect(field.value).toBe('');
    expect(screen.getByRole('dialog', { name: 'Command Palette' })).toBeTruthy();
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('shows each shortcut for the platform, and the shortcut runs its command', async () => {
    const { user, dialog } = await open(CommandShortcutsDemo);
    const billing = within(dialog).getByRole('option', { name: /Billing/ });
    expect(billing.getAttribute('aria-keyshortcuts')).toBe('Control+B');
    expect(billing.querySelector('[data-slot=command-shortcut]')!.textContent).toContain('Ctrl+B');
    await user.keyboard('{Control>}b{/Control}');
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('draws the highlight of the palette behind the highlighted command', async () => {
    const { user, dialog, field } = await open(CommandPaletteDemo);
    const target = () => dialog.querySelector('[data-highlight-target]');
    expect(target()?.id).toBe(field.getAttribute('aria-activedescendant'));
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(target()?.textContent?.trim()).toBe('Rename file');
    expect(dialog.querySelector('[data-slot="command-highlight"]')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('scrolls the long list inside the dialog', async () => {
    const { dialog } = await open(CommandScrollableDemo);
    const list = within(dialog).getByRole('listbox');
    expect(list.classList).toContain('max-h-72');
    expect(within(list).getAllByRole('group')).toHaveLength(5);
  });

  it('keeps the disabled command of the RTL demo from running, and filters in Arabic', async () => {
    const user = userEvent.setup();
    await render(CommandRtlDemo);
    const root = document.querySelector<HTMLElement>('[t0Command]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    const field = screen.getByRole('combobox', { name: 'اكتب أمرًا أو ابحث...' });
    expect(screen.getByRole('option', { name: 'الآلة الحاسبة' }).getAttribute('aria-disabled')).toBe('true');
    await user.type(field, 'الفوترة');
    await settle();
    expect(names(root)).toEqual(['الفوترة']);
  });

  it('draws the RTL demo in the language of the frame around it', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('en');
    await render(CommandRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(document.querySelector('[t0Command]')!.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('combobox', { name: 'Type a command or search...' })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DIALOGS.map(([key, demo]) => [key, demo] as const), ['command-rtl', CommandRtlDemo] as const])(
    '%s is agent-ready',
    async (key, demo) => {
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
    },
  );
});
