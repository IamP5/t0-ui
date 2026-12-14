// The demos of the password field page, as a reader sees them: each control with its name and whether
// its password is shown, the rules that follow the typing, the Caps Lock text, and each demo clean
// through ui-sdk's bridge (K5). Every password in this file is made up.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PasswordFieldDemo } from '../password-field-demo';
import { PasswordFieldCapsLockDemo } from './caps-lock-demo';
import { PasswordFieldDisabledDemo } from './disabled-demo';
import { PasswordFieldNewPasswordDemo } from './new-password-demo';
import { PasswordFieldStrengthDemo } from './strength-demo';
import { PasswordFieldVisibleDemo } from './visible-demo';

// Every demo with the name of its control, the type it has at first and what it tells a password manager.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, type: string, autocomplete: string])[] = [
  ['password-field', PasswordFieldDemo, 'Password', 'password', 'current-password'],
  ['password-field-new-password', PasswordFieldNewPasswordDemo, 'New password', 'password', 'new-password'],
  ['password-field-strength', PasswordFieldStrengthDemo, 'New password', 'password', 'new-password'],
  ['password-field-caps-lock', PasswordFieldCapsLockDemo, 'Passphrase', 'password', 'current-password'],
  ['password-field-visible', PasswordFieldVisibleDemo, 'Wi-Fi password', 'text', 'off'],
  ['password-field-disabled', PasswordFieldDisabledDemo, 'Password', 'password', 'current-password'],
];

const toggle = () => screen.getByRole('button', { name: 'Show password' });

describe('password field demos', () => {
  it.each(DEMOS)('%s draws its control with a name and a button', async (_key, demo, name, type, autocomplete) => {
    await render(demo);
    const control = screen.getByLabelText<HTMLInputElement>(name, { selector: 'input' });
    expect([control.type, control.autocomplete]).toEqual([type, autocomplete]);
    expect(toggle().getAttribute('aria-pressed')).toBe(String(type === 'text'));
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

  it('marks each rule of a new password as it is met, in text and with its icon', async () => {
    const user = userEvent.setup();
    const { container } = await render(PasswordFieldNewPasswordDemo);
    const rules = () =>
      [...container.querySelectorAll('li')].map((rule) => {
        const icon = rule.querySelector('svg:not([data-swap])')!.hasAttribute('lucideCircleCheck');
        return [rule.textContent!.replace(/\s+/g, ' ').trim(), icon];
      });
    expect(rules()).toEqual([
      ['At least 8 characters (not met)', false],
      ['A number (not met)', false],
      ['A capital letter (not met)', false],
    ]);
    const control = screen.getByLabelText('New password');
    await user.type(control, 'Made-up');
    expect(rules().map(([, met]) => met)).toEqual([false, false, true]);
    await user.type(control, '42');
    expect(rules()).toEqual([
      ['At least 8 characters (met)', true],
      ['A number (met)', true],
      ['A capital letter (met)', true],
    ]);
  });

  it('says how strong a new password is, in a word and to a screen reader', async () => {
    const user = userEvent.setup();
    await render(PasswordFieldStrengthDemo);
    const meter = screen.getByRole('meter', { name: 'Strength' });
    const level = () => [meter.getAttribute('aria-valuetext'), meter.getAttribute('data-level')];
    expect(level()).toEqual(['Weak', 'critical']);
    const control = screen.getByLabelText('New password');
    await user.type(control, '42');
    expect(level()).toEqual(['Good', 'good']);
    await user.type(control, '-again');
    expect(level()).toEqual(['Strong', 'good']);
    await user.clear(control);
    expect(level()).toEqual(['None', 'critical']);
  });

  it('describes the control of a new password by its rules', async () => {
    const { container } = await render(PasswordFieldNewPasswordDemo);
    const described = screen.getByLabelText('New password').getAttribute('aria-describedby');
    expect(described).toBeTruthy();
    expect(container.querySelector('ul')!.id).toBe(described);
  });

  it('says so while Caps Lock is on', async () => {
    const user = userEvent.setup();
    await render(PasswordFieldCapsLockDemo);
    await user.click(screen.getByLabelText('Passphrase'));
    await user.keyboard('{CapsLock}a');
    expect(screen.getByText('Caps Lock is on.')).toBeTruthy();
    await user.keyboard('{CapsLock}a');
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
  });
});
