// The variant demos of the select page, as a reader uses them: each trigger opens its list and a
// chosen option shows in the trigger, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SelectDemo } from '../select-demo';
import { SelectAlignItemDemo } from './align-item-demo';
import { SelectDisabledDemo } from './disabled-demo';
import { SelectGroupsDemo } from './groups-demo';
import { SelectHighlightDemo } from './highlight-demo';
import { SelectInvalidDemo } from './invalid-demo';
import { SelectRtlDemo } from './rtl-demo';
import { SelectScrollableDemo } from './scrollable-demo';
import { SelectTimeSlotsDemo } from './time-slots-demo';

// Each demo, the name of its trigger, and an option to choose. The disabled demo has no option to choose.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, option: string | null])[] = [
  ['select-align-item', SelectAlignItemDemo, 'Fruit', 'Grapes'],
  ['select-groups', SelectGroupsDemo, 'Food', 'Broccoli'],
  ['select-scrollable', SelectScrollableDemo, 'Timezone', 'Fiji Time'],
  ['select-disabled', SelectDisabledDemo, 'Fruit', null],
  ['select-invalid', SelectInvalidDemo, 'Fruit', 'Banana'],
  ['select-rtl', SelectRtlDemo, 'طعام', 'موز'],
  ['select-highlight', SelectHighlightDemo, 'Role', 'Editor'],
  ['select-time-slots', SelectTimeSlotsDemo, 'Start time', '9:30 AM'],
];

const CHOOSABLE = DEMOS.filter(([, , , option]) => option !== null);

// jsdom has no top layer, so an open list stays `display: none` and out of the accessibility tree.
// projects/registry/test-setup.ts adds the same rule, which the docs test target does not load.
document.head.append(
  Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }),
);

