// The demos of the number field page, as a reader sees them: each control with its name and its
// formatted number, the buttons and the quick amounts, and each demo clean through ui-sdk's bridge
// (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { NumberFieldDemo } from '../number-field-demo';
import { NumberFieldButtonsEndDemo } from './buttons-end-demo';
import { NumberFieldCurrencyDemo } from './currency-demo';
import { NumberFieldDisabledDemo } from './disabled-demo';
import { NumberFieldFormatsDemo } from './formats-demo';
import { NumberFieldScrubDemo } from './scrub-demo';

// Every demo with the name and the text of each of its controls.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, controls: Readonly<Record<string, string>>])[] = [
  ['number-field', NumberFieldDemo, { Guests: '2' }],
  ['number-field-currency', NumberFieldCurrencyDemo, { Amount: '$25.00' }],
  ['number-field-formats', NumberFieldFormatsDemo, { Discount: '15%', Weight: '2.5 kg' }],
  ['number-field-buttons-end', NumberFieldButtonsEndDemo, { Delay: '250' }],
  ['number-field-scrub', NumberFieldScrubDemo, { 'Horizontal place': '24', 'Vertical place': '40', Width: '320', Height: '180' }],
  ['number-field-disabled', NumberFieldDisabledDemo, { Tickets: '3', Seats: '5' }],
];

const control = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('number field demos', () => {
  it.each(DEMOS)('%s draws its controls with their names and formatted numbers', async (_key, demo, controls) => {
    const { getAllByRole } = await render(demo);
    expect(getAllByRole('textbox')).toHaveLength(Object.keys(controls).length);
    // Intl writes a no-break space in some formats.
    for (const [name, text] of Object.entries(controls)) expect(control(name).value.replace(/ /g, ' ')).toBe(text);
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

  it('adds a quick amount, and stops at the limit', async () => {
    const user = userEvent.setup();
    await render(NumberFieldCurrencyDemo);
    await user.click(button('+$50'));
    expect(control('Amount').value).toBe('$75.00');
    await user.clear(control('Amount'));
    await user.type(control('Amount'), '950{Enter}');
    expect(['+$10', '+$50', '+$100'].map((name) => button(name).hasAttribute('data-disabled'))).toEqual([false, false, true]);
    await user.click(button('+$50'));
    expect(control('Amount').value).toBe('$1,000.00');
  });

  it('steps a percent by five, and a step of the demo with the buttons at the end by 50', async () => {
    const user = userEvent.setup();
    const formats = await render(NumberFieldFormatsDemo);
    await user.click(control('Discount'));
    await user.keyboard('{ArrowUp}');
    expect(control('Discount').value).toBe('20%');
    formats.fixture.destroy();
    TestBed.resetTestingModule();
    await render(NumberFieldButtonsEndDemo);
    await user.click(button('Increase'));
    expect(control('Delay').value).toBe('300');
  });

  it('keeps the number of a disabled and of a read-only field', async () => {
    const user = userEvent.setup();
    const { getAllByRole } = await render(NumberFieldDisabledDemo);
    for (const more of getAllByRole('button', { name: 'Increase' })) await user.click(more);
    expect([control('Tickets').value, control('Seats').value]).toEqual(['3', '5']);
    expect([control('Tickets').disabled, control('Seats').readOnly]).toEqual([true, true]);
  });
});
