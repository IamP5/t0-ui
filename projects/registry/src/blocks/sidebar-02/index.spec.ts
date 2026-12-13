// The sidebar-02 block: shadcn's docs sidebar with a collapsible group per section, beside an inset
// whose header sticks over 24 rows. jsdom has no layout and no stylesheet. Not covered: the painted
// layout, the sticky header and the md breakpoint, which the pixel comparison with ui.shadcn.com checks.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar02 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

describe('Sidebar02', () => {
  it('draws one open collapsible group per section, with the label as its trigger', async () => {
    const { fixture } = await render(Sidebar02);
    const root = fixture.nativeElement as HTMLElement;
    const triggers = [...root.querySelectorAll('[data-sidebar="group-label"]')];
    expect(triggers.map((trigger) => trigger.textContent?.trim())).toEqual([
      'Getting Started',
      'Build Your Application',
      'API Reference',
      'Architecture',
      'Community',
    ]);
    for (const trigger of triggers) {
      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveClass('h-8', 'text-sm', 'text-sidebar-foreground');
    }
    expect(
      root.querySelectorAll('[data-slot="sidebar-content"] [data-sidebar="menu-button"]'),
    ).toHaveLength(26);
    expect(root.querySelectorAll('main .aspect-video')).toHaveLength(24);
  });

  it('closes a section from its label', async () => {
    const user = userEvent.setup();
    await render(Sidebar02);
    const trigger = screen.getByRole('button', { name: 'Community' });
    expect(screen.getByRole('link', { name: 'Contribution Guide' })).toBeTruthy();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Contribution Guide' })).toBeNull();
  });

  // The breadcrumb's link and a section's trigger have the same text, "Build Your Application".
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar02);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-02')).failures)).toEqual([
      'Build Your Application',
    ]);
  });
});
