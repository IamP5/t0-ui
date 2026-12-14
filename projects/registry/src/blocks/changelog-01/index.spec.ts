// The changelog-01 block: the releases in order, each with an address of its own.
// Not covered: the reveal and the line that draws, which `verification/motion/timeline.test.ts` checks.
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { RELEASES } from './data';
import { Changelog01 } from './index';

const bridge = probeBridge();

describe('Changelog01', () => {
  it('draws each release with its date, its version and its changes', async () => {
    const { container } = await render(Changelog01);
    const view = within(container as HTMLElement);
    expect(view.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(RELEASES.map(({ title }) => title));
    const first = container.querySelector('#v4\\.6\\.0') as HTMLElement;
    expect(within(first).getByText('December 2, 2026').getAttribute('datetime')).toBe('2026-12-02');
    expect(within(first).getByText('v4.6.0')).toBeTruthy();
    expect([...first.querySelectorAll('li [data-slot="badge"]')].map((badge) => badge.textContent)).toEqual(['New', 'Improved', 'Fixed']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Changelog01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'changelog-01')).failures).toEqual([]);
  });
});
