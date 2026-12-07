// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where the role list
// opens (below the trigger, at its end) is not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { InviteTeam } from './invite-team';

const bridge = probeBridge();

const row = (member: number) => ({
  email: screen.getByRole('textbox', { name: `Email of member ${member}` }),
  role: screen.getByRole('combobox', { name: `Role of member ${member}` }),
});

describe('InviteTeam', () => {
  it('shows the header, both invites with their roles, the add button, the invite link, and the send button', async () => {
    const { container } = await render(InviteTeam);
    expect(screen.getByText('Invite Team')).toBeVisible();
    expect(screen.getByText('Add members to your workspace')).toBeVisible();

    expect(row(1).email).toHaveValue('alex@example.com');
    expect(row(1).role).toHaveTextContent('Editor');
    expect(row(2).email).toHaveValue('sam@example.com');
    expect(row(2).role).toHaveTextContent('Viewer');

    const add = screen.getByRole('button', { name: 'Add another' });
    expect(add).toHaveAttribute('data-variant', 'outline');
    expect(add.querySelector('svg[data-icon="inline-start"]')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[data-slot="separator"]')).not.toBeNull();

    const link = screen.getByRole('textbox', { name: 'Or share invite link' });
    expect(link).toHaveValue('https://app.co/invite/x8f2k');
    expect(link).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Copy link' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Send Invites' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and sending the invites asks a person first', async () => {
    const { fixture } = await render(InviteTeam);
    const ready = await checkAgentReady(bridge, fixture, 'invite-team');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([8, 15]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['input', 'Email of member 1', undefined],
      ['select', 'Role of member 1', undefined],
      ['input', 'Email of member 2', undefined],
      ['select', 'Role of member 2', undefined],
      ['button', 'Add another', undefined],
      ['input', 'Or share invite link', undefined],
      ['button', 'Copy link', undefined],
      ['button', 'Send Invites', 'Sends an invite to each member in the list'],
    ]);
  });

  it('takes an email for one member from an agent and leaves the other', async () => {
    await render(InviteTeam);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Email of member 2', action: 'setValue', args: ['kim@example.com'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(row(1).email).toHaveValue('alex@example.com');
    expect(row(2).email).toHaveValue('kim@example.com');
  });

  it('takes an email that a person types', async () => {
    await render(InviteTeam);
    await userEvent.clear(row(1).email);
    await userEvent.type(row(1).email, 'lee@example.com');
    expect(row(1).email).toHaveValue('lee@example.com');
  });

  it('takes a role for one member from an agent and leaves the other', async () => {
    await render(InviteTeam);
    const result = await bridge.agent.act({ steps: [{ ref: 'Role of member 1', action: 'setValue', args: ['Admin'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(row(1).role).toHaveTextContent('Admin');
    expect(row(2).role).toHaveTextContent('Viewer');
  });

  it('offers Admin, Editor and Viewer when a person opens a role list, and takes the one clicked', async () => {
    await render(InviteTeam);
    await userEvent.click(row(2).role);
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual(['Admin', 'Editor', 'Viewer']);
    await userEvent.click(options[1]!);
    expect(row(2).role).toHaveTextContent('Editor');
    expect(row(1).role).toHaveTextContent('Editor');
  });

  it('keeps the invite link when an agent tries to change it', async () => {
    await render(InviteTeam);
    const result = await bridge.agent.act({
      steps: [{ ref: 'Or share invite link', action: 'setValue', args: ['https://example.com'] }],
    });
    expect(result.ok).toBe(false);
    expect(screen.getByRole('textbox', { name: 'Or share invite link' })).toHaveValue('https://app.co/invite/x8f2k');
  });

  it.for(['Add another', 'Copy link', 'Send Invites'])('lets an agent press %s by its name', async (label) => {
    await render(InviteTeam);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
