import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { EnvironmentVariables } from './environment-variables';

const bridge = probeBridge();

describe('EnvironmentVariables', () => {
  it('shows the header, each variable with its masked or plain value, and both buttons', async () => {
    await render(EnvironmentVariables);
    expect(screen.getByText('Environment Variables')).toBeVisible();
    expect(screen.getByText('Production · 8 variables')).toBeVisible();
    const rows = ['DATABASE_URL', 'NEXT_PUBLIC_API', 'STRIPE_SECRET'].map((key) => [
      key,
      screen.getByText(key).nextElementSibling?.textContent,
    ]);
    expect(rows).toEqual([
      ['DATABASE_URL', '••••••••'],
      ['NEXT_PUBLIC_API', 'https://api.example.com'],
      ['STRIPE_SECRET', '••••••••'],
    ]);
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Deploy' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and the deploy asks a person first', async () => {
    const { fixture } = await render(EnvironmentVariables);
    const ready = await checkAgentReady(bridge, fixture, 'environment-variables');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([2, 2]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.label, entry['confirm']])).toEqual([
      ['Edit', undefined],
      ['Deploy', 'Deploys the 8 environment variables to Production'],
    ]);
  });

  it.for(['Edit', 'Deploy'])('lets an agent press %s by its text', async (label) => {
    await render(EnvironmentVariables);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
