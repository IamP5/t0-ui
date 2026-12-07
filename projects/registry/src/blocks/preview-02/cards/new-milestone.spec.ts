import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { NewMilestone } from './new-milestone';

const bridge = probeBridge();

const field = (name: string) => screen.getByRole('textbox', { name });

describe('NewMilestone', () => {
  it('shows the header, the empty goal name, the target amount and date, and both buttons', async () => {
    await render(NewMilestone);
    expect(screen.getByText('Set a new milestone')).toBeVisible();
    expect(screen.getByText("Define your financial target and we'll help you pace your savings.")).toBeVisible();
    expect(field('Goal Name')).toHaveValue('');
    expect(field('Goal Name')).toHaveAttribute('placeholder', 'e.g. New Car, Home Downpayment');
    expect(field('Target Amount')).toHaveValue('$15,000');
    expect(field('Target Date')).toHaveValue('Dec 2025');
    expect(screen.getByRole('button', { name: 'Create Goal' })).toHaveAttribute('data-variant', 'default');
    expect(screen.getByRole('button', { name: 'Cancel new milestone' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Cancel new milestone' })).toHaveTextContent(/^Cancel$/);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(NewMilestone);
    const ready = await checkAgentReady(bridge, fixture, 'new-milestone');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 8]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']])).toEqual([
      ['input', 'Goal Name', ''],
      ['input', 'Target Amount', '$15,000'],
      ['input', 'Target Date', 'Dec 2025'],
      ['button', 'Create Goal', undefined],
      ['button', 'Cancel new milestone', undefined],
    ]);
  });

  it('takes every field from an agent', async () => {
    await render(NewMilestone);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Goal Name', action: 'setValue', args: ['New Car'] },
        { ref: 'Target Amount', action: 'setValue', args: ['$22,500'] },
        { ref: 'Target Date', action: 'setValue', args: ['Jun 2026'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(field('Goal Name')).toHaveValue('New Car');
    expect(field('Target Amount')).toHaveValue('$22,500');
    expect(field('Target Date')).toHaveValue('Jun 2026');
  });

  it.for(['Goal Name', 'Target Amount', 'Target Date'])('takes %s from the keyboard', async (name) => {
    await render(NewMilestone);
    await userEvent.clear(field(name));
    await userEvent.type(field(name), `typed ${name}`);
    expect(field(name)).toHaveValue(`typed ${name}`);
  });

  it.for(['Create Goal', 'Cancel new milestone'])('lets an agent press %s by its name, and the fields keep their values', async (label) => {
    await render(NewMilestone);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(field('Target Amount')).toHaveValue('$15,000');
  });
});
