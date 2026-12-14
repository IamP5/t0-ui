// The cta-01 block: a section named by its heading, with two links. Not covered: the entrance on
// scroll, which `verification/motion/marketing-blocks.test.ts` draws in a browser.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Cta01 } from './index';

const bridge = probeBridge();

describe('Cta01', () => {
  it('names the band by its heading and draws the two links', async () => {
    await render(Cta01);
    expect(screen.getByRole('heading', { level: 2, name: 'Give your team one inbox today' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Give your team one inbox today' })).toBeTruthy();
    expect(screen.getAllByRole('link').map((link) => link.textContent!.trim())).toEqual(['Start the trial', 'Talk to us']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Cta01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'cta-01')).failures).toEqual([]);
  });
});
