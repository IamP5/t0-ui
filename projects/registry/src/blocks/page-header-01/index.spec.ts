// The page-header-01 block: the path, the title and its actions, and a panel for each tab.
// Not covered: the line that glides between the tabs, which verification/motion/tabs.test.ts checks.
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { PageHeader01 } from './index';

const bridge = probeBridge();

describe('PageHeader01', () => {
  it('names the page in the path and in the title', async () => {
    const { getByRole } = await render(PageHeader01);
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Checkout redesign');
    expect(getByRole('navigation', { name: 'breadcrumb' }).querySelector('[aria-current=page]')!.textContent).toBe('Checkout redesign');
    for (const name of ['New issue', 'Share', 'More actions']) expect(getByRole('button', { name })).toBeTruthy();
  });

  it('shows the panel of the chosen tab, and counts the issues it lists', async () => {
    const { getByRole, fixture } = await render(PageHeader01);
    expect(getByRole('tabpanel').textContent).toContain('Milestones');

    const issues = getByRole('tab', { name: /^Issues/ });
    await userEvent.click(issues);
    await fixture.whenStable();
    const listed = within(getByRole('list', { name: 'Issues' })).getAllByRole('listitem');
    expect(issues.textContent).toContain(String(listed.length));

    await userEvent.keyboard('{ArrowRight}');
    await fixture.whenStable();
    expect(getByRole('list', { name: 'Files' })).toBeTruthy();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(PageHeader01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'page-header-01')).failures).toEqual([]);
  });
});
