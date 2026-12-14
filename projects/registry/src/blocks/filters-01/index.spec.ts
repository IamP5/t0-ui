// The filters-01 block: the search, the chips and the price narrow the list together, and the bar takes them all off.
// Not covered: the way the cards glide and the bar floats, which jsdom cannot draw.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Filters01 } from './index';

const bridge = probeBridge();

const open = async () => {
  const { container, fixture } = await render(Filters01);
  await fixture.whenStable();
  const places = () => [...container.querySelectorAll('li h2')].map((title) => title.textContent);
  const bar = () => screen.queryByRole('toolbar', { name: 'Filters that are on' });
  return { container, fixture, places, bar };
};

describe('Filters01', () => {
  it('shows every place and no bar at first', async () => {
    const { places, bar } = await open();
    expect(places()).toHaveLength(9);
    expect(screen.getByRole('status').textContent).toBe('9 of 9 places');
    expect(bar()).toBeNull();
  });

  it('draws its title in the heading font of the theme, as the title of each card under it', async () => {
    await open();
    // A preset such as sera's sets another font for headings. A card title takes it, so the page title does too.
    expect(screen.getByRole('heading', { level: 1, name: 'Places to stay' }).classList).toContain('font-heading');
    expect(screen.getByRole('heading', { level: 2, name: 'Pine Cabin' }).classList).toContain('font-heading');
  });

  it('narrows the list by kind, by search and by price, and counts the filters', async () => {
    const { places, bar, fixture } = await open();
    await userEvent.click(screen.getByRole('button', { name: 'Cabin' }));
    await vi.waitFor(() => expect(places()).toEqual(['Pine Cabin', 'Ridge Cabin', 'Snow Cabin']));

    await userEvent.click(screen.getByRole('button', { name: 'Price' }));
    const highest = await screen.findByRole('slider', { name: 'Highest price' });
    highest.focus();
    // A page is ten steps of five dollars.
    await userEvent.keyboard('{PageDown}{PageDown}');
    await fixture.whenStable();
    // It is filled like a chip that is on.
    expect(screen.getByRole('button', { name: 'Price: $0 to $200' }).getAttribute('data-variant')).toBe('secondary');
    await vi.waitFor(() => expect(places()).toEqual(['Pine Cabin', 'Ridge Cabin']));
    await userEvent.keyboard('{Escape}');

    await userEvent.click(screen.getByRole('button', { name: 'Search places' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search places' }), 'bergen');
    await vi.waitFor(() => expect(places()).toEqual(['Ridge Cabin']));
    expect(bar()!.textContent).toContain('3 filters on');
  });

  it('takes every filter off at once', async () => {
    const { places, bar } = await open();
    await userEvent.click(screen.getByRole('button', { name: 'Boat' }));
    await userEvent.click(screen.getByRole('button', { name: 'Search places' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search places' }), 'nowhere');
    expect(await screen.findByText('No place fits')).toBeTruthy();
    expect(screen.getByText('Try another search, or take off a filter.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    await vi.waitFor(() => expect(places()).toHaveLength(9));
    await vi.waitFor(() => expect(bar()).toBeNull());
    expect(screen.getByRole('button', { name: 'Boat' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Search places' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('is agent-ready', async () => {
    const { fixture } = await open();
    await userEvent.click(screen.getByRole('button', { name: 'Loft' }));
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'filters-01')).failures).toEqual([]);
  });
});
