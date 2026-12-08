// The variant demos of the input group page, as a reader uses them: each field by its name, the addons
// placed where `align` puts them, the buttons, popover and menus working, and each demo usable by an
// agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { InputGroupBlockEndDemo } from './block-end-demo';
import { InputGroupBlockStartDemo } from './block-start-demo';
import { InputGroupButtonDemo } from './button-demo';
import { InputGroupCustomDemo } from './custom-demo';
import { InputGroupDropdownDemo } from './dropdown-demo';
import { InputGroupIconDemo } from './icon-demo';
import { InputGroupInlineEndDemo } from './inline-end-demo';
import { InputGroupInlineStartDemo } from './inline-start-demo';
import { InputGroupKbdDemo } from './kbd-demo';
import { InputGroupRtlDemo } from './rtl-demo';
import { InputGroupSpinnerDemo } from './spinner-demo';
import { InputGroupTextDemo } from './text-demo';
import { InputGroupTextareaDemo } from './textarea-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// Each demo, the names of its fields in order, and the names of its buttons in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, fields: readonly string[], buttons: readonly string[]])[] = [
  ['input-group-inline-start', InputGroupInlineStartDemo, ['Input'], []],
  ['input-group-inline-end', InputGroupInlineEndDemo, ['Input'], []],
  ['input-group-block-start', InputGroupBlockStartDemo, ['Input', 'Textarea'], ['Copy']],
  ['input-group-block-end', InputGroupBlockEndDemo, ['Input', 'Textarea'], ['Post']],
  ['input-group-icon', InputGroupIconDemo, ['Search', 'Email', 'Card number', 'Favorite card'], []],
  ['input-group-text', InputGroupTextDemo, ['Price', 'Website', 'Username', 'Message'], []],
  ['input-group-button', InputGroupButtonDemo, ['Profile link', 'Secure address', 'Keywords'], ['Copy', 'Connection info', 'Favorite', 'Search']],
  ['input-group-kbd', InputGroupKbdDemo, ['Search'], []],
  ['input-group-dropdown', InputGroupDropdownDemo, ['File name', 'Search query'], ['More', 'Search In...']],
  ['input-group-spinner', InputGroupSpinnerDemo, ['Searching', 'Processing', 'Saving changes', 'Refreshing data'], []],
  ['input-group-textarea', InputGroupTextareaDemo, ['Code'], ['Run', 'Refresh', 'Copy']],
  ['input-group-custom', InputGroupCustomDemo, ['Message'], ['Submit']],
  ['input-group-rtl', InputGroupRtlDemo, ['استعلام', 'جاري البحث...', 'جاري حفظ التغييرات...', 'منطقة النص'], ['نشر']],
];

const nameOf = (element: HTMLElement): string =>
  element.getAttribute('aria-label') ?? (element as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '';

const addonAligns = (container: Element): (string | null)[] =>
  [...container.querySelectorAll('[data-slot="input-group-addon"]')].map((addon) => addon.getAttribute('data-align'));

describe('input group variant demos', () => {
  it.each(DEMOS)('%s draws its fields and buttons by name', async (_key, demo, fields, buttons) => {
    const { container } = await render(demo);
    const found = [...container.querySelectorAll<HTMLElement>('input, textarea')];
    expect(found.map(nameOf)).toEqual(fields);
    for (const field of fields) expect(screen.getByLabelText(field)).toBeTruthy();
    expect([...container.querySelectorAll<HTMLElement>('button')].map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim())).toEqual(buttons);
    for (const button of buttons) expect(screen.getByRole('button', { name: button })).toBeTruthy();
    for (const field of found) expect(field.parentElement!.classList.contains('group/input-group')).toBe(true);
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

  it.each([
    ['inline-start', InputGroupInlineStartDemo, ['inline-start']],
    ['inline-end', InputGroupInlineEndDemo, ['inline-end']],
    ['block-start', InputGroupBlockStartDemo, ['block-start', 'block-start']],
    ['block-end', InputGroupBlockEndDemo, ['block-end', 'block-end']],
    ['textarea', InputGroupTextareaDemo, ['block-end', 'block-start']],
  ] as const)('places each addon of the %s demo where its align puts it', async (_name, demo, aligns) => {
    const { container } = await render(demo as Type<unknown>);
    expect(addonAligns(container)).toEqual(aligns);
  });

  it('focuses the field when a reader presses the text of its group', async () => {
    const user = userEvent.setup();
    await render(InputGroupTextDemo);
    await user.click(screen.getByText('USD'));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Price' }));
  });

  it('copies the link and shows a check', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(InputGroupButtonDemo);
    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(copy.querySelector('svg')!.classList.contains('lucide-copy')).toBe(true);
    await user.click(copy);
    await settle();
    fixture.detectChanges();
    expect(await navigator.clipboard.readText()).toBe('https://x.com/shadcn');
    expect(copy.querySelector('svg')!.classList.contains('lucide-check')).toBe(true);
    expect(container.querySelector('input')!.readOnly).toBe(true);
  });

  it('toggles the favorite star', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(InputGroupButtonDemo);
    const star = screen.getByRole('button', { name: 'Favorite' });
    expect(star.getAttribute('aria-pressed')).toBe('false');
    await user.click(star);
    fixture.detectChanges();
    expect(star.getAttribute('aria-pressed')).toBe('true');
    expect(star.querySelector('svg')!.getAttribute('data-favorite')).toBe('true');
  });

  it('opens the connection popover from the info button in the group', async () => {
    const user = userEvent.setup();
    await render(InputGroupButtonDemo);
    const trigger = screen.getByRole('button', { name: 'Connection info' });
    expect(trigger.closest('[data-slot="input-group-addon"]')).not.toBeNull();
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const popover = screen.getByRole('dialog');
    expect(popover.textContent).toContain('Your connection is not secure.');
    expect(popover.closest('.group\\/input-group')).toBeNull();
  });

  it.each([
    ['More', ['Settings', 'Copy path', 'Open location']],
    ['Search In...', ['Documentation', 'Blog Posts', 'Changelog']],
  ] as const)('opens the %s menu from its trigger in the group, and Escape closes it', async (name, rows) => {
    const user = userEvent.setup();
    await render(InputGroupDropdownDemo);
    const trigger = screen.getByRole('button', { name });
    await user.click(trigger);
    await settle();
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent!.trim())).toEqual(rows);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('gives the menu triggers the look of an input group button', async () => {
    await render(InputGroupDropdownDemo);
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.classList.contains('size-6')).toBe(true);
    expect(more.classList.contains('h-8')).toBe(false);
  });

  it('builds the custom field on the ui-sdk textarea, inside the group', async () => {
    const { container } = await render(InputGroupCustomDemo);
    const field = screen.getByRole('textbox', { name: 'Message' });
    expect(field.getAttribute('data-slot')).toBe('textarea');
    expect(field.parentElement).toBe(container.querySelector('.group\\/input-group'));
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(InputGroupRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(screen.getByText('١٢ نتيجة')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'نشر' }).classList.contains('ms-auto')).toBe(true);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(InputGroupRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'פרסם' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('textbox', { name: 'Textarea' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Post' })).toBeTruthy();
  });
});