describe('select variant demos', () => {
  it.each(CHOOSABLE)('%s opens its list and shows the chosen option in the trigger', async (_key, demo, name, option) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('combobox', { name });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('option', { name: option! }));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent).toContain(option);
    expect(document.activeElement).toBe(trigger);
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

  it('starts the align-item demo on Banana with alignment on, and its switch turns alignment off', async () => {
    const user = userEvent.setup();
    const { container } = await render(SelectAlignItemDemo);
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    expect(trigger.textContent).toContain('Banana');
    const toggle = screen.getByRole('switch', { name: 'Align Item' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    const content = () => container.querySelector('[data-align-trigger]')!;
    expect(content().getAttribute('data-align-trigger')).toBe('true');
    await user.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(content().getAttribute('data-align-trigger')).toBe('false');
  });

  // Upstream's lead, Align Item and Invalid lists open on a "Select a fruit" row whose value is null.
  it.each<readonly [key: string, demo: Type<unknown>, option: string]>([
    ['select-demo', SelectDemo, 'Grapes'],
    ['select-align-item', SelectAlignItemDemo, 'Grapes'],
    ['select-invalid', SelectInvalidDemo, 'Banana'],
  ])('%s lists a "Select a fruit" row first that clears the choice', async (_key, demo, option) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    await user.click(trigger);
    await settle();
    expect(screen.getAllByRole('option')[0].textContent?.trim()).toBe('Select a fruit');
    await user.click(screen.getByRole('option', { name: option }));
    await settle();
    expect(trigger.hasAttribute('data-placeholder')).toBe(false);
    await user.click(trigger);
    await settle();
    await user.click(screen.getByRole('option', { name: 'Select a fruit' }));
    await settle();
    expect(trigger.hasAttribute('data-placeholder')).toBe(true);
    expect(trigger.textContent).toContain('Select a fruit');
  });

  it('chooses from the keyboard and by typing, and closes on Escape with focus on the trigger', async () => {
    const user = userEvent.setup();
    await render(SelectGroupsDemo);
    const trigger = screen.getByRole('combobox', { name: 'Food' });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(within(screen.getByRole('group', { name: 'Vegetables' })).getAllByRole('option')).toHaveLength(3);
    await user.keyboard('s');
    await settle();
    expect(document.activeElement?.textContent?.trim()).toBe('Spinach');
    await user.keyboard('{Enter}');
    await settle();
    expect(trigger.textContent).toContain('Spinach');
    expect(document.activeElement).toBe(trigger);

    await user.keyboard('{ArrowDown}');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    expect(trigger.textContent).toContain('Spinach');
  });

  it('lists every timezone in five named groups', async () => {
    const user = userEvent.setup();
    await render(SelectScrollableDemo);
    await user.click(screen.getByRole('combobox', { name: 'Timezone' }));
    await settle();
    expect(screen.getAllByRole('group')).toHaveLength(5);
    expect(screen.getAllByRole('option')).toHaveLength(27);
    expect(screen.getByRole('group', { name: 'Australia & Pacific' })).toBeTruthy();
  });

  it('draws one highlight, which a screen reader does not see, and moves it to the row with focus', async () => {
    const user = userEvent.setup();
    const { container } = await render(SelectHighlightDemo);
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await settle();
    const highlight = container.querySelector('[data-slot="select-highlight-item"]')!;
    expect(highlight.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getAllByRole('option')).toHaveLength(6);
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(container.querySelector('[data-highlight-target]')).toBe(document.activeElement);
    expect(document.activeElement?.textContent?.trim()).toBe('Commenter');
  });

  it('lists a time every half hour, opens on the chosen one, and keeps the value when the clock changes', async () => {
    const user = userEvent.setup();
    await render(SelectTimeSlotsDemo);
    const trigger = screen.getByRole('combobox', { name: 'Start time' });
    expect(trigger.textContent).toContain('2:30 PM');
    await user.click(trigger);
    await settle();
    const names = () => screen.getAllByRole('option').map((option) => option.textContent?.trim());
    expect(names()).toHaveLength(48);
    expect(names().filter((_, at) => [0, 1, 24, 47].includes(at))).toEqual(['12:00 AM', '12:30 AM', '12:00 PM', '11:30 PM']);
    expect(document.activeElement?.textContent?.trim()).toBe('2:30 PM');
    await user.keyboard('{ArrowDown}{Enter}');
    await settle();
    expect(trigger.textContent).toContain('3:00 PM');
    await user.click(screen.getByRole('radio', { name: '24 hours' }));
    await settle();
    expect(trigger.textContent).toContain('15:00');
    await user.click(trigger);
    await settle();
    expect(names().filter((_, at) => [0, 47].includes(at))).toEqual(['00:00', '23:30']);
    expect(document.activeElement?.textContent?.trim()).toBe('15:00');
  });

  it('keeps the disabled select shut and marks its disabled item', async () => {
    const user = userEvent.setup();
    await render(SelectDisabledDemo);
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    expect(trigger.hasAttribute('disabled')).toBe(true);
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    const grapes = document.querySelector('[data-slot="select-item"][data-disabled]');
    expect(grapes?.textContent?.trim()).toBe('Grapes');
  });

  it('names the invalid trigger with its field label and marks it invalid with the error shown', async () => {
    await render(SelectInvalidDemo);
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Please select a fruit.')).toBeTruthy();
    expect(trigger.closest('[data-invalid]')).not.toBeNull();
  });

  it('draws the RTL demo right to left in Arabic, list included', async () => {
    const user = userEvent.setup();
    await render(SelectRtlDemo);
    const trigger = screen.getByRole('combobox', { name: 'طعام' });
    expect(trigger.getAttribute('dir')).toBe('rtl');
    expect(trigger.textContent).toContain('اختر فاكهة');
    await user.click(trigger);
    await settle();
    expect(screen.getByRole('listbox').closest('[dir]')?.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('group', { name: 'الخضروات' })).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(SelectRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const trigger = screen.getByRole('combobox', { name: 'אוכל' });
    expect(trigger.getAttribute('dir')).toBe('rtl');
    expect(trigger.textContent).toContain('בחר פרי');

    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    expect(trigger.getAttribute('dir')).toBe('ltr');
    expect(trigger.textContent).toContain('Select a fruit');
  });
});
