// jsdom loads no image and applies no stylesheet. Not covered: the cover art itself, the badge
// placed over its corner, and the clamp on the Cumulative Streams label.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../testing/agent';
import { AlbumCard } from './album-card';

const bridge = probeBridge();

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

describe('AlbumCard', () => {
  it('shows the cover with its price badge, the title, the release date and the two figures', async () => {
    const { container } = await render(AlbumCard);
    const cover = screen.getByRole('img', { name: 'Synthetic Horizons EP cover art' });
    expect(cover).toHaveAttribute(
      'src',
      'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=800&h=800&fit=crop',
    );
    const badge = screen.getByText('$26,033.79');
    expect(badge).toHaveAttribute('data-slot', 'badge');
    expect(badge.parentElement).toBe(cover.parentElement);
    expect(text(container.querySelector('[data-slot="card-title"]'))).toBe('Synthetic Horizons EP');
    expect(text(container.querySelector('[data-slot="card-description"]'))).toBe('Released Aug 14, 2023');
    expect(container.querySelector('[data-slot="card-footer"] > [data-slot="separator"]')).not.toBeNull();
    const figures = [...container.querySelectorAll('[data-slot="card-footer"] .grid > div')].map((figure) =>
      [...figure.children].map(text),
    );
    expect(figures).toEqual([
      ['Tracks', '6 Tracks'],
      ['Cumulative Streams', '6,198,524'],
    ]);
  });

  it('has no control, so an agent finds nothing to name or press', async () => {
    const { fixture } = await render(AlbumCard);
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryAllByRole('link')).toEqual([]);
    const ready = await checkAgentReady(bridge, fixture, 'album-card');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([0, 0]);
  });
});
