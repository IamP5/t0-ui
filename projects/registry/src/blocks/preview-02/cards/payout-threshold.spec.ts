// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where the currency
// list opens and where the slider thumb sits on the track are not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { PayoutThreshold } from './payout-threshold';

const bridge = probeBridge();

const currency = () => screen.getByRole('combobox', { name: 'Preferred Currency' });
const slider = () => screen.getByRole('slider', { name: 'Minimum Payout Amount' });
const shownAmount = () => screen.getByText(/^\$\d+\.\d\d$/);

describe('PayoutThreshold', () => {
  it('shows the header, the close button, the currency, the amount with its bounds, the notes and the save button', async () => {
    await render(PayoutThreshold);
    expect(screen.getByText('Payout Threshold')).toBeVisible();
    expect(screen.getByText('Set the minimum balance required before a payout is triggered.')).toBeVisible();
    const close = screen.getByRole('button', { name: 'Close payout threshold' });
    expect([close.getAttribute('data-variant'), close.getAttribute('data-size')]).toEqual(['ghost', 'icon-sm']);
    expect(close.querySelector('svg.lucide-x')).toHaveAttribute('aria-hidden', 'true');

    expect(currency()).toHaveTextContent('USD — United States Dollar');
    expect(shownAmount()).toHaveTextContent('$2500.00');
    expect(slider()).toHaveValue('2500');
    expect([slider().getAttribute('min'), slider().getAttribute('max'), slider().getAttribute('step')]).toEqual([
      '50',
      '10000',
      '50',
    ]);
    expect(screen.getByText('$50 (MIN)')).toBeVisible();
    expect(screen.getByText('$10,000 (MAX)')).toBeVisible();

    const notes = screen.getByRole('textbox', { name: 'Notes' });
    expect(notes).toHaveValue('');
    expect(notes).toHaveAttribute('placeholder', 'Add any notes for this payout configuration...');
    expect(screen.getByRole('button', { name: 'Save Threshold' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(PayoutThreshold);
    const ready = await checkAgentReady(bridge, fixture, 'payout-threshold');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 9]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']])).toEqual([
      ['button', 'Close payout threshold', undefined],
      ['select', 'Preferred Currency', 'usd'],
      ['slider', 'Minimum Payout Amount', [2500]],
      ['textarea', 'Notes', ''],
      ['button', 'Save Threshold', undefined],
    ]);
  });

  it('takes a currency that an agent picks by its text', async () => {
    await render(PayoutThreshold);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Preferred Currency', action: 'setValue', args: ['GBP — British Pound'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(currency()).toHaveTextContent('GBP — British Pound');
  });

  it('offers the four currencies when a person opens the list, and takes the one clicked', async () => {
    await render(PayoutThreshold);
    await userEvent.click(currency());
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      'USD — United States Dollar',
      'EUR — Euro',
      'GBP — British Pound',
      'JPY — Japanese Yen',
    ]);
    await userEvent.click(options[3]!);
    expect(currency()).toHaveTextContent('JPY — Japanese Yen');
  });

  it('shows the amount an agent sets on the slider, with two decimals', async () => {
    await render(PayoutThreshold);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Minimum Payout Amount', action: 'setValue', args: [7350] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(shownAmount()).toHaveTextContent('$7350.00');
    expect(slider()).toHaveValue('7350');
  });

  it('moves the amount one step of $50 per arrow key, and to the bounds on Home and End', async () => {
    await render(PayoutThreshold);
    slider().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(shownAmount()).toHaveTextContent('$2550.00');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(shownAmount()).toHaveTextContent('$2450.00');
    await userEvent.keyboard('{Home}');
    expect(shownAmount()).toHaveTextContent('$50.00');
    await userEvent.keyboard('{End}');
    expect(shownAmount()).toHaveTextContent('$10000.00');
  });

  it('takes notes from an agent and from the keyboard', async () => {
    await render(PayoutThreshold);
    const notes = screen.getByRole('textbox', { name: 'Notes' });
    const result = await bridge.agent.act({ steps: [{ ref: 'Notes', action: 'setValue', args: ['Monthly'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(notes).toHaveValue('Monthly');
    await userEvent.type(notes, ' payout');
    expect(notes).toHaveValue('Monthly payout');
  });

  it.for(['Close payout threshold', 'Save Threshold'])('lets an agent press %s by its name, and the amount stays', async (label) => {
    await render(PayoutThreshold);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(shownAmount()).toHaveTextContent('$2500.00');
  });
});
