import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkPattern } from '@ui-sdk/core/testing';
import { Tabs, TabsList, TabsPanel, TabsTab } from './tabs';

const imports = [Tabs, TabsList, TabsPanel, TabsTab];

const settings = (listAttrs = '', rootAttrs = '') => `
  <div t0Tabs defaultValue="account" ${rootAttrs}>
    <div t0TabsList aria-label="Settings" ${listAttrs}>
      <button t0TabsTab value="account">Account</button>
      <button t0TabsTab value="password">Password</button>
      <button t0TabsTab value="billing" disabled>Billing</button>
    </div>
    <div t0TabsPanel value="account">Manage your profile.</div>
    <div t0TabsPanel value="password">Choose a new password.</div>
    <div t0TabsPanel value="billing">Update your card.</div>
  </div>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Tabs', () => {
  it('renders a named tablist with the default tab selected and its panel shown', async () => {
    await render(settings(), { imports });
    const list = screen.getByRole('tablist', { name: 'Settings' });
    const [account, password, billing] = within(list).getAllByRole('tab');
    expect(account).toHaveAttribute('aria-selected', 'true');
    expect(password).toHaveAttribute('aria-selected', 'false');
    expect(billing).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Account' })).toHaveTextContent('Manage your profile.');
    expect(screen.queryByText('Choose a new password.')).not.toBeVisible();
  });

  it('moves the selection with arrow keys and skips nothing on click', async () => {
    const user = userEvent.setup();
    await render(settings(), { imports });
    const account = screen.getByRole('tab', { name: 'Account' });
    account.focus();
    await user.keyboard('{ArrowRight}');
    const password = screen.getByRole('tab', { name: 'Password' });
    expect(password).toHaveFocus();
    expect(password).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Password' })).toBeVisible();
    await user.keyboard('{ArrowLeft}');
    expect(account).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Billing' }));
    expect(account).toHaveAttribute('aria-selected', 'true');
  });

  it('emits valueChange', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(settings('', '(valueChange)="change($event)"'), {
      imports,
      componentProperties: { change },
    });
    await user.click(screen.getByRole('tab', { name: 'Password' }));
    expect(change).toHaveBeenCalledWith('password');
  });

  it('renders the sliding indicator inside the list', async () => {
    await render(settings(), { imports });
    const list = screen.getByRole('tablist', { name: 'Settings' });
    const indicator = list.querySelector('[data-slot="tabs-indicator"]');
    expect(indicator).toHaveClass('motion-indicator', 'bg-background');
    expect(list).toHaveAttribute('data-variant', 'default');
  });

  it('sets the line variant hook on the list and its indicator', async () => {
    await render(settings('variant="line"'), { imports });
    const list = screen.getByRole('tablist', { name: 'Settings' });
    expect(list).toHaveAttribute('data-variant', 'line');
    expect(list).toHaveClass('bg-transparent');
    expect(list.querySelector('[data-slot="tabs-indicator"]')).toHaveClass('bg-foreground');
  });

  it('lets a user class win over the list and tab classes', async () => {
    await render(
      `<div t0Tabs defaultValue="a">
        <div t0TabsList aria-label="L" class="p-1 bg-card"><button t0TabsTab value="a" class="px-4">A</button></div>
        <div t0TabsPanel value="a">Panel A</div>
      </div>`,
      { imports },
    );
    const list = screen.getByRole('tablist', { name: 'L' });
    expect(list).toHaveClass('p-1', 'bg-card');
    expect(list).not.toHaveClass('p-[3px]');
    expect(list).not.toHaveClass('bg-muted');
    const tab = screen.getByRole('tab', { name: 'A' });
    expect(tab).toHaveClass('px-4');
    expect(tab).not.toHaveClass('px-1.5');
  });

  it('follows vertical orientation with up and down arrows', async () => {
    const user = userEvent.setup();
    await render(settings('', 'orientation="vertical"'), { imports });
    const list = screen.getByRole('tablist', { name: 'Settings' });
    expect(list).toHaveAttribute('aria-orientation', 'vertical');
    screen.getByRole('tab', { name: 'Account' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tab', { name: 'Password' })).toHaveAttribute('aria-selected', 'true');
  });

  it('passes the tabs pattern check', async () => {
    await render(settings(), { imports });
    await checkPattern(screen.getByRole('tablist').parentElement!, 'tabs');
  });

  it('lets an agent select a tab by its name', async () => {
    await render(settings(), { imports });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toContain('Settings');
    const result = await agent.act({
      steps: [{ ref: 'Settings', action: 'setValue', args: ['password'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('tab', { name: 'Password' })).toHaveAttribute('aria-selected', 'true');
  });
});
