// The stats-01 block: four cards with the final numbers as text, and agent-ready.
// Not covered: the count and the lines on the way into view, which verification/motion/chart-blocks.test.ts reads.
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Stats01 } from './index';

const bridge = probeBridge();

describe('Stats01', () => {
  it('is a section with its heading as its name and four metrics', async () => {
    const { container } = await render(Stats01);
    const section = within(within(container as HTMLElement).getByRole('region', { name: 'The platform in numbers' }));
    const cards = section.getAllByRole('listitem');
    const read = (card: HTMLElement) => [
      card.querySelector('[data-slot="card-description"]')!.textContent!.trim(),
      card.querySelector('[data-slot="animated-counter"] > .sr-only')!.textContent!.trim(),
      card.querySelector('[data-slot="badge"]')!.textContent!.trim(),
    ];
    expect(cards.map(read)).toEqual([
      ['Active teams', '12,480', '+18.2%'],
      ['Requests a day', '48.25M', '+31.4%'],
      ['Response time', '84 ms', '-12.5%'],
      ['Uptime', '99.98%', '+0.03%'],
    ]);
    expect(cards.every((card) => card.querySelector('[data-slot="sparkline"] path'))).toBe(true);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Stats01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'stats-01')).failures).toEqual([]);
  });
});
