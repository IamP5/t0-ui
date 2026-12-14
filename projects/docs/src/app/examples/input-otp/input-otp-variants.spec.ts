// The variant demos of the input OTP page, as a reader sees them: each code input with its name, its slots and
// the characters they show, the behaviour each demo shows, and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { InputOtpAlphanumericDemo } from './alphanumeric-demo';
import { InputOtpControlledDemo } from './controlled-demo';
import { InputOtpDisabledDemo } from './disabled-demo';
import { InputOtpFormDemo } from './form-demo';
import { InputOtpFourDigitsDemo } from './four-digits-demo';
import { InputOtpInvalidDemo } from './invalid-demo';
import { InputOtpPatternDemo } from './pattern-demo';
import { InputOtpRtlDemo } from './rtl-demo';
import { InputOtpSeparatorDemo } from './separator-demo';
import { InputOtpShakeDemo } from './shake-demo';

// The input's accessible name, the characters its slots show in order ('' for an empty slot), and how many separators it draws.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, slots: string, separators: number])[] = [
  ['input-otp-pattern', InputOtpPatternDemo, 'Digits Only', '______', 0],
  ['input-otp-separator', InputOtpSeparatorDemo, 'Code in three pairs', '______', 2],
  ['input-otp-disabled', InputOtpDisabledDemo, 'Disabled code', '123456', 1],
  ['input-otp-controlled', InputOtpControlledDemo, 'One-time password', '______', 0],
  ['input-otp-invalid', InputOtpInvalidDemo, 'Rejected code', '000000', 2],
  ['input-otp-four-digits', InputOtpFourDigitsDemo, 'PIN', '____', 0],
  ['input-otp-alphanumeric', InputOtpAlphanumericDemo, 'Letters and digits code', '______', 1],
  ['input-otp-form', InputOtpFormDemo, 'Verification code', '______', 1],
  ['input-otp-shake', InputOtpShakeDemo, 'Device code', '____', 0],
  ['input-otp-rtl', InputOtpRtlDemo, 'رمز التحقق', '123456', 0],
];

const slotsOf = (container: Element): string =>
  [...container.querySelectorAll('[data-slot="otp-input-slot"]')].map((slot) => slot.textContent!.trim() || '_').join('');

describe('input OTP variant demos', () => {
  it.each(DEMOS)('%s draws its named input, its slots and its separators', async (_key, demo, name, slots, separators) => {
    const { container } = await render(demo);
    expect(screen.getByRole('textbox', { name })).toBeTruthy();
    expect(slotsOf(container)).toBe(slots);
    expect(container.querySelectorAll('[data-slot="otp-input-separator"]')).toHaveLength(separators);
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
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('keeps only the digits typed into the digits-only input', async () => {
    const { container } = await render(InputOtpPatternDemo);
    await userEvent.type(screen.getByRole('textbox', { name: 'Digits Only' }), 'a1b2c3');
    expect(slotsOf(container)).toBe('123___');
  });

  it('keeps letters and digits typed into the alphanumeric input', async () => {
    const { container } = await render(InputOtpAlphanumericDemo);
    await userEvent.type(screen.getByRole('textbox', { name: 'Letters and digits code' }), 'a1-B2');
    expect(slotsOf(container)).toBe('a1B2__');
  });

  it('fills the four-digit input with four characters and no more', async () => {
    const { container } = await render(InputOtpFourDigitsDemo);
    const input = screen.getByRole('textbox', { name: 'PIN' }) as HTMLInputElement;
    await userEvent.type(input, '1234');
    expect(slotsOf(container)).toBe('1234');
    expect(input.maxLength).toBe(4);
    expect(container.querySelector('[data-slot="otp-input"]')!.hasAttribute('data-complete')).toBe(true);
  });

  it('refuses a wrong code, keeps it in the slots, and clears the error on the next edit', async () => {
    const { container } = await render(InputOtpShakeDemo);
    const input = screen.getByRole('textbox', { name: 'Device code' });
    const part = container.querySelector('[t0OTPInput]')!;
    await userEvent.type(input, '1111');
    expect(slotsOf(container)).toBe('1111');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(part.hasAttribute('data-shake')).toBe(true);
    await userEvent.type(input, '{Backspace}');
    expect(input.getAttribute('aria-invalid')).toBe(null);
  });

  it('disables the input of the disabled demo', async () => {
    await render(InputOtpDisabledDemo);
    expect((screen.getByRole('textbox', { name: 'Disabled code' }) as HTMLInputElement).disabled).toBe(true);
  });

  it('writes what is typed below the controlled input', async () => {
    await render(InputOtpControlledDemo);
    expect(screen.getByText('Enter your one-time password.')).toBeTruthy();
    await userEvent.type(screen.getByRole('textbox', { name: 'One-time password' }), '4821');
    expect(screen.getByText('You entered: 4821')).toBeTruthy();
  });

  it('marks every slot of the invalid demo, and draws the error ring on each group', async () => {
    const { container } = await render(InputOtpInvalidDemo);
    const slots = [...container.querySelectorAll('[data-slot="otp-input-slot"]')];
    expect(slots.every((slot) => slot.getAttribute('aria-invalid') === 'true')).toBe(true);
    expect(container.querySelector('[data-slot="otp-input-group"]')!.className).toContain('has-aria-invalid:ring-3');
  });

  it('draws the form demo with larger slots and a required input', async () => {
    const { container } = await render(InputOtpFormDemo);
    expect((screen.getByRole('textbox', { name: 'Verification code' }) as HTMLInputElement).required).toBe(true);
    expect(container.querySelector('[data-slot="otp-input-group"]')!.className).toContain('*:data-[slot=otp-input-slot]:h-12');
    expect(screen.getByRole('button', { name: 'Resend Code' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Verify' })).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(InputOtpRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const field = container.querySelector('[data-slot="field"]')!;
    expect(field.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('textbox', { name: 'קוד אימות' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(field.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('textbox', { name: 'Verification code' })).toBeTruthy();
  });
});
