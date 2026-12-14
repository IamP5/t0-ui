import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Meter, MeterLabel, MeterValue, meterLevel } from './usage-meter';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Meter, MeterLabel, MeterValue];
const meter = (name: string) => screen.getByRole('meter', { name });
const indicator = (name: string) => meter(name).querySelector<HTMLElement>('[data-slot="meter-indicator"]')!;

describe('meterLevel', () => {
  // Each row is a reading at the edges of the parts, with what an HTML `<meter>` gives for it.
  it.each([
    ['less is better', { low: 75, high: 90, optimum: 0 }, { 0: 'good', 75: 'good', 76: 'warning', 90: 'warning', 91: 'critical', 100: 'critical' }],
    ['more is better', { low: 10, high: 30, optimum: 100 }, { 0: 'critical', 9: 'critical', 10: 'warning', 29: 'warning', 30: 'good', 100: 'good' }],
    ['the middle is best', { low: 20, high: 80, optimum: 50 }, { 19: 'warning', 20: 'good', 80: 'good', 81: 'warning' }],
    ['no optimum', { low: 20, high: 80 }, { 19: 'warning', 50: 'good', 81: 'warning' }],
    ['no optimum, and halfway is in the lowest part', { low: 75, high: 90 }, { 50: 'good', 75: 'good', 82: 'warning', 95: 'critical' }],
    ['no low and no high', {}, { 0: 'good', 50: 'good', 100: 'good' }],
    ['only high, and less is better', { high: 90, optimum: 0 }, { 0: 'good', 90: 'good', 91: 'warning' }],
  ] as const)('%s', (_name, range, levels) => {
    for (const [value, level] of Object.entries(levels)) expect([value, meterLevel({ ...range, value: Number(value) })]).toEqual([value, level]);
  });

  it('counts a value outside the range as the end of the range', () => {
    expect([-5, 120].map((value) => meterLevel({ value }))).toEqual(['good', 'good']);
    expect(meterLevel({ value: 1200, min: 500, max: 1000, low: 600, high: 900, optimum: 500 })).toBe('critical');
  });
});

describe('Meter', () => {
  it('is a meter named by its label, with its value in words and as a width', async () => {
    await render(`<div t0Meter [value]="40"><span t0MeterLabel>Storage</span><span t0MeterValue></span></div>`, { imports });
    expect(meter('Storage')).toHaveAttribute('aria-valuetext', '40%');
    expect(meter('Storage').querySelector('[data-slot="meter-value"]')).toHaveTextContent('40%');
    expect(indicator('Storage').style.width).toBe('40%');
    expect(meter('Storage').lastElementChild).toContainElement(indicator('Storage'));
  });

  it('gives its level to the indicator and to the app, and follows a new value', async () => {
    const { rerender } = await render(
      `<div t0Meter #meter="t0Meter" [value]="value" [low]="75" [high]="90" [optimum]="0" aria-label="Storage"></div><p>{{ meter.level() }}</p>`,
      { imports, componentProperties: { value: 40 } },
    );
    for (const [value, level] of [[40, 'good'], [80, 'warning'], [95, 'critical'], [10, 'good']] as const) {
      await rerender({ componentProperties: { value } });
      expect([meter('Storage').dataset['level'], indicator('Storage').dataset['level'], screen.getByRole('paragraph').textContent]).toEqual([level, level, level]);
    }
  });

  it('takes its bounds as attributes, and an unset one as not given', async () => {
    await render(
      `<div t0Meter value="80" low="20" high="70" optimum="0" aria-label="Text"></div>
       <div t0Meter [value]="80" [low]="undefined" [high]="undefined" [optimum]="undefined" aria-label="Unset"></div>`,
      { imports },
    );
    expect([meter('Text').dataset['level'], meter('Unset').dataset['level']]).toEqual(['critical', 'good']);
  });

  it('formats the value for the Value part and for screen readers', async () => {
    await render(
      `<div t0Meter [value]="120" [max]="250" [format]="gigabytes" aria-label="Disk"><span t0MeterValue></span></div>
       <div t0Meter [value]="18" [max]="25" [getValueLabel]="seats" aria-label="Seats"><span t0MeterValue>18/25</span></div>
       <div t0Meter [value]="40" locale="de-DE" aria-label="Auslastung"><span t0MeterValue></span></div>`,
      { imports, componentProperties: { gigabytes: { style: 'unit', unit: 'gigabyte' }, seats: (value: number) => `${value} of 25 seats` } },
    );
    const texts = (name: string) => [meter(name).getAttribute('aria-valuetext'), meter(name).querySelector('[data-slot="meter-value"]')!.textContent];
    expect(texts('Disk')).toEqual(['120 GB', '120 GB']);
    expect(texts('Seats')).toEqual(['18 of 25 seats', '18/25']);
    expect(texts('Auslastung')).toEqual(['40 %', '40 %']);
  });

  it('draws its bar and its level on the server', async () => {
    await render(`<div t0Meter [value]="95" [low]="75" [high]="90" [optimum]="0" aria-label="Storage"></div>`, {
      imports,
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    expect([indicator('Storage').style.width, indicator('Storage').dataset['level']]).toEqual(['95%', 'critical']);
  });

  it('shows an agent each meter by name with its value and range, and offers it nothing to change', async () => {
    await render(
      `<div t0Meter [value]="40"><span t0MeterLabel>Storage</span></div>
       <div t0Meter [value]="720" [min]="300" [max]="850" aria-label="Score"></div>`,
      { imports },
    );
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    expect(entries.map(({ component, label, value, min, max, actions }) => [component, label, value, min, max, actions])).toEqual([
      ['meter', 'Storage', 40, 0, 100, []],
      ['meter', 'Score', 720, 300, 850, []],
    ]);
    const result = await agent.act({ steps: [{ ref: 'Storage', action: 'setValue', args: [50] }] });
    expect(result.ok).toBe(false);
    expect(meter('Storage')).toHaveAttribute('aria-valuenow', '40');
  });
});
