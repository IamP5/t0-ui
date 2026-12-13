// The sidebar-03 block: shadcn's docs sidebar with every section's submenu shown, beside an inset
// with a breadcrumb header. jsdom has no layout and no stylesheet. Not covered: the painted layout
// and the md breakpoint, which the pixel comparison with ui.shadcn.com checks.
import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar03 } from './index';

const bridge = probeBridge();

// The names of the controls a failure says an agent cannot tell apart.
const ambiguous = (failures: readonly string[]) =>
  failures.map((failure) => /^[^:]+: "(.+?)" names /.exec(failure)?.[1] ?? failure);

const PAGES = [
  'Installation',
  'Project Structure',
  'Build Your Application',
  'Routing',
  'Data Fetching',
  'Rendering',
  'Caching',
  'Styling',
  'Optimizing',
  'Configuring',
  'Testing',
  'Authentication',
  'Deploying',
  'Upgrading',
  'Examples',
  'Components',
  'File Conventions',
  'Functions',
  'next.config.js Options',
  'CLI',
  'Edge Runtime',
  'Accessibility',
  'Fast Refresh',
  'Next.js Compiler',
  'Supported Browsers',
  'Turbopack',
  'Contribution Guide',
];

describe('Sidebar03', () => {
  it('draws a menu button per section with its submenu, and Data Fetching active', async () => {
    const { fixture } = await render(Sidebar03);
    const root = fixture.nativeElement as HTMLElement;
    const sections = [
      ...root.querySelectorAll('[data-slot="sidebar-content"] [data-sidebar="menu-button"]'),
    ];
    expect(sections.map((section) => section.textContent?.trim())).toEqual([
      'Getting Started',
      'Build Your Application',
      'API Reference',
      'Architecture',
      'Community',
    ]);
    expect(root.querySelectorAll('[data-slot="sidebar-menu-sub"]')).toHaveLength(5);
    expect(root.querySelectorAll('[data-sidebar="menu-sub-button"]')).toHaveLength(26);
    const active = root.querySelectorAll('[data-sidebar="menu-sub-button"][data-active]');
    expect([...active].map((button) => button.textContent?.trim())).toEqual(['Data Fetching']);
  });

  // A section's link and its submenu share one list item, so the row of the link holds the name of every page
  // under it, and "Build Your Application" is also the breadcrumb's link.
  it('is agent-ready but for the names shadcn gives twice', async () => {
    const { fixture } = await render(Sidebar03);
    await fixture.whenStable();
    expect(ambiguous((await checkAgentReady(bridge, fixture, 'sidebar-03')).failures)).toEqual(
      PAGES,
    );
  });
});
