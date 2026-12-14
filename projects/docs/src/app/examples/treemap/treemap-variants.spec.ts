// The demos of the treemap page, as a reader sees them: the names of the lists and their tiles, what a
// press does, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TreemapDemo } from '../treemap-demo';
import { TreemapDetailsDemo } from './details-demo';
import { TreemapFoldersDemo } from './folders-demo';
import { TreemapGroupsDemo } from './groups-demo';
import { TreemapPeriodDemo } from './period-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, lists: readonly string[]])[] = [
  ['treemap', TreemapDemo, ['Storage of the laptop: Photos, Videos, Apps, System, Music, Other']],
  ['treemap-period', TreemapPeriodDemo, ['Spending in spring: Rent, Food, Travel, Health, Books']],
  ['treemap-folders', TreemapFoldersDemo, ['Files in project: media, src, data.json, todo.md']],
  ['treemap-details', TreemapDetailsDemo, ['Requests by route: /search, /cart, /checkout, /orders, /profile, /login, /invoices, /export']],
  [
    'treemap-groups',
    TreemapGroupsDemo,
    ['Orders by region: Europe, Americas, Asia', 'Europe: Germany, France, Spain, Italy', 'Americas: Canada, Brazil, Mexico', 'Asia: Japan, India'],
  ],
];
const shown = (container: Element) =>
  within(container as HTMLElement)
    .getAllByRole('list')
    .map((list) => `${list.getAttribute('aria-label')}: ${[...list.children].filter((tile) => !(tile as HTMLElement).inert).map((tile) => tile.querySelector('[data-slot="treemap-label"]')!.textContent).join(', ')}`);

describe('treemap demos', () => {
  it.each(DEMOS)('%s draws its tiles under its name', async (_key, demo, lists) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(lists);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS.filter(([, demo]) => demo === TreemapDemo || demo === TreemapPeriodDemo || demo === TreemapFoldersDemo || demo === TreemapDetailsDemo))('%s is agent-ready', async (key, demo) => {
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

  it('sorts the spending of the chosen period', async () => {
    const { container } = await render(TreemapPeriodDemo);
    await userEvent.click(screen.getByRole('radio', { name: 'Summer' }));
    expect(shown(container)).toEqual(['Spending in summer: Travel, Rent, Food, Books, Health']);
  });

  it('shows the storage of the other device, with its largest kind first', async () => {
    const { container } = await render(TreemapDemo);
    await userEvent.click(screen.getByRole('radio', { name: 'Phone' }));
    expect(shown(container)).toEqual(['Storage of the phone: Apps, Photos, Music, Videos, System, Other']);
    expect(screen.getByText('192 GB used')).toBeTruthy();
  });

  it('opens a folder, says where the reader is, and goes back to the folder it came from', async () => {
    const user = userEvent.setup();
    const { container } = await render(TreemapFoldersDemo);
    await user.click(screen.getByRole('button', { name: /^src/ }));
    expect(shown(container)).toEqual(['Files in src: pages, theme.css, main.ts']);
    expect(screen.getByText('project / src').getAttribute('aria-live')).toBe('polite');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(shown(container)).toEqual(['Files in project: media, src, data.json, todo.md']);
    expect(document.activeElement!.textContent).toContain('src');
    expect(screen.getByRole('button', { name: 'Back' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('shows the details of the pressed tile', async () => {
    await render(TreemapDetailsDemo);
    await userEvent.click(screen.getByRole('button', { name: /^\/cart/ }));
    expect(screen.getByRole('button', { name: /^\/cart/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    expect(screen.getByText('/cart: 2900 requests, 1.4% failed')).toBeTruthy();
  });
});
