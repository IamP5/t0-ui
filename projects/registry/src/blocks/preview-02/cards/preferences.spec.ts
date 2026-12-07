// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where the currency
// list opens is not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Preferences } from './preferences';

const bridge = probeBridge();

const CURRENCIES = ['USD — United States Dollar', 'EUR — Euro', 'GBP — British Pound', 'JPY — Japanese Yen'];

const SWITCHES = [
  ['Public Statistics', 'Allow others to see your total stream count and listening activity'],
  ['Email Notifications', 'Monthly royalty reports and distribution updates'],
] as const;

describe('Preferences', () => {
  it('shows the header, the close button, USD picked, both switches on with their descriptions, and the footer buttons', async () => {
    await render(Preferences);
    expect(screen.getByText('Preferences')).toBeVisible();
    expect(screen.getByText('Manage your account settings and notifications.')).toBeVisible();
    const close = screen.getByRole('button', { name: 'Close preferences' });
    expect([close.getAttribute('data-variant'), close.getAttribute('data-size')]).toEqual(['ghost', 'icon-sm']);
    expect(close).toHaveClass('bg-muted');
    expect(screen.getByRole('combobox', { name: 'Default Currency' })).toHaveTextContent('USD — United States Dollar');
    for (const [name, description] of SWITCHES) {
      const toggle = screen.getByRole('switch', { name });
      expect(toggle).toHaveAttribute('aria-checked', 'true');
      expect(toggle).toHaveAccessibleDescription(description);
    }
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Save Preferences for account' })).toHaveClass('ml-auto');
    expect(screen.getByRole('button', { name: 'Save Preferences for account' })).toHaveTextContent(/^Save Preferences$/);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Preferences);
    const ready = await checkAgentReady(bridge, fixture, 'preferences');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 9]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Close preferences'],
      ['select', 'Default Currency'],
      ['switch', 'Public Statistics'],
      ['switch', 'Email Notifications'],
      ['button', 'Reset'],
      ['button', 'Save Preferences for account'],
    ]);
  });

  it('takes a currency that an agent picks by its text', async () => {
    await render(Preferences);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Default Currency', action: 'setValue', args: ['GBP — British Pound'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Default Currency' })).toHaveTextContent('GBP — British Pound');
  });

  it('offers the four currencies when a person opens the list, and takes the last one', async () => {
    await render(Preferences);
    const trigger = screen.getByRole('combobox', { name: 'Default Currency' });
    await userEvent.click(trigger);
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual(CURRENCIES);
    await userEvent.click(options[3]!);
    expect(trigger).toHaveTextContent('JPY — Japanese Yen');
  });

  it.for(SWITCHES.map(([name]) => name))('turns %s off for an agent, and on again on Space', async (name) => {
    await render(Preferences);
    const toggle = screen.getByRole('switch', { name });
    const result = await bridge.agent.act({ steps: [{ ref: name, action: 'setChecked', args: [false] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    toggle.focus();
    await userEvent.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it.for(['Close preferences', 'Reset', 'Save Preferences for account'])('lets an agent press %s by its name', async (name) => {
    await render(Preferences);
    const result = await bridge.agent.act({ steps: [{ ref: name, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
