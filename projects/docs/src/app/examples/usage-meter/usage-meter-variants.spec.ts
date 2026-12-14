// The demos of the usage meter page, as a reader sees them: each meter with its name, its value and
// its level, the words that follow the level, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { UsageMeterDemo } from '../usage-meter-demo';
import { UsageMeterBatteryDemo } from './battery-demo';
import { UsageMeterFormatDemo } from './format-demo';
import { UsageMeterLevelsDemo } from './levels-demo';
import { UsageMeterStatusDemo } from './status-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, meters: readonly string[]])[] = [
  ['usage-meter', UsageMeterDemo, ['Workspace storage 62% good', 'Build minutes 84% warning', 'Team seats 96% critical']],
  ['usage-meter-levels', UsageMeterLevelsDemo, ['Website 48% good', 'Mobile app 82% warning', 'Video archive 96% critical']],
  ['usage-meter-battery', UsageMeterBatteryDemo, ['Headphones 74% good', 'Keyboard 22% warning', 'Mouse 6% critical']],
  ['usage-meter-format', UsageMeterFormatDemo, ['Storage 120 GB good', 'Team seats 18 of 25 good']],
  ['usage-meter-status', UsageMeterStatusDemo, ['Backups 30 GB good']],
];
const shown = (container: Element) =>
  within(container as HTMLElement).getAllByRole('meter').map((meter) => {
    const label = document.getElementById(meter.getAttribute('aria-labelledby')!)!.textContent;
    return `${label} ${meter.querySelector('[t0MeterValue]')!.textContent} ${meter.dataset['level']}`;
  });

describe('usage meter demos', () => {
  it.each(DEMOS)('%s draws its meters with their names, values and levels', async (_key, demo, meters) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(meters);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('says the level in words as the amount grows', async () => {
    const user = userEvent.setup();
    const { container } = await render(UsageMeterStatusDemo);
    const add = screen.getByRole('button', { name: 'Add a backup' });
    const seen: string[] = [];
    for (let i = 0; i < 2; i++) {
      await user.click(add);
      seen.push(`${shown(container)[0]}: ${screen.getByRole('status').textContent}`);
    }
    expect(seen).toEqual([
      'Backups 40 GB warning: The space is almost full.',
      'Backups 50 GB critical: The space is full. Delete a backup to make a new one.',
    ]);
    expect(add.hasAttribute('disabled') || add.getAttribute('aria-disabled') === 'true').toBe(true);
  });
});
