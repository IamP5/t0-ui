// The sidebar-07 block: shadcn's sidebar that collapses to icons, with a team switcher, collapsible
// platform items, projects and a user menu. jsdom has no layout and no stylesheet. Not covered: the
// painted layout, the icon width and the md breakpoint, which the pixel comparison checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar07 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

describe('Sidebar07', () => {
  it('opens Playground, lists the projects and collapses to icons', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Sidebar07);
    const root = fixture.nativeElement as HTMLElement;
    const platform = [
      ...root
        .querySelectorAll('[data-slot="sidebar-group"]')[0]!
        .querySelectorAll('button[data-sidebar="menu-button"]'),
    ];
    expect(
      platform.map((item) => [item.textContent?.trim(), item.getAttribute('aria-expanded')]),
    ).toEqual([
      ['Playground', 'true'],
      ['Models', 'false'],
      ['Documentation', 'false'],
      ['Settings', 'false'],
    ]);
    expect(screen.getByRole('button', { name: 'Travel options' })).toBeTruthy();
    const aside = root.querySelector('aside')!;
    expect(aside).toHaveAttribute('data-collapsible', '');
    await user.click(root.querySelector<HTMLElement>('[data-sidebar="trigger"]')!);
    expect(aside).toHaveAttribute('data-collapsible', 'icon');
  });

  it('switches the team from the menu', async () => {
    const user = userEvent.setup();
    await render(Sidebar07);
    await user.click(screen.getByRole('button', { name: /^Acme Inc\s*Enterprise$/ }));
    await user.click(await screen.findByRole('menuitem', { name: /Evil Corp\./ }));
    expect(screen.getByRole('button', { name: /^Evil Corp\.\s*Free$/ })).toBeTruthy();
  });

  // "Settings" is both an item of Playground and an item of the platform group.
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar07);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-07')).failures)).toEqual([
      'Settings',
    ]);
  });
});
