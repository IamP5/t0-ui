// The sidebar-05 block: shadcn's docs sidebar with a collapsible submenu per section, the second
// one open. jsdom has no layout and no stylesheet. Not covered: the painted layout and the md
// breakpoint, which the pixel comparison with ui.shadcn.com checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar05 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

describe('Sidebar05', () => {
  it('opens only the second section, and its trigger looks like a menu button', async () => {
    const { fixture } = await render(Sidebar05);
    const root = fixture.nativeElement as HTMLElement;
    const triggers = [
      ...root.querySelectorAll('[data-slot="sidebar-content"] [data-sidebar="menu-button"]'),
    ];
    expect(
      triggers.map((trigger) => [
        trigger.textContent?.trim(),
        trigger.getAttribute('aria-expanded'),
      ]),
    ).toEqual([
      ['Getting Started', 'false'],
      ['Build Your Application', 'true'],
      ['API Reference', 'false'],
      ['Architecture', 'false'],
      ['Community', 'false'],
    ]);
    for (const trigger of triggers) expect(trigger).toHaveClass('peer/menu-button', 'h-8');
    const active = root.querySelectorAll('[data-sidebar="menu-sub-button"][data-active]');
    expect([...active].map((button) => button.textContent?.trim())).toEqual(['Data Fetching']);
  });

  it('opens a section from its menu button', async () => {
    const user = userEvent.setup();
    await render(Sidebar05);
    const trigger = screen.getByRole('button', { name: 'Architecture' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('link', { name: 'Turbopack' })).toBeTruthy();
  });

  // The breadcrumb's link and a section's trigger have the same text, "Build Your Application".
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar05);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-05')).failures)).toEqual([
      'Build Your Application',
    ]);
  });
});
