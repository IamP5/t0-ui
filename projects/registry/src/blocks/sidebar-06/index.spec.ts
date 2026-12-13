// The sidebar-06 block: shadcn's docs sidebar with each section's pages in a dropdown menu, and a
// newsletter card in the footer. jsdom has no layout and no stylesheet. Not covered: the painted
// layout, where the menus open, and the md breakpoint, which the pixel comparison checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar06 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

describe('Sidebar06', () => {
  it('draws a menu trigger per section and the opt-in card in the footer', async () => {
    const { fixture } = await render(Sidebar06);
    const root = fixture.nativeElement as HTMLElement;
    const triggers = [
      ...root.querySelectorAll('[data-slot="sidebar-content"] [data-sidebar="menu-button"]'),
    ];
    expect(triggers.map((trigger) => trigger.textContent?.trim())).toEqual([
      'Getting Started',
      'Build Your Application',
      'API Reference',
      'Architecture',
    ]);
    const footer = root.querySelector('[data-slot="sidebar-footer"]')!;
    expect(footer.querySelector('[data-slot="card"]')?.textContent).toContain(
      'Subscribe to our newsletter',
    );
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('type', 'email');
  });

  it('lists the pages of a section in its menu', async () => {
    const user = userEvent.setup();
    await render(Sidebar06);
    await user.click(screen.getByRole('button', { name: 'Getting Started' }));
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Installation',
      'Project Structure',
    ]);
  });

  // The breadcrumb's link and a section's menu have the same text, "Build Your Application".
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar06);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-06')).failures)).toEqual([
      'Build Your Application',
    ]);
  });
});
