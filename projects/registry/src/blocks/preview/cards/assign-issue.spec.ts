// projects/registry/test-setup.ts stubs the popover API and layout for jsdom, and jsdom loads no
// image. Not covered: where the list and the tooltip are placed, the list's width against the
// chips, the avatar photos (only their fallback letters show), and painted styles.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { AssignIssue } from './assign-issue';

const bridge = probeBridge();

const USERS = ['shadcn', 'maxleiter', 'evilrabbit', 'pranathip', 'jorgezreik', 'shuding', 'rauchg'];

const setup = async () => {
  const user = userEvent.setup();
  const { fixture } = await render(AssignIssue);
  await settle();
  return { user, fixture, root: fixture.nativeElement as HTMLElement };
};

const input = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Assignees' });
const chips = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => [
    chip.textContent?.replace(/\s+/g, ' ').trim(),
    chip.querySelector('img')?.getAttribute('src'),
    chip.querySelector('img')?.getAttribute('alt'),
  ]);
const chip = (username: string) => [`${username.charAt(0)} ${username}`, `https://github.com/${username}.png`, username];
const options = () => screen.queryAllByRole('option').map((option) => option.textContent?.replace(/\s+/g, ' ').trim());
const selected = () =>
  screen.queryAllByRole('option', { selected: true }).map((option) => option.querySelector('img')?.getAttribute('alt'));

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

describe('AssignIssue', () => {
  it('shows the heading, an add button named by its tooltip, and shadcn assigned as a chip with an avatar', async () => {
    const { root } = await setup();
    expect(screen.getByText('Assign Issue')).toBeVisible();
    expect(screen.getByText('Select users to assign to this issue.')).toBeVisible();
    const add = screen.getByRole('button', { name: 'Add user' });
    expect(add).toHaveAttribute('data-variant', 'outline');
    expect(add).toHaveAttribute('data-size', 'icon-xs');
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('Add user');
    expect(chips(root)).toEqual([chip('shadcn')]);
    expect(screen.getByRole('button', { name: 'Remove' })).toBeVisible();
    expect(input()).toHaveAttribute('placeholder', '');
  });

  it('is agent-ready, with the seven users as the choices of one named field', async () => {
    const { fixture } = await setup();
    const ready = await checkAgentReady(bridge, fixture, 'assign-issue');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([10, 5]);
    const entries = agentEntries(bridge.agent);
    expect(entries.filter((entry) => entry.component !== 'avatar').map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Add user'],
      ['combobox', 'Assignees'],
    ]);
    const field = entries.find((entry) => entry.component === 'combobox')!;
    expect(field['value']).toEqual(['shadcn']);
    expect((field['items'] as { label: string }[]).map((item) => item.label)).toEqual(USERS);
  });

  it('lists the seven users with their avatars when the field opens, with shadcn checked', async () => {
    const { user } = await setup();
    await user.click(input());
    await settle();
    expect(options()).toEqual(USERS.map((username) => `${username.charAt(0)} ${username}`));
    expect(selected()).toEqual(['shadcn']);
  });

  it('adds a chip for each user an agent assigns', async () => {
    const { root } = await setup();
    await act('Assignees', 'setValue', ['shadcn', 'rauchg', 'shuding']);
    expect(chips(root)).toEqual([chip('shadcn'), chip('rauchg'), chip('shuding')]);
  });

  it('filters the list as a person types, and Enter assigns the first match', async () => {
    const { user, root } = await setup();
    await user.click(input());
    await user.keyboard('max');
    await settle();
    expect(options()).toEqual(['m maxleiter']);
    await user.keyboard('{Enter}');
    await settle();
    expect(chips(root)).toEqual([chip('shadcn'), chip('maxleiter')]);
  });

  it('says so when no user matches what was typed', async () => {
    const { user } = await setup();
    await user.click(input());
    await user.keyboard('nobody');
    await settle();
    expect(options()).toEqual([]);
    expect(screen.getByText('No users found.')).toBeVisible();
  });

  it('removes the last chip on Backspace, and the empty field shows its placeholder', async () => {
    const { user, root } = await setup();
    await user.click(input());
    await user.keyboard('{Backspace}');
    await settle();
    expect(chips(root)).toEqual([]);
    expect(input()).toHaveAttribute('placeholder', 'Select a item...');
  });

  it("removes a user with the chip's remove button", async () => {
    const { user, root } = await setup();
    await act('Assignees', 'setValue', ['shadcn', 'evilrabbit']);
    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0]!);
    await settle();
    expect(chips(root)).toEqual([chip('evilrabbit')]);
  });

  it('unassigns everyone when an agent clears the field', async () => {
    const { root } = await setup();
    await act('Assignees', 'clear');
    expect(chips(root)).toEqual([]);
    expect(input()).toHaveAttribute('placeholder', 'Select a item...');
  });

  it('lets an agent press the add button by its tooltip text', async () => {
    await setup();
    await act('Add user', 'press');
  });
});
