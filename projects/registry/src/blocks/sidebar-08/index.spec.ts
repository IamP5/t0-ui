// The sidebar-08 block: shadcn's inset sidebar with links that open their submenus from a menu
// action, projects, secondary links at the bottom and a user menu. jsdom has no layout and no
// stylesheet. Not covered: the painted layout, the inset margins and the md breakpoint, which the
// pixel comparison with ui.shadcn.com checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar08 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

describe('Sidebar08', () => {
  it('draws an inset sidebar whose first item is open, with the secondary links pushed down', async () => {
    const { fixture } = await render(Sidebar08);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('aside')).toHaveAttribute('data-variant', 'inset');
    const toggles = screen.getAllByRole('button', { name: /^Toggle (?!Sidebar)/ });
    expect(
      toggles.map((toggle) => [toggle.textContent?.trim(), toggle.getAttribute('aria-expanded')]),
    ).toEqual([
      ['Toggle Playground', 'true'],
      ['Toggle Models', 'false'],
      ['Toggle Documentation', 'false'],
      ['Toggle Settings', 'false'],
    ]);
    const groups = root.querySelectorAll('[data-slot="sidebar-group"]');
    expect(groups[2]).toHaveClass('mt-auto');
    expect(
      [...groups[2]!.querySelectorAll('a')].map((link) => [
        link.textContent?.trim(),
        link.getAttribute('data-size'),
      ]),
    ).toEqual([
      ['Support', 'sm'],
      ['Feedback', 'sm'],
    ]);
  });

  it('opens a submenu from its action', async () => {
    const user = userEvent.setup();
    await render(Sidebar08);
    await user.click(screen.getByRole('button', { name: 'Toggle Models' }));
    expect(screen.getByRole('button', { name: 'Toggle Models' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(await screen.findByRole('link', { name: 'Genesis' })).toBeTruthy();
  });

  // An item's link, its toggle and its submenu share one list item, so the row of the link holds the toggle's
  // name and every page under it, and "Settings" is both an item of Playground and an item of the group.
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar08);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-08')).failures)).toEqual([
      'Playground',
      'Toggle Playground',
      'History',
      'Starred',
      'Settings',
      'Models',
      'Toggle Models',
      'Documentation',
      'Toggle Documentation',
      'Toggle Settings',
    ]);
  });
});
