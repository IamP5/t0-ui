// The footer-01 block: its link columns, its newsletter field, and every control usable by an agent.
// Not covered: the layout, and the motion of the form, which is the form of newsletter-01.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { NewsletterForm } from './components/newsletter-form';
import { Footer01 } from './index';

const bridge = probeBridge();

describe('footer-01', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is agent-ready', async () => {
    const { fixture } = await render(Footer01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'footer-01')).failures).toEqual([]);
  });

  it('names its navigation and each list of links', async () => {
    await render(Footer01);
    const nav = within(within(screen.getByRole('contentinfo')).getByRole('navigation', { name: 'Footer' }));
    for (const [list, link] of [
      ['Product', 'Pricing'],
      ['Resources', 'Changelog'],
      ['Company', 'Contact'],
    ] as const) {
      expect(within(nav.getByRole('list', { name: list })).getByRole('link', { name: link })).toBeTruthy();
    }
    expect(within(screen.getByRole('list', { name: 'Legal' })).getAllByRole('link')).toHaveLength(3);
  });

  it('adds an address to the newsletter', async () => {
    const request = vi.spyOn(NewsletterForm.prototype as unknown as { request: (email: string) => Promise<void> }, 'request').mockResolvedValue();
    await render(Footer01);
    fireEvent.input(screen.getByLabelText('Get the release notes by email'), { target: { value: 'ada@example.com' } });
    fireEvent.click(document.querySelector('button[type="submit"]')!);
    await waitFor(() => expect(screen.getByText(/Open the link we sent to ada@example.com/)).toBeTruthy());
    expect(request.mock.calls).toEqual([['ada@example.com']]);
  });
});
