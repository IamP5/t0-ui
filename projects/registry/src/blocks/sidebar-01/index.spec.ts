// The sidebar-01 block: shadcn's grouped docs sidebar beside an inset with a breadcrumb header.
// jsdom has no layout and no stylesheet. Not covered: the painted layout, the fixed sidebar and the
// md breakpoint that turns it into a sheet, which the pixel comparison with ui.shadcn.com checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar01 } from './index';

const bridge = probeBridge();

describe('Sidebar01', () => {
  it('draws one group per section, with Data Fetching active', async () => {
    const { fixture } = await render(Sidebar01);
    const root = fixture.nativeElement as HTMLElement;
    const labels = [...root.querySelectorAll('[data-slot="sidebar-group-label"]')].map((label) =>
      label.textContent?.trim(),
    );
    expect(labels).toEqual([
      'Getting Started',
      'Build Your Application',
      'API Reference',
      'Architecture',
    ]);
    expect(
      root.querySelectorAll('[data-slot="sidebar-content"] [data-sidebar="menu-button"]'),
    ).toHaveLength(25);
    const active = root.querySelectorAll('[data-sidebar="menu-button"][data-active]');
    expect([...active].map((button) => button.textContent?.trim())).toEqual(['Data Fetching']);
    expect(screen.getByRole('textbox', { name: 'Search' })).toHaveAttribute(
      'placeholder',
      'Search the docs...',
    );
  });

  it('switches the version from the menu', async () => {
    const user = userEvent.setup();
    await render(Sidebar01);
    await user.click(screen.getByRole('button', { name: /^Documentation\s*v1\.0\.1$/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'v2.0.0-beta1' }));
    expect(screen.getByRole('button', { name: /^Documentation\s*v2\.0\.0-beta1$/ })).toBeTruthy();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Sidebar01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'sidebar-01')).failures).toEqual([]);
  });
});
