import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { WeeklyFitnessSummary } from './weekly-fitness-summary';

const bridge = probeBridge();

describe('WeeklyFitnessSummary', () => {
  it('shows the header, seven days with a bar as tall as the load, and the details button', async () => {
    const { container } = await render(WeeklyFitnessSummary);
    expect(screen.getByText('Weekly Fitness Summary')).toBeVisible();
    expect(screen.getByText('Calories and workout load by day')).toBeVisible();
    const days = [...container.querySelectorAll('.grid-cols-7 > div')].map((day) => [
      day.firstElementChild?.textContent,
      day.querySelector<HTMLElement>('.bg-chart-3')?.style.height,
    ]);
    expect(days).toEqual([
      ['M', '84%'],
      ['T', '52%'],
      ['W', '73%'],
      ['T', '66%'],
      ['F', '91%'],
      ['S', '48%'],
      ['S', '61%'],
    ]);
    expect(screen.getByRole('button', { name: 'View details' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(WeeklyFitnessSummary);
    const ready = await checkAgentReady(bridge, fixture, 'weekly-fitness-summary');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'View details'],
    ]);
  });

  it('lets an agent press the details button by its text', async () => {
    await render(WeeklyFitnessSummary);
    const result = await bridge.agent.act({ steps: [{ ref: 'View details', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
