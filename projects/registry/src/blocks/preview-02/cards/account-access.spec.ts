import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { AccountAccess } from './account-access';

const bridge = probeBridge();

const password = () => screen.getByLabelText<HTMLInputElement>('Current Password');

describe('AccountAccess', () => {
  it('shows the header, both credentials, the forgot link, the update button and the danger zone link', async () => {
    await render(AccountAccess);
    expect(screen.getByText('Account Access')).toBeVisible();
    expect(screen.getByText('Update your credentials or re-authenticate.')).toBeVisible();

    const email = screen.getByRole('textbox', { name: 'Email Address' });
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveValue('artist@studio.inc');
    expect(password()).toHaveAttribute('type', 'password');
    expect(password()).toHaveValue('password123');

    expect(screen.getByRole('link', { name: 'Forgot?' })).toHaveAttribute('href', '#');
    const update = screen.getByRole('button', { name: 'Update Security' });
    expect(update).toHaveAttribute('data-variant', 'default');
    expect(update.querySelector('svg.lucide-lock-keyhole')).toHaveAttribute('aria-hidden', 'true');

    const danger = screen.getByRole('link', { name: 'Danger Zone Archive account and remove catalog' });
    expect(danger).toHaveAttribute('href', '#');
    expect(danger).toHaveAttribute('data-variant', 'muted');
    expect(danger.querySelector('svg.text-destructive')).toHaveAttribute('aria-hidden', 'true');
    expect(danger.querySelector('svg.size-4')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is agent-ready, and the password is secret to an agent', async () => {
    const { fixture } = await render(AccountAccess);
    const ready = await checkAgentReady(bridge, fixture, 'account-access');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 7]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']])).toEqual([
      ['input', 'Email Address', 'artist@studio.inc'],
      ['button', 'Forgot?', undefined],
      ['input', 'Current Password', '[redacted]'],
      ['button', 'Update Security', undefined],
      ['button', 'Danger Zone Archive account and remove catalog', undefined],
    ]);
  });

  it('takes an email from an agent and from the keyboard', async () => {
    await render(AccountAccess);
    const email = screen.getByRole('textbox', { name: 'Email Address' });
    const result = await bridge.agent.act({
      steps: [{ ref: 'Email Address', action: 'setValue', args: ['band@studio.inc'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(email).toHaveValue('band@studio.inc');
    await userEvent.clear(email);
    await userEvent.type(email, 'solo@studio.inc');
    expect(email).toHaveValue('solo@studio.inc');
  });

  it('takes a password from an agent and from the keyboard', async () => {
    await render(AccountAccess);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Current Password', action: 'setValue', args: ['hunter2'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(password()).toHaveValue('hunter2');
    await userEvent.type(password(), '!');
    expect(password()).toHaveValue('hunter2!');
  });

  it.for(['Forgot?', 'Update Security', 'Danger Zone'])('lets an agent press %s by its text', async (label) => {
    await render(AccountAccess);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(password()).toHaveValue('password123');
  });
});
