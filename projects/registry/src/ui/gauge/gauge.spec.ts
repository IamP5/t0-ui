import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Gauge, GaugeLabel, GaugeValue } from './gauge';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Gauge, GaugeLabel, GaugeValue];
const gauge = (name: string) => screen.getByRole('meter', { name });
const line = (name: string) => gauge(name).querySelector<SVGPathElement>('[data-slot="gauge-indicator"] > path')!;
const amount = (name: string) => line(name).style.getPropertyValue('--gauge-amount');

describe('Gauge', () => {
  it('is a meter named by its label, with its value in words and as a length', async () => {
    await render(`<div t0Gauge [value]="64"><span t0GaugeValue></span><span t0GaugeLabel>CPU load</span></div>`, { imports });
    expect(gauge('CPU load')).toHaveAttribute('aria-valuetext', '64%');
    expect(gauge('CPU load').querySelector('[data-slot="meter-value"]')).toHaveTextContent('64%');
    expect(amount('CPU load')).toBe('0.64');
    expect(gauge('CPU load').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws SVG elements, and the track and the indicator as one path', async () => {
    await render(`<div t0Gauge [value]="64" aria-label="CPU"></div>`, { imports });
    const [track, indicator] = gauge('CPU').querySelectorAll('path');
    expect([track, indicator].every((path) => path instanceof SVGElement)).toBe(true);
    expect(track!.getAttribute('d')).toBe(indicator!.getAttribute('d'));
  });

  it('follows a new value and gives the app its level', async () => {
    const { rerender } = await render(
      `<div t0Gauge #gauge="t0Gauge" [value]="value" [min]="100" [max]="300" [low]="150" [high]="200" [optimum]="100" aria-label="Latency"></div><p>{{ gauge.level() }}</p>`,
      { imports, componentProperties: { value: 150 } },
    );
    for (const [value, level, length] of [[150, 'good', '0.25'], [200, 'warning', '0.5'], [300, 'critical', '1'], [900, 'critical', '1']] as const) {
      await rerender({ componentProperties: { value } });
      expect([gauge('Latency').dataset['level'], screen.getByRole('paragraph').textContent, amount('Latency')]).toEqual([level, level, length]);
    }
  });

  it('keeps the content of the value away from screen readers, which hear the value label', async () => {
    await render(`<div t0Gauge [value]="18" [max]="25" [getValueLabel]="seats" aria-label="Seats"><span t0GaugeValue>18/25</span></div>`, {
      imports,
      componentProperties: { seats: (value: number) => `${value} of 25 seats` },
    });
    expect(gauge('Seats')).toHaveAttribute('aria-valuetext', '18 of 25 seats');
    expect(screen.getByText('18/25')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the value on the server, and holds nothing back', async () => {
    await render(`<div t0Gauge [value]="64" aria-label="CPU"><span t0GaugeValue></span></div>`, {
      imports,
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    expect([amount('CPU'), gauge('CPU').hasAttribute('data-reveal'), gauge('CPU').textContent!.trim()]).toEqual(['0.64', false, '64%']);
  });

  it('shows an agent the gauge by name with its value and range, and offers it nothing to change', async () => {
    await render(`<div t0Gauge [value]="720" [min]="300" [max]="850"><span t0GaugeLabel>Credit score</span></div>`, { imports });
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    expect(entries.map(({ component, label, value, min, max, actions }) => [component, label, value, min, max, actions])).toEqual([
      ['meter', 'Credit score', 720, 300, 850, []],
    ]);
    const result = await agent.act({ steps: [{ ref: 'Credit score', action: 'setValue', args: [400] }] });
    expect(result.ok).toBe(false);
  });
});
