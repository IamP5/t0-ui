// The variant demos of the radio group page, as a reader sees them: each group with its radios, their names
// and which one is chosen, the behaviour each demo shows, and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { RadioGroupChoiceCardDemo } from './choice-card-demo';
import { RadioGroupDescriptionDemo } from './description-demo';
import { RadioGroupDisabledDemo } from './disabled-demo';
import { RadioGroupFieldsetDemo } from './fieldset-demo';
import { RadioGroupInvalidDemo } from './invalid-demo';
import { RadioGroupIndicatorDemo } from './indicator-demo';
import { RadioGroupRtlDemo } from './rtl-demo';

// The group's name, then every radio of the demo in document order with its accessible name; `checked` is the chosen one.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, group: string, radios: readonly (string | RegExp)[], checked: number])[] = [
  ['radio-group-description', RadioGroupDescriptionDemo, 'Density', ['Default', 'Comfortable', 'Compact'], 1],
  ['radio-group-choice-card', RadioGroupChoiceCardDemo, 'Plan', [/^Plus/, /^Pro/, /^Enterprise/], 0],
  [
    'radio-group-fieldset',
    RadioGroupFieldsetDemo,
    'Subscription Plan',
    ['Monthly ($9.99/month)', 'Yearly ($99.99/year)', 'Lifetime ($299.99)'],
    0,
  ],
  ['radio-group-disabled', RadioGroupDisabledDemo, 'Options', ['Disabled', 'Option 2', 'Option 3'], 1],
  ['radio-group-invalid', RadioGroupInvalidDemo, 'Notification Preferences', ['Email only', 'SMS only', 'Both Email & SMS'], 0],
  ['radio-group-indicator', RadioGroupIndicatorDemo, 'Delivery', [/^Standard/, /^Express/, /^Evening/, /^Pickup/], 0],
  ['radio-group-rtl', RadioGroupRtlDemo, 'الكثافة', ['افتراضي', 'مريح', 'مضغوط'], 1],
];

describe('radio group variant demos', () => {
  it.each(DEMOS)('%s draws its group and radios with their names and the chosen one', async (_key, demo, group, radios, checked) => {
    await render(demo);
    expect(screen.getByRole('radiogroup', { name: group })).toBeTruthy();
    const all = screen.getAllByRole('radio');
    expect(all).toHaveLength(radios.length);
    for (const [i, radio] of all.entries()) {
      expect(screen.getByRole('radio', { name: radios[i] }), `radio ${i}`).toBe(radio);
      expect(radio.getAttribute('aria-checked'), `radio ${i}`).toBe(String(i === checked));
    }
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

  it('chooses a radio from a click on its label, and moves with the arrow keys', async () => {
    await render(RadioGroupDescriptionDemo);
    const compact = screen.getByRole('radio', { name: 'Compact' });
    await userEvent.click(screen.getByText('Compact'));
    expect(compact.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Comfortable' }).getAttribute('aria-checked')).toBe('false');

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: 'Comfortable' }).getAttribute('aria-checked')).toBe('true');
  });

  it('chooses a choice card from a click anywhere on the card', async () => {
    await render(RadioGroupChoiceCardDemo);
    await userEvent.click(screen.getByText('For growing businesses.'));
    expect(screen.getByRole('radio', { name: /^Pro/ }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: /^Plus/ }).getAttribute('aria-checked')).toBe('false');
  });

  it('chooses a plan in the fieldset', async () => {
    await render(RadioGroupFieldsetDemo);
    await userEvent.click(screen.getByText('Lifetime ($299.99)'));
    expect(screen.getByRole('radio', { name: 'Lifetime ($299.99)' }).getAttribute('aria-checked')).toBe('true');
  });

  it('keeps the disabled radio unchosen and marks its field disabled', async () => {
    const { container } = await render(RadioGroupDisabledDemo);
    const disabled = screen.getByRole('radio', { name: 'Disabled' });
    expect(disabled.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(disabled);
    expect(disabled.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('radio', { name: 'Option 2' }).getAttribute('aria-checked')).toBe('true');
  });

  it('marks every invalid radio and its field invalid', async () => {
    const { container } = await render(RadioGroupInvalidDemo);
    for (const radio of screen.getAllByRole('radio')) expect(radio.getAttribute('aria-invalid')).toBe('true');
    for (const field of container.querySelectorAll('[t0Field]')) expect(field.hasAttribute('data-invalid')).toBe(true);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(RadioGroupRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const group = screen.getByRole('radiogroup', { name: 'צפיפות' });
    expect(group.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('radio', { name: 'נוח' }).getAttribute('aria-checked')).toBe('true');

    preview.language.set('en');
    fixture.detectChanges();
    expect(group.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('radiogroup', { name: 'Density' })).toBe(group);
    expect(screen.getByRole('radio', { name: 'Comfortable' }).getAttribute('aria-checked')).toBe('true');
  });
});
