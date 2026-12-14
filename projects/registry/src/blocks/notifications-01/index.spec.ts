// The notifications-01 block: the same actions from the menu of a row and from its swipe actions, the
// unread count, the three tabs, undo, and every control usable by an agent.
//
// jsdom has no layout and no stylesheet, so this file stubs:
//   [popover]            -> display: block, because jsdom's popover never opens and the UA sheet hides it
//   swipe actions group  -> a 100 by 60 box, because a side with no width has no actions to show
// Not covered: the swipe itself, and how a row and the empty state open and close.
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Notifications01 } from './index';

document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.matches('[data-slot="swipe-actions-group"]') ? new DOMRect(0, 0, 100, 60) : new DOMRect();
  });
});
afterEach(() => vi.restoreAllMocks());

const bridge = probeBridge();

async function renderBlock() {
  const user = userEvent.setup();
  const { fixture } = await render(Notifications01);
  await fixture.whenStable();
  const block = fixture.nativeElement as HTMLElement;
  const choose = async (row: string, item: string) => {
    await user.click(screen.getByRole('button', { name: `Actions for ${row}` }));
    await user.click(await screen.findByRole('menuitem', { name: item }));
  };
  const senders = () =>
    [...block.querySelectorAll('[data-slot="swipe-actions"]')].map((row) => row.getAttribute('aria-label')!.replace('Notification from ', '').split(',')[0]);
  const unread = () => block.querySelectorAll('li .sr-only').length;
  return { user, fixture, block, choose, senders, unread };
}

const INBOX = ['Olivia Martin', 'Deployments', 'Jackson Lee', 'Billing', 'Sofia Davis'];

describe('notifications-01', () => {
  it('draws the inbox, and is agent-ready', async () => {
    const { fixture, senders, unread } = await renderBlock();
    expect(senders()).toEqual(INBOX);
    expect(unread()).toBe(3);
    expect((await checkAgentReady(bridge, fixture, 'notifications-01')).failures).toEqual([]);
  });

  it('deletes from the menu, and undo puts the row back in its place', async () => {
    const { user, choose, senders } = await renderBlock();
    await choose('Jackson Lee, Invoice export', 'Delete');
    await waitFor(() => expect(senders()).toEqual(INBOX.filter((name) => name !== 'Jackson Lee')));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(senders()).toEqual(INBOX));
  });

  it('archives with the keys of the swipe actions, and the archive moves it back', async () => {
    const { user, choose, senders } = await renderBlock();
    screen.getByRole('group', { name: 'Notification from Olivia Martin, Q3 roadmap' }).focus();
    await user.keyboard('{ArrowLeft}{Enter}');
    await waitFor(() => expect(senders()).toEqual(INBOX.slice(1)));
    await user.click(screen.getByRole('tab', { name: 'Archive' }));
    await waitFor(() => expect(senders()).toEqual(['Olivia Martin', 'William Kim']));
    await choose('Olivia Martin, Q3 roadmap', 'Move to inbox');
    await waitFor(() => expect(senders()).toEqual(['William Kim']));
    await user.click(screen.getByRole('tab', { name: 'Inbox' }));
    await waitFor(() => expect(senders()).toEqual(INBOX));
  });

  it('marks a row as read when its link is opened, and from its menu', async () => {
    const { user, choose, unread } = await renderBlock();
    await user.click(screen.getByRole('link', { name: 'Open Q3 roadmap' }));
    await waitFor(() => expect(unread()).toBe(2));
    await choose('Deployments, acme-web', 'Mark as read');
    await waitFor(() => expect(unread()).toBe(1));
    await choose('Deployments, acme-web', 'Mark as unread');
    await waitFor(() => expect(unread()).toBe(2));
  });

  it('marks all as read: the button keeps the focus, Unread is empty, and undo fills it', async () => {
    const { user, senders } = await renderBlock();
    await user.click(screen.getByRole('tab', { name: 'Unread' }));
    await waitFor(() => expect(senders()).toEqual(INBOX.slice(0, 3)));
    const all = screen.getByRole('button', { name: 'Mark all as read' });
    await user.click(all);
    await waitFor(() => expect(senders()).toEqual([]));
    expect(document.activeElement).toBe(all);
    expect(all.getAttribute('aria-disabled')).toBe('true');
    within(screen.getByRole('tabpanel')).getByText('You are all caught up');
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(senders()).toEqual(INBOX.slice(0, 3)));
  });
});
