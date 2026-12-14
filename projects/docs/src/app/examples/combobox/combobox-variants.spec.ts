// The variant demos of the combobox page, as a reader uses them: typing filters the list, a chosen
// option fills the input, chips add and remove, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ComboboxAnimatedChipsDemo } from './animated-chips-demo';
import { ComboboxAutoHighlightDemo } from './auto-highlight-demo';
import { ComboboxBasicDemo } from './basic-demo';
import { ComboboxClearDemo } from './clear-demo';
import { ComboboxCustomDemo } from './custom-demo';
import { ComboboxDisabledDemo } from './disabled-demo';
import { ComboboxGroupsDemo } from './groups-demo';
import { ComboboxHighlightDemo } from './highlight-demo';
import { ComboboxInputGroupDemo } from './input-group-demo';
import { ComboboxInvalidDemo } from './invalid-demo';
import { ComboboxMultipleDemo } from './multiple-demo';
import { ComboboxPopupDemo } from './popup-demo';
import { ComboboxRtlDemo } from './rtl-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['combobox-basic', ComboboxBasicDemo],
  ['combobox-multiple', ComboboxMultipleDemo],
  ['combobox-clear', ComboboxClearDemo],
  ['combobox-groups', ComboboxGroupsDemo],
  ['combobox-custom', ComboboxCustomDemo],
  ['combobox-invalid', ComboboxInvalidDemo],
  ['combobox-disabled', ComboboxDisabledDemo],
  ['combobox-auto-highlight', ComboboxAutoHighlightDemo],
  ['combobox-popup', ComboboxPopupDemo],
  ['combobox-input-group', ComboboxInputGroupDemo],
  ['combobox-rtl', ComboboxRtlDemo],
  ['combobox-highlight', ComboboxHighlightDemo],
  ['combobox-animated-chips', ComboboxAnimatedChipsDemo],
];

// Each demo with one text input, its name, what to type, the options left, and the one to choose.
const FILTERABLE: readonly (readonly [
  key: string,
  demo: Type<unknown>,
  input: string,
  query: string,
  left: readonly string[],
  option: string,
])[] = [
  ['combobox-basic', ComboboxBasicDemo, 'Framework', 'n', ['Next.js', 'Nuxt.js'], 'Nuxt.js'],
  ['combobox-groups', ComboboxGroupsDemo, 'Timezone', 'par', ['(GMT+1) Paris'], '(GMT+1) Paris'],
  ['combobox-custom', ComboboxCustomDemo, 'Country', 'ja', ['JapanAsia (jp)'], 'JapanAsia (jp)'],
  ['combobox-invalid', ComboboxInvalidDemo, 'Framework', 'sv', ['SvelteKit'], 'SvelteKit'],
  ['combobox-auto-highlight', ComboboxAutoHighlightDemo, 'Framework', 'rem', ['Remix'], 'Remix'],
  ['combobox-input-group', ComboboxInputGroupDemo, 'Timezone', 'tok', ['(GMT+9) Tokyo'], '(GMT+9) Tokyo'],
  ['combobox-highlight', ComboboxHighlightDemo, 'Time zone', 'lo', ['London'], 'London'],
];

// jsdom has no top layer, so an open list stays `display: none` and out of the accessibility tree.
// projects/registry/test-setup.ts adds the same rule, which the docs test target does not load.
document.head.append(
  Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }),
);

const optionNames = () => screen.queryAllByRole('option').map((option) => option.textContent?.replace(/\s+/g, ''));
const squash = (text: string) => text.replace(/\s+/g, '');

