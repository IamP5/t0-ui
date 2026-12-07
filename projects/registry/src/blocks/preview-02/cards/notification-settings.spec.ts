import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { NotificationSettings } from './notification-settings';

const bridge = probeBridge();

const NOTIFICATIONS = [
  ['Transaction alerts', 'Deposits, withdrawals, and transfers.'],
  ['Security alerts', 'Login attempts and account changes.'],
  ['Goal milestones', 'Updates at 25%, 50%, 75%, and 100%.'],
  ['Market updates', 'Daily portfolio summary and price alerts.'],
] as const;

const states = () =>
  ['Select all', ...NOTIFICATIONS.map(([name]) => name)].map((name) =>
    screen.getByRole('checkbox', { name }).getAttribute('aria-checked'),
  );

describe('NotificationSettings', () => {
  it('shows the header, a half-set select-all box, the four alerts with their descriptions, and the save button', async () => {
    await render(NotificationSettings);
    expect(screen.getByText('Notifications')).toBeVisible();
    expect(screen.getByText('Choose what you want to be notified about.')).toBeVisible();
    for (const [name, description] of NOTIFICATIONS) {
      expect(screen.getByRole('checkbox', { name })).toHaveAccessibleDescription(description);
    }
    expect(states()).toEqual(['mixed', 'true', 'true', 'false', 'false']);
    expect(screen.getByRole('button', { name: 'Save Preferences for notifications' })).toHaveClass('w-full');
    expect(screen.getByRole('button', { name: 'Save Preferences for notifications' })).toHaveTextContent(/^Save Preferences$/);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(NotificationSettings);
    const ready = await checkAgentReady(bridge, fixture, 'notification-settings');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 6]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['checkbox', 'Select all'],
      ['checkbox', 'Transaction alerts'],
      ['checkbox', 'Security alerts'],
      ['checkbox', 'Goal milestones'],
      ['checkbox', 'Market updates'],
      ['button', 'Save Preferences for notifications'],
    ]);
  });

  it('sets every alert when an agent checks select all, and clears every alert when it unchecks it', async () => {
    const { fixture } = await render(NotificationSettings);
    let result = await bridge.agent.act({ steps: [{ ref: 'Select all', action: 'setChecked', args: [true] }] });
    expect(result.ok, result.error?.message).toBe(true);
    fixture.detectChanges();
    expect(states()).toEqual(['true', 'true', 'true', 'true', 'true']);
    result = await bridge.agent.act({ steps: [{ ref: 'Select all', action: 'setChecked', args: [false] }] });
    expect(result.ok, result.error?.message).toBe(true);
    fixture.detectChanges();
    expect(states()).toEqual(['false', 'false', 'false', 'false', 'false']);
  });

  it.for(NOTIFICATIONS.map(([name], index) => [name, index] as const))(
    'toggles %s on Space and moves select all with it',
    async ([name, index]) => {
      const { fixture } = await render(NotificationSettings);
      const box = screen.getByRole('checkbox', { name });
      const before = box.getAttribute('aria-checked');
      box.focus();
      await userEvent.keyboard(' ');
      fixture.detectChanges();
      const expected = ['true', 'true', 'false', 'false'];
      expected[index] = before === 'true' ? 'false' : 'true';
      const set = expected.filter((value) => value === 'true').length;
      const all = set === 4 ? 'true' : set === 0 ? 'false' : 'mixed';
      expect(states()).toEqual([all, ...expected]);
    },
  );

  it('fills select all when the last two alerts are checked by an agent, and clears it from the keyboard', async () => {
    const { fixture } = await render(NotificationSettings);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Goal milestones', action: 'setChecked', args: [true] },
        { ref: 'Market updates', action: 'setChecked', args: [true] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    fixture.detectChanges();
    expect(states()).toEqual(['true', 'true', 'true', 'true', 'true']);
    screen.getByRole('checkbox', { name: 'Select all' }).focus();
    await userEvent.keyboard(' ');
    fixture.detectChanges();
    expect(states()).toEqual(['false', 'false', 'false', 'false', 'false']);
  });

  it('lets an agent press the save button by its text, and the boxes keep their state', async () => {
    await render(NotificationSettings);
    const result = await bridge.agent.act({ steps: [{ ref: 'Save Preferences for notifications', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(states()).toEqual(['mixed', 'true', 'true', 'false', 'false']);
  });
});
