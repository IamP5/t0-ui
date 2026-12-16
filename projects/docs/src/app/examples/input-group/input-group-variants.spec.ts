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
import { InputGroupPhoneDemo } from './phone-demo';
import { InputGroupRtlDemo } from './rtl-demo';
import { InputGroupSearchDemo } from './search-demo';
import { InputGroupSpinnerDemo } from './spinner-demo';
import { InputGroupTextDemo } from './text-demo';
import { InputGroupTextareaDemo } from './textarea-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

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
  ['input-group-phone', InputGroupPhoneDemo, ['Phone number'], ['Country']],
  ['input-group-search', InputGroupSearchDemo, ['Search components'], []],
];

const nameOf = (element: HTMLElement): string =>
  element.getAttribute('aria-label') ?? (element as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '';

const addonAligns = (container: Element): (string | null)[] =>
  [...container.querySelectorAll('[data-slot="input-group-addon"]')].map((addon) => addon.getAttribute('data-align'));

describe('input group variant demos', () => {
  it.each(DEMOS)('%s draws its fields and buttons by name', async (_key, demo, fields, buttons) => {
    const { container } = await render(demo);
    // A select has a hidden field of its own, which carries its value in a form.
    const found = [...container.querySelectorAll<HTMLElement>('input, textarea:not([aria-hidden="true"])')];
    expect(found.map(nameOf)).toEqual(fields);
    for (const field of fields) expect(screen.getByLabelText(field)).toBeTruthy();
    expect([...container.querySelectorAll<HTMLElement>('button')].map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim())).toEqual(buttons);
    // The trigger of a select is a button with the role of a combobox.
    for (const button of buttons) expect(screen.queryByRole('button', { name: button }) ?? screen.getByRole('combobox', { name: button })).toBeTruthy();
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

  describe('the phone demo', () => {
    const field = () => screen.getByRole('textbox', { name: 'Phone number' }) as HTMLInputElement;
    const country = () => screen.getByRole('combobox', { name: 'Country' });
    const saved = () => screen.getByText(/^(Saved as|We only call)/).textContent!;
    const setup = async () => {
      const user = userEvent.setup();
      const { fixture } = await render(InputGroupPhoneDemo);
      return { user, rest: () => fixture.whenStable() };
    };

    it('writes the number in the format of the country, and keeps the digits', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '20');
      expect(field().value).toBe('(20');
      await user.type(field(), '1x5550123999');
      await rest();
      expect(field().value).toBe('(201) 555-0123');
      expect(saved()).toBe('Saved as +12015550123');
    });

    it('writes the same digits in the format of another country', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '612345678');
      await user.click(country());
      await settle();
      await user.click(screen.getByRole('option', { name: /France/ }));
      await settle();
      await rest();
      expect(country().textContent!.replace(/\s+/g, ' ').trim()).toBe('FR +33');
      expect(field().value).toBe('6 12 34 56 78');
      expect(saved()).toBe('Saved as +33612345678');
    });

    it('takes the country of a pasted number, and leaves out a 0 in front of it', async () => {
      const { user, rest } = await setup();
      await user.click(field());
      await user.paste('+44 (0)7400 123456');
      await rest();
      expect(country().textContent!.replace(/\s+/g, ' ').trim()).toBe('GB +44');
      expect(field().value).toBe('7400 123456');
      expect(saved()).toBe('Saved as +447400123456');
    });

    it.each([
      ['1 (201) 555-0123', 'US +1', '(201) 555-0123', 'Saved as +12015550123'],
      ['+1 201 555 0123', 'US +1', '(201) 555-0123', 'Saved as +12015550123'],
      ['0044 7400 123456', 'GB +44', '7400 123456', 'Saved as +447400123456'],
    ])('takes the number of %s', async (pasted, dial, text, stored) => {
      const { user, rest } = await setup();
      await user.click(field());
      await user.paste(pasted);
      await rest();
      expect([country().textContent!.replace(/\s+/g, ' ').trim(), field().value, saved()]).toEqual([dial, text, stored]);
    });

    it('refuses a number of a country it does not have, says so, and keeps the number it had', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      field().setSelectionRange(0, field().value.length);
      await user.paste('+49 151 23456789');
      await rest();
      expect([field().value, saved()]).toEqual(['(201) 555-0123', 'Saved as +12015550123']);
      expect(field().getAttribute('aria-invalid')).toBe('true');
      expect(screen.getByText('That number is from a country we do not call.').hidden).toBe(false);
      await user.type(field(), '{Backspace}');
      await rest();
      expect(field().getAttribute('aria-invalid')).not.toBe('true');
      expect(screen.queryByText('That number is from a country we do not call.', PAGE_TEXT)).toBeNull();
    });

    it('keeps the other digits when the first one is deleted', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      await rest();
      field().setSelectionRange(2, 2);
      await user.keyboard('{Backspace}3');
      await rest();
      expect(field().value).toBe('(301) 555-0123');
    });

    it('keeps the caret behind the digit it was behind', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      await rest();
      // Between the two digits 0 and 1 of the area code.
      field().setSelectionRange(3, 3);
      await user.keyboard('{Backspace}');
      await rest();
      expect([field().value, field().selectionStart]).toEqual(['(215) 550-123', 2]);
      await user.keyboard('0');
      await rest();
      expect([field().value, field().selectionStart]).toEqual(['(201) 555-0123', 3]);
    });

    it('puts a deleted separator back and moves the caret past it, so the next press takes the digit', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      await rest();
      field().setSelectionRange(6, 6);
      await user.keyboard('{Backspace}');
      await rest();
      expect([field().value, field().selectionStart]).toEqual(['(201) 555-0123', 4]);
      await user.keyboard('{Delete}');
      await rest();
      expect([field().value, field().selectionStart]).toEqual(['(201) 555-0123', 6]);
      await user.keyboard('{Delete}');
      await rest();
      expect([field().value, field().selectionStart]).toEqual(['(201) 550-123', 6]);
    });

    it('is emptied with Backspace, one press after the other, past the separators', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      for (let press = 0; press < 14 && field().value; press++) {
        await user.keyboard('{Backspace}');
        await rest();
      }
      expect(field().value).toBe('');
      expect(saved()).toBe('We only call about your order.');
    });

    it('is emptied with Delete from its start, past the separators', async () => {
      const { user, rest } = await setup();
      await user.type(field(), '2015550123');
      await rest();
      field().setSelectionRange(0, 0);
      for (let press = 0; press < 20 && field().value; press++) {
        await user.keyboard('{Delete}');
        await rest();
      }
      expect(field().value).toBe('');
    });
  });

  it('filters and counts in the search demo, and clears with the button and with Escape', async () => {
    const user = userEvent.setup();
    const { container } = await render(InputGroupSearchDemo);
    const field = screen.getByRole('textbox', { name: 'Search components' }) as HTMLInputElement;
    const rows = () => [...container.querySelectorAll('li')].map((row) => row.textContent);
    expect(screen.getByRole('status').textContent).toBe('4 of 4');
    await user.type(field, 'group');
    expect(rows()).toEqual(['Button Group', 'Input Group']);
    expect(screen.getByRole('status').textContent).toBe('2 of 4');
    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(clear.classList.contains('size-6')).toBe(true);
    await user.click(clear);
    await settle();
    expect([field.value, document.activeElement, screen.queryByRole('button', { name: 'Clear search' })]).toEqual(['', field, null]);
    await user.type(field, 'input');
    await user.keyboard('{Escape}');
    await settle();
    expect([field.value, rows().length]).toEqual(['', 4]);
  });
});
