// jsdom has no layout and no stylesheet. Not covered: the widths, the fixed container on the right
// edge and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar14 } from './index';

const bridge = probeBridge();

it('draws the table of contents on the right, with Data Fetching active', async () => {
  await render(Sidebar14);
  const sidebar = screen.getByRole('complementary', { name: 'Table of Contents' });
  expect(sidebar).toHaveAttribute('data-side', 'right');
  expect(within(sidebar).getByRole('link', { name: 'Data Fetching' })).toHaveAttribute('data-active');
  expect(within(sidebar).getAllByRole('link')).toHaveLength(31);
});

it('collapses and expands from the trigger in the header', async () => {
  const { fixture } = await render(Sidebar14);
  const sidebar = screen.getByRole('complementary', { name: 'Table of Contents' });
  const trigger = document.querySelector<HTMLElement>('[data-sidebar="trigger"]')!;
  await userEvent.click(trigger);
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await userEvent.click(trigger);
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'expanded');
});

// shadcn's markup puts some names twice on the page, and a parent row holds its open sub-rows, so
// the bridge reads the parent's row text as theirs. Those names are listed here, each with why;
// any other failure fails the spec.
const KNOWN = new Set<string>([
  // The breadcrumb links to the section, as shadcn's does.
  'Build Your Application',
  // Each section's row holds its pages.
  'Installation', 'Project Structure', 'Routing', 'Data Fetching', 'Rendering', 'Caching', 'Styling',
  'Optimizing', 'Configuring', 'Testing', 'Authentication', 'Deploying', 'Upgrading', 'Examples',
  'Components', 'File Conventions', 'Functions', 'next.config.js Options', 'CLI', 'Edge Runtime',
  'Accessibility', 'Fast Refresh', 'Next.js Compiler', 'Supported Browsers', 'Turbopack', 'Contribution Guide',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar14);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1];
  expect(failures.filter((failure) => !KNOWN.has(label(failure) ?? '')).join('\n')).toBe('');
});
