// The hero-01 block: one headline, its links, a bar that closes, and a preview that a screen reader
// hears as one picture. Not covered: the first paint and the rows that enter on scroll, which
// `verification/motion/marketing-blocks.test.ts` draws in a browser.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Hero01 } from './index';

const bridge = probeBridge();

describe('Hero01', () => {
  it('draws one first heading, which names its section, and every link', async () => {
    await render(Hero01);
    expect(screen.getAllByRole('heading').map((heading) => [heading.tagName, heading.textContent])).toEqual([['H1', 'Answer every customer from one inbox']]);
    expect(screen.getByRole('region', { name: 'Answer every customer from one inbox' })).toBeTruthy();
    expect(screen.getAllByRole('link').map((link) => link.textContent!.trim())).toEqual(['Save your seat', 'New: shared drafts', 'Start for free', 'Book a demo']);
  });

  it('gives the product preview one name in place of its rows', async () => {
    await render(Hero01);
    expect(screen.getByRole('img', { name: 'The Acme inbox, with an email, a chat and a phone call in one list' }).querySelectorAll('[data-slot=item]')).toHaveLength(3);
  });

  it('closes the announcement', async () => {
    await render(Hero01);
    await userEvent.click(screen.getByRole('button', { name: 'Close announcements' }));
    expect(screen.queryByRole('region', { name: 'Announcement bar' })).toBeNull();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Hero01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'hero-01')).failures).toEqual([]);
  });
});
