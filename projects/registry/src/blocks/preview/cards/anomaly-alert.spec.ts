import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { AnomalyAlert } from './anomaly-alert';

const bridge = probeBridge();
const CONFIRM = 'Upgrades the plan to Observability Plus, which is billed';

describe('AnomalyAlert', () => {
  it('shows the title, the description and the upgrade button', async () => {
    await render(AnomalyAlert);
    expect(screen.getByText('Get alerted for anomalies')).toBeVisible();
    expect(screen.getByText('Automatically monitor your projects for anomalies and get notified.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Upgrade to Observability Plus' })).toBeVisible();
  });

  it('is agent-ready, and the upgrade asks a person first', async () => {
    const { fixture } = await render(AnomalyAlert);
    const ready = await checkAgentReady(bridge, fixture, 'anomaly-alert');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.label, entry['confirm']])).toEqual([
      ['Upgrade to Observability Plus', CONFIRM],
    ]);
  });

  it('lets an agent press the upgrade button once a person allows it', async () => {
    await render(AnomalyAlert);
    const result = await bridge.agent.act({ steps: [{ ref: 'Upgrade to Observability Plus', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
