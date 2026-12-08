// The variant demos of the input page, as a reader sees them: each text box with the name its label
// gives it, the state each demo shows, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { InputBadgeDemo } from './badge-demo';
import { InputBasicDemo } from './basic-demo';
import { InputButtonGroupDemo } from './button-group-demo';
import { InputDisabledDemo } from './disabled-demo';
import { InputFieldDemo } from './field-demo';
import { InputFieldgroupDemo } from './fieldgroup-demo';
import { InputFileDemo } from './file-demo';
import { InputFormDemo } from './form-demo';
import { InputGridDemo } from './grid-demo';
import { InputInlineDemo } from './inline-demo';
import { InputInputGroupDemo } from './input-group-demo';
import { InputInvalidDemo } from './invalid-demo';
import { InputRequiredDemo } from './required-demo';
import { InputRtlDemo } from './rtl-demo';

// Every demo with the accessible name of each of its inputs, in document order, and the names of its buttons.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, inputs: readonly string[], buttons: readonly string[]])[] = [
  ['input-basic', InputBasicDemo, ['Text'], []],
  ['input-field', InputFieldDemo, ['Username'], []],
  ['input-fieldgroup', InputFieldgroupDemo, ['Name', 'Email'], ['Reset', 'Submit']],
  ['input-disabled', InputDisabledDemo, ['Email'], []],
  ['input-invalid', InputInvalidDemo, ['Invalid Input'], []],
  ['input-file', InputFileDemo, ['Picture'], []],
  ['input-inline', InputInlineDemo, ['Search query'], ['Run search']],
  ['input-grid', InputGridDemo, ['First Name', 'Last Name'], []],
  ['input-required', InputRequiredDemo, ['Required Field *'], []],
  ['input-badge', InputBadgeDemo, ['Webhook URL Beta'], []],
  ['input-input-group', InputInputGroupDemo, ['Website URL'], []],
  ['input-button-group', InputButtonGroupDemo, ['Search'], ['Run search']],
  ['input-form', InputFormDemo, ['Name', 'Email', 'Phone', 'Address'], ['Cancel', 'Submit']],
  ['input-rtl', InputRtlDemo, ['مفتاح API'], []],
];

const inputsOf = (container: Element): HTMLInputElement[] => [...container.querySelectorAll('input')];
const nameOf = (input: HTMLInputElement): string =>
  (input.getAttribute('aria-label') ?? [...(input.labels ?? [])].map((label) => label.textContent).join(' ')).replace(/\s+/g, ' ').trim();

describe('input variant demos', () => {
  it.each(DEMOS)('%s draws its inputs with their names, and its buttons', async (_key, demo, inputs, buttons) => {
    const { container } = await render(demo);
    expect(inputsOf(container).map(nameOf)).toEqual(inputs);
    expect([...container.querySelectorAll('button:not([role=combobox])')].map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim())).toEqual(
      buttons,
    );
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
    } finally {
      fixture.destroy();
    }
  });

  it('takes typing in the field demo, and its label focuses the input', async () => {
    const user = userEvent.setup();
    await render(InputFieldDemo);
    const input = screen.getByRole('textbox', { name: 'Username' });
    await user.click(screen.getByText('Username'));
    expect(document.activeElement).toBe(input);
    await user.type(input, 'jordan');
    expect((input as HTMLInputElement).value).toBe('jordan');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
    expect(document.getElementById(input.getAttribute('aria-describedby')!.split(' ')[0])?.textContent).toContain('Choose a unique username');
  });

  it('disables the input of the disabled field and marks the field', async () => {
    const { container } = await render(InputDisabledDemo);
    const input = screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(container.querySelector('[data-slot=field]')!.hasAttribute('data-disabled')).toBe(true);
  });

  it('marks the input of the invalid field aria-invalid and the field data-invalid', async () => {
    const { container } = await render(InputInvalidDemo);
    expect(screen.getByRole('textbox', { name: 'Invalid Input' }).getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[data-slot=field]')!.hasAttribute('data-invalid')).toBe(true);
  });

  it('draws a file input in the file demo', async () => {
    const { container } = await render(InputFileDemo);
    expect(inputsOf(container)[0].type).toBe('file');
  });

  it('makes the input of the required demo required', async () => {
    await render(InputRequiredDemo);
    expect((screen.getByRole('textbox', { name: /Required Field/ }) as HTMLInputElement).required).toBe(true);
  });

  it('draws the input group with its prefix text and icon around the input', async () => {
    const { container } = await render(InputInputGroupDemo);
    const group = container.querySelector('[data-slot=input-group]')!;
    expect(group.textContent).toContain('https://');
    expect(group.querySelector('svg')).not.toBeNull();
    expect(group.querySelector('input')).toBe(screen.getByRole('textbox', { name: 'Website URL' }));
  });

  it('opens the country select of the form demo and picks a country', async () => {
    const user = userEvent.setup();
    await render(InputFormDemo);
    const trigger = screen.getByRole('combobox', { name: 'Country' });
    expect(trigger.textContent).toContain('United States');
    await user.click(trigger);
    await settle();
    // jsdom draws no top layer, so the open popover still counts as hidden to a role query.
    const list = document.getElementById(trigger.getAttribute('aria-controls')!)!;
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.hasAttribute('data-open')).toBe(true);
    await user.click(within(list).getByRole('option', { name: 'Canada', hidden: true }));
    await settle();
    expect(trigger.textContent).toContain('Canada');
  });

  it('keeps the reader on the page when the form demo submits', async () => {
    const user = userEvent.setup();
    const { container } = await render(InputFormDemo);
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Evil Rabbit');
    const submitted = new Promise<boolean>((resolve) => container.querySelector('form')!.addEventListener('submit', (event) => resolve(event.defaultPrevented)));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await submitted).toBe(true);
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(InputRtlDemo);
    expect(container.querySelector('[data-slot=field]')!.getAttribute('dir')).toBe('rtl');
    expect(inputsOf(container)[0].getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(InputRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const field = container.querySelector('[data-slot=field]')!;
    expect(field.getAttribute('dir')).toBe('rtl');
    expect(nameOf(inputsOf(container)[0])).toBe('מפתח API');

    preview.language.set('en');
    fixture.detectChanges();
    expect(field.getAttribute('dir')).toBe('ltr');
    expect(nameOf(inputsOf(container)[0])).toBe('API Key');
  });
});
