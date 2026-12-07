import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ContributionsActivity } from './contributions-activity';

const bridge = probeBridge();

const NAME = 'Make profile private and hide activity';

describe('ContributionsActivity', () => {
  it('shows the header, an unchecked checkbox named by its label in a named field set, and the save button', async () => {
    await render(ContributionsActivity);
    expect(screen.getByText('Contributions & Activity')).toBeVisible();
    expect(screen.getByText('Manage your contributions and activity visibility.')).toBeVisible();
    const set = screen.getByRole('group', { name: 'Contributions & activity' });
    const checkbox = screen.getByRole('checkbox', { name: NAME });
    expect(set).toContainElement(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    expect(checkbox).toHaveAccessibleDescription(
      'Enabling this will hide your contributions and activity from your GitHub profile and from social features like followers, stars, feeds, leaderboards and releases.',
    );
    expect(screen.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('form', 'contributions-activity');
    expect(checkbox.closest('form')).toHaveAttribute('id', 'contributions-activity');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(ContributionsActivity);
    const ready = await checkAgentReady(bridge, fixture, 'contributions-activity');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([2, 2]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['checkbox', NAME],
      ['button', 'Save Changes'],
    ]);
  });

  it('checks the box when an agent sets it by its label', async () => {
    await render(ContributionsActivity);
    const result = await bridge.agent.act({ steps: [{ ref: NAME, action: 'setChecked', args: [true] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('checkbox', { name: NAME })).toHaveAttribute('aria-checked', 'true');
  });

  it('lets an agent press the save button by its text', async () => {
    await render(ContributionsActivity);
    const result = await bridge.agent.act({ steps: [{ ref: 'Save Changes', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
