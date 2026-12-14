// The blog-01 block: one link for each post, named by its title alone, and no card hidden at the start.
// Not covered: the reveal and the lift, which `verification/motion/` checks for in-view and card.
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { POSTS } from './data';
import { Blog01 } from './index';

const bridge = probeBridge();

describe('Blog01', () => {
  it('draws a link for each post, named by its title', async () => {
    const { container } = await render(Blog01);
    const view = within(container as HTMLElement);
    const list = within(view.getByRole('list'));
    expect(list.getAllByRole('link').map((link) => document.getElementById(link.getAttribute('aria-labelledby')!)!.textContent)).toEqual(POSTS.map(({ title }) => title));
    for (const { title } of POSTS) expect(list.getByRole('link', { name: title })).toBeTruthy();
    expect(view.getByText('Nov 24, 2026').getAttribute('datetime')).toBe('2026-11-24');
  });

  it('draws a first post that has a picture wide', async () => {
    const { container } = await render(Blog01);
    const cards = [...container.querySelectorAll('[data-slot="card"]')];
    expect(cards.map((card) => card.hasAttribute('data-wide'))).toEqual([true, ...POSTS.slice(1).map(() => false)]);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Blog01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'blog-01')).failures).toEqual([]);
  });
});
