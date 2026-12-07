// jsdom has no layout, so the one column below md and the two columns from md are not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ReceivingMethod } from './receiving-method';

const bridge = probeBridge();

const bank = () => screen.getByRole('radio', { name: 'Bank Transfer SWIFT / IBAN' });
const paypal = () => screen.getByRole('radio', { name: 'PayPal Instant Payout' });
const checked = () => [bank().getAttribute('aria-checked'), paypal().getAttribute('aria-checked')];

describe('ReceivingMethod', () => {
  it('shows the header, the close button, the holder, both methods with bank chosen, the IBAN field and a disabled save', async () => {
    await render(ReceivingMethod);
    expect(screen.getByText('Payout Preferences')).toBeVisible();
    expect(screen.getByText('Receiving Method', { selector: '[data-slot="card-title"]' })).toBeVisible();
    const close = screen.getByRole('button', { name: 'Close receiving method' });
    expect([close.getAttribute('data-variant'), close.getAttribute('data-size')]).toEqual(['ghost', 'icon-sm']);
    expect(close.querySelector('svg.lucide-x')).toHaveAttribute('aria-hidden', 'true');

    expect(screen.getByRole('textbox', { name: 'Account Holder Name' })).toHaveValue('Synthetic Horizons Music LLC');
    expect(screen.getByRole('group', { name: 'Receiving Method' })).toContainElement(
      screen.getByRole('radiogroup', { name: 'Receiving Method' }),
    );
    expect(checked()).toEqual(['true', 'false']);
    const iban = screen.getByRole('textbox', { name: 'IBAN / Account Number' });
    expect(iban).toHaveValue('');
    expect(iban).toHaveAttribute('placeholder', 'DE89 3704 0044 ....');

    const save = screen.getByRole('button', { name: 'Save Payout Settings' });
    expect(save).toHaveAttribute('data-variant', 'default');
    expect(save).toBeDisabled();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(ReceivingMethod);
    const ready = await checkAgentReady(bridge, fixture, 'receiving-method');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 6]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']])).toEqual([
      ['button', 'Close receiving method', undefined],
      ['input', 'Account Holder Name', 'Synthetic Horizons Music LLC'],
      ['radio', 'Receiving Method', 'bank'],
      ['input', 'IBAN / Account Number', ''],
      ['button', 'Save Payout Settings', undefined],
    ]);
  });

  it('takes the holder and the IBAN from an agent', async () => {
    await render(ReceivingMethod);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Account Holder Name', action: 'setValue', args: ['Night Owl Records'] },
        { ref: 'IBAN / Account Number', action: 'setValue', args: ['DE89 3704 0044 0532 0130 00'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Account Holder Name' })).toHaveValue('Night Owl Records');
    expect(screen.getByRole('textbox', { name: 'IBAN / Account Number' })).toHaveValue('DE89 3704 0044 0532 0130 00');
  });

  it.for(['Account Holder Name', 'IBAN / Account Number'])('takes %s from the keyboard', async (name) => {
    await render(ReceivingMethod);
    const field = screen.getByRole('textbox', { name });
    await userEvent.clear(field);
    await userEvent.type(field, `typed ${name}`);
    expect(field).toHaveValue(`typed ${name}`);
  });

  it('takes PayPal from an agent', async () => {
    await render(ReceivingMethod);
    const result = await bridge.agent.act({ steps: [{ ref: 'Receiving Method', action: 'setValue', args: ['paypal'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(checked()).toEqual(['false', 'true']);
  });

  it('moves the choice with the arrow keys', async () => {
    await render(ReceivingMethod);
    bank().focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(checked()).toEqual(['false', 'true']);
    expect(paypal()).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(checked()).toEqual(['true', 'false']);
  });

  it('chooses a method when a person clicks anywhere on its card', async () => {
    await render(ReceivingMethod);
    await userEvent.click(screen.getByText('Instant Payout'));
    expect(checked()).toEqual(['false', 'true']);
    await userEvent.click(screen.getByText('Bank Transfer'));
    expect(checked()).toEqual(['true', 'false']);
  });

  it('lets an agent press Close, and refuses to press the disabled save', async () => {
    await render(ReceivingMethod);
    expect((await bridge.agent.act({ steps: [{ ref: 'Close receiving method', action: 'press' }] })).ok).toBe(true);
    expect((await bridge.agent.act({ steps: [{ ref: 'Save Payout Settings', action: 'press' }] })).ok).toBe(false);
  });
});