describe('combobox variant demos', () => {
  it.each(FILTERABLE)('%s filters as you type and fills the input with the chosen option', async (_key, demo, name, query, left, option) => {
    const user = userEvent.setup();
    await render(demo);
    const input = screen.getByRole<HTMLInputElement>('combobox', { name });
    await user.type(input, query);
    await settle();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(optionNames()).toEqual(left.map(squash));
    const target = screen.getAllByRole('option').find((element) => squash(element.textContent ?? '') === squash(option))!;
    await user.click(target);
    await settle();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.value).toBe(option.startsWith('Japan') ? 'Japan' : option);
  });

  it('closes the list on Escape and keeps what was typed', async () => {
    const user = userEvent.setup();
    await render(ComboboxBasicDemo);
    const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Framework' });
    await user.type(input, 'xyz');
    await settle();
    expect(screen.getByText('No items found.').hasAttribute('data-empty')).toBe(true);
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    await user.keyboard('{Escape}');
    await settle();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(input);
  });

  it('adds a chip for each chosen framework and removes one with its button', async () => {
    const user = userEvent.setup();
    const { container } = await render(ComboboxMultipleDemo);
    const chips = () => [...container.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => chip.textContent?.trim());
    expect(chips()).toEqual(['Next.js']);
    const input = screen.getByRole('combobox', { name: 'Frameworks' });
    await user.type(input, 'sv');
    await settle();
    await user.click(screen.getByRole('option', { name: 'SvelteKit' }));
    await settle();
    expect(chips()).toEqual(['Next.js', 'SvelteKit']);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await user.click(within(container.querySelector('[data-slot="combobox-chip"]')!).getByRole('button'));
    await settle();
    expect(chips()).toEqual(['SvelteKit']);
  });

  it('moves the highlight with the arrow keys while focus stays in the input', async () => {
    const user = userEvent.setup();
    const { container } = await render(ComboboxHighlightDemo);
    const input = screen.getByRole('combobox', { name: 'Time zone' });
    await user.click(input);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await settle();
    expect(document.activeElement).toBe(input);
    const target = container.querySelector('[data-highlight-target]');
    expect(target?.id).toBe(input.getAttribute('aria-activedescendant'));
    expect(container.querySelector('[data-slot="combobox-highlight-item"]')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('adds and removes the animated chips, with focus kept in the input', async () => {
    const user = userEvent.setup();
    const { container } = await render(ComboboxAnimatedChipsDemo);
    const chips = () => [...container.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => chip.textContent?.trim());
    expect(chips()).toEqual(['Bug', 'Docs']);
    const input = screen.getByRole('combobox', { name: 'Labels' });
    await user.type(input, 'des');
    await settle();
    await user.keyboard('{Enter}');
    await settle();
    expect(chips()).toEqual(['Bug', 'Docs', 'Design']);
    await user.click(within(container.querySelector('[data-slot="combobox-chip"]')!).getByRole('button'));
    await settle();
    expect(chips()).toEqual(['Docs', 'Design']);
    expect(document.activeElement).toBe(input);
  });

  it('starts the clear demo on Next.js and empties it with the clear button', async () => {
    const user = userEvent.setup();
    await render(ComboboxClearDemo);
    await settle();
    const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Framework' });
    expect(input.value).toBe('Next.js');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await settle();
    expect(input.value).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    expect(document.activeElement).toBe(input);
  });

  it('marks the invalid input and draws the group around it in the error color', async () => {
    await render(ComboboxInvalidDemo);
    const input = screen.getByRole('combobox', { name: 'Framework' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.closest('[data-slot="input-group"]')?.className).toContain(
      'has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:border-destructive',
    );
  });

  it('keeps the disabled combobox shut', async () => {
    const user = userEvent.setup();
    await render(ComboboxDisabledDemo);
    const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Framework' });
    expect(input.disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Show options' }));
    await settle();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('highlights the first match as you type only with autoHighlight', async () => {
    const user = userEvent.setup();
    await render(ComboboxAutoHighlightDemo);
    const input = screen.getByRole('combobox', { name: 'Framework' });
    await user.type(input, 'n');
    await settle();
    const highlighted = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
    expect(highlighted?.textContent?.trim()).toBe('Next.js');
    await user.keyboard('{Enter}');
    await settle();
    expect((input as HTMLInputElement).value).toBe('Next.js');

    TestBed.resetTestingModule();
    await render(ComboboxBasicDemo);
    const basic = screen.getAllByRole('combobox', { name: 'Framework' }).at(-1)!;
    await user.type(basic, 'n');
    await settle();
    expect(basic.getAttribute('aria-activedescendant')).toBeNull();
  });

  it('opens the popup demo from its button, searches inside the list, and puts focus back', async () => {
    const user = userEvent.setup();
    await render(ComboboxPopupDemo);
    const trigger = screen.getByRole('button', { name: 'Country' });
    expect(trigger.textContent).toContain('Select country');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const search = screen.getByRole('combobox', { name: 'Search countries' });
    await user.type(search, 'jap');
    await settle();
    expect(optionNames()).toEqual(['Japan']);
    await user.click(screen.getByRole('option', { name: 'Japan' }));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent).toContain('Japan');
    expect(document.activeElement).toBe(trigger);

    await user.click(trigger);
    await settle();
    expect(screen.getAllByRole('option')).toHaveLength(20);
  });

  it('draws the RTL demo right to left in Arabic, list included', async () => {
    const user = userEvent.setup();
    const { container } = await render(ComboboxRtlDemo);
    const input = screen.getByRole('combobox', { name: 'الفئات' });
    expect(input.closest('[data-slot="field"]')?.getAttribute('dir')).toBe('rtl');
    expect(container.querySelector('[data-slot="combobox-chip"]')?.textContent?.trim()).toBe('التكنولوجيا');
    await user.type(input, 'التص');
    await settle();
    expect(screen.getByRole('listbox').closest('[dir]')?.getAttribute('dir')).toBe('rtl');
    await user.click(screen.getByRole('option', { name: 'التصميم' }));
    await settle();
    expect([...container.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => chip.textContent?.trim())).toEqual([
      'التكنولوجيا',
      'التصميم',
    ]);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture, container } = await render(ComboboxRtlDemo, {
      providers: [{ provide: PreviewLanguage, useValue: preview }],
    });
    expect(screen.getByRole('combobox', { name: 'קטגוריות' })).toBeTruthy();
    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    const input = screen.getByRole('combobox', { name: 'Categories' });
    expect(input.closest('[data-slot="field"]')?.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('[data-slot="combobox-chip"]')?.textContent?.trim()).toBe('Technology');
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
});
