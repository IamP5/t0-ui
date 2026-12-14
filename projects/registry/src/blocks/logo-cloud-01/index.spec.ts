// The logo-cloud-01 block: each logo once for a screen reader, and a button that pauses the strip.
// Not covered: the movement, which `verification/motion/marketing-blocks.test.ts` checks in a browser.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { LogoCloud01 } from './index';
import { LOGOS } from './logos';

const bridge = probeBridge();

describe('LogoCloud01', () => {
  it('names the strip by its heading and reads each logo once', async () => {
    await render(LogoCloud01);
    const strip = screen.getByRole('group', { name: 'Teams that answer their customers with Acme' });
    const contents = strip.querySelector<HTMLElement>('[data-slot=marquee-content]')!;
    for (const { name } of LOGOS) expect(within(contents).getAllByText(name)).toHaveLength(1);
    const copy = strip.querySelector('[data-slot=marquee-copy]')!;
    expect([copy.getAttribute('aria-hidden'), copy.hasAttribute('inert')]).toEqual(['true', true]);
  });

  it('pauses and goes on with one button', async () => {
    await render(LogoCloud01);
    const button = screen.getByRole('button', { name: 'Pause the logos' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(LogoCloud01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'logo-cloud-01')).failures).toEqual([]);
  });
});
