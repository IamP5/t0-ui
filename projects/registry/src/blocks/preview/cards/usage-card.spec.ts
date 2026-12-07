// jsdom draws nothing, so the gauge is read from its dash lengths. The painted arc is not covered.
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { UsageCard } from './usage-card';

const bridge = probeBridge();

const USAGE = [
  ['Edge Requests', '$1.83K', 67.34],
  ['Fast Data Transfer', '$952.51', 52.18],
  ['Monitoring data points', '$901.20', 89.42],
  ['Web Analytics Events', '$603.71', 45.67],
  ['ISR Writes', '524.52K / 2M', 26.23],
  ['Function Duration', '5.11 GB Hrs / 1K GB Hrs', 5.11],
] as const;

const LABELS = USAGE.map(([name, value]) => `${name} ${value}`);

const dashes = (circle: Element) =>
  (circle as SVGElement).style.getPropertyValue('stroke-dasharray').split(' ').map(Number);

describe('UsageCard', () => {
  it('shows the cycle and six linked rows, each with its name, its value and a gauge filled to its share', async () => {
    await render(UsageCard);
    expect(screen.getByText('5 days remaining in cycle')).toBeVisible();
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(USAGE.map(() => '#'));
    const rows = links.map((link) => {
      const [track, fill] = [...link.querySelectorAll('circle')].map(dashes);
      return [
        link.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
        link.querySelector('[data-slot="item-actions"]')?.textContent?.trim(),
        Math.round((fill![0]! / fill![1]!) * 10000) / 100,
        track![0]! / track![1]!,
        Math.round(fill![1]! * 100) / 100,
      ];
    });
    expect(rows).toEqual(USAGE.map(([name, value, percentage]) => [name, value, percentage, 1, 267.04]));
    expect(links[0]!.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is agent-ready, with each row named by its text', async () => {
    const { fixture } = await render(UsageCard);
    const ready = await checkAgentReady(bridge, fixture, 'usage-card');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 6]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual(
      LABELS.map((label) => ['button', label]),
    );
  });

  it.for(LABELS)('lets an agent follow %s by its text', async (label) => {
    await render(UsageCard);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
