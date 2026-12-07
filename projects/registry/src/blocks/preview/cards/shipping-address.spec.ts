// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where a list opens
// is not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ShippingAddress } from './shipping-address';

const bridge = probeBridge();

const placeholders = [
  ['Street address', '123 Main Street'],
  ['Apt / Suite', 'Apt 4B'],
  ['City', 'San Francisco'],
  ['ZIP Code', '94102'],
] as const;

describe('ShippingAddress', () => {
  it('shows the header, every named field with its default, the checked default-address box, and both buttons', async () => {
    await render(ShippingAddress);
    expect(screen.getByText('Shipping Address')).toBeVisible();
    expect(screen.getByText('Where should we deliver?')).toBeVisible();
    for (const [name, placeholder] of placeholders) {
      expect(screen.getByRole('textbox', { name })).toHaveAttribute('placeholder', placeholder);
    }
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent('California');
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveTextContent('United States');
    expect(screen.getByRole('checkbox', { name: 'Save as default address' })).toHaveAttribute('aria-checked', 'true');
    const cancel = screen.getByRole('button', { name: 'Cancel shipping address' });
    expect(cancel).toHaveTextContent(/^Cancel$/);
    expect([cancel.getAttribute('data-variant'), cancel.getAttribute('data-size')]).toEqual(['outline', 'sm']);
    const save = screen.getByRole('button', { name: 'Save Address' });
    expect([save.getAttribute('data-variant'), save.getAttribute('data-size')]).toEqual(['default', 'sm']);
  });

  it('is agent-ready, and the save button and the default-address box answer to their own names', async () => {
    const { fixture } = await render(ShippingAddress);
    const ready = await checkAgentReady(bridge, fixture, 'shipping-address');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([9, 19]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Street address'],
      ['input', 'Apt / Suite'],
      ['input', 'City'],
      ['select', 'State'],
      ['input', 'ZIP Code'],
      ['select', 'Country'],
      ['checkbox', 'Save as default address'],
      ['button', 'Cancel shipping address'],
      ['button', 'Save Address'],
    ]);
  });

  it('takes every text field, the state and the country from an agent', async () => {
    await render(ShippingAddress);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Street address', action: 'setValue', args: ['1 Infinite Loop'] },
        { ref: 'Apt / Suite', action: 'setValue', args: ['Suite 2'] },
        { ref: 'City', action: 'setValue', args: ['Austin'] },
        { ref: 'State', action: 'setValue', args: ['Texas'] },
        { ref: 'ZIP Code', action: 'setValue', args: ['73301'] },
        { ref: 'Country', action: 'setValue', args: ['Canada'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Street address' })).toHaveValue('1 Infinite Loop');
    expect(screen.getByRole('textbox', { name: 'Apt / Suite' })).toHaveValue('Suite 2');
    expect(screen.getByRole('textbox', { name: 'City' })).toHaveValue('Austin');
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent('Texas');
    expect(screen.getByRole('textbox', { name: 'ZIP Code' })).toHaveValue('73301');
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveTextContent('Canada');
  });

  it('takes every text field that a person types', async () => {
    await render(ShippingAddress);
    for (const [name] of placeholders) {
      const field = screen.getByRole('textbox', { name });
      await userEvent.type(field, `typed ${name}`);
      expect(field).toHaveValue(`typed ${name}`);
    }
  });

  it.for([
    ['State', ['California', 'New York', 'Texas'], 'New York'],
    ['Country', ['United States', 'Canada', 'United Kingdom'], 'Canada'],
  ] as const)('offers the %s options when a person opens the list, and takes the second one', async ([name, labels, second]) => {
    await render(ShippingAddress);
    const trigger = screen.getByRole('combobox', { name });
    await userEvent.click(trigger);
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual(labels);
    await userEvent.click(options[1]!);
    expect(trigger).toHaveTextContent(second);
  });

  it('clears the default-address box for an agent, and sets it again on Space', async () => {
    await render(ShippingAddress);
    const box = screen.getByRole('checkbox', { name: 'Save as default address' });
    const result = await bridge.agent.act({
      steps: [{ ref: 'Save as default address', action: 'setChecked', args: [false] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(box).toHaveAttribute('aria-checked', 'false');
    box.focus();
    await userEvent.keyboard(' ');
    expect(box).toHaveAttribute('aria-checked', 'true');
  });

  it.for(['Cancel shipping address', 'Save Address'])('lets an agent press %s by its name, and the box keeps its state', async (label) => {
    await render(ShippingAddress);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'Save as default address' })).toHaveAttribute('aria-checked', 'true');
  });
});
