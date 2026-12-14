import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import {
  Toast,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  Toaster,
  createToaster,
} from './toast';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const TOASTER = `
  <button t0Button (action)="show()">Show Toast</button>
  <div t0Toaster [toaster]="queue"></div>
`;

const DURATION = 3000;
const newQueue = () => createToaster();
type Queue = ReturnType<typeof newQueue>;

/** A page with one button and a toaster over a queue of its own, so no test sees another's toasts. */
async function setup(show: (queue: Queue) => void, template = TOASTER) {
  const queue = newQueue();
  const view = await render(template, {
    imports: [Button, Toaster, ToastRegion, Toast, ToastContent, ToastTitle, ToastDescription, ToastClose],
    componentProperties: { queue, show: () => show(queue) },
  });
  return { queue, user: userEvent.setup(), ...view };
}

const eventToast = (onAction?: () => void) => (queue: Queue) =>
  queue('Event created', { description: 'Sunday, December 3 at 9:00 AM', action: { label: 'Undo', onAction } });

describe('Toast', () => {
  it('shows a toast with its title, description, action and close button in the Notifications region', async () => {
    const { user } = await setup(eventToast());
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('data-slot', 'toast-region');
    const toast = within(region).getByRole('listitem');
    expect(toast).toHaveAttribute('data-slot', 'toast');
    expect(toast).toHaveAccessibleName('Event created');
    expect(toast).toHaveAccessibleDescription('Sunday, December 3 at 9:00 AM');
    expect(toast).toHaveClass('rounded-2xl', 'bg-popover', 'text-popover-foreground');
    expect(toast.querySelector('[data-slot="toast-icon"]')).toBeNull();
    const action = within(toast).getByRole('button', { name: 'Undo' });
    expect(action).toHaveAttribute('data-variant', 'outline');
    expect(action).toHaveAttribute('data-size', 'sm');
    const close = within(toast).getByRole('button', { name: 'Close toast' });
    expect(close).toHaveAttribute('data-variant', 'ghost');
    expect(close).toHaveAttribute('data-size', 'icon-sm');
  });

  it('is no landmark while it has no toast', async () => {
    const { container } = await setup(eventToast());
    expect(screen.queryByRole('region')).toBeNull();
    expect(container.ownerDocument.querySelector('[data-slot="toast-region"]')).not.toBeNull();
  });

  it('draws an icon for the type of the toast, in the destructive color for an error', async () => {
    const { user } = await setup((queue) => {
      queue.success('Changes saved');
      queue.error('The changes were not saved');
    });
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const [error, success] = screen.getAllByRole('listitem');
    expect(error).toHaveAttribute('data-type', 'error');
    expect(error!.querySelector('[data-slot="toast-icon"] svg')).toHaveClass('text-destructive');
    expect(success).toHaveAttribute('data-type', 'success');
    expect(success!.querySelector('[data-slot="toast-icon"] svg')).not.toHaveClass('text-destructive');
  });

  it('keeps the loader, faded out, under the icon of the result', async () => {
    const { queue, user } = await setup((queue) => queue.loading('Uploading', { id: 'upload' }));
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const icons = () =>
      [...screen.getByRole('listitem').querySelectorAll('[data-slot="toast-icon"] > svg')].map((icon) => [
        icon.classList.contains('motion-spin') ? 'loader' : 'result',
        icon.getAttribute('data-swap'),
      ]);
    expect(icons()).toEqual([['loader', null]]);
    queue.success('Uploaded', { id: 'upload' });
    await waitFor(() => expect(icons()).toEqual([['loader', 'out'], ['result', null]]));
    queue.loading('Uploading again', { id: 'upload' });
    await waitFor(() => expect(icons()).toEqual([['loader', null]]));
  });

  it('runs the action and closes', async () => {
    const undo = vi.fn();
    const { user } = await setup(eventToast(undo));
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(undo).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
  });

  it('draws no action button for a toast without an action', async () => {
    const { user } = await setup((queue) => queue('Event created'));
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const toast = screen.getByRole('listitem');
    expect(toast.querySelector('[data-slot="toast-action"]')).toBeNull();
    expect(within(toast).getAllByRole('button')).toHaveLength(1);
  });

  it('closes with its close button and with Escape, and gives focus back', async () => {
    const { user } = await setup(eventToast());
    const trigger = screen.getByRole('button', { name: 'Show Toast' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Close toast' }));
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
    expect(trigger).toHaveFocus();

    await user.keyboard('{Enter}{F6}');
    expect(screen.getByRole('listitem')).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
    expect(trigger).toHaveFocus();
  });

  // The clock is faked, so a slow machine cannot let the toast leave before the test has seen it.
  it('leaves on its own after its duration', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
    try {
      await setup((queue) => queue('Event created', { duration: DURATION }));
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
      const trigger = screen.getByRole('button', { name: 'Show Toast' });
      trigger.focus();
      await user.keyboard('{Enter}');
      expect(screen.getByRole('listitem')).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(DURATION - 100);
      expect(screen.getByRole('listitem')).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(200);
      expect(screen.queryByRole('listitem')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('passes the side, the alignment, the label and a class to the region', async () => {
    const { user } = await setup(
      eventToast(),
      `<button t0Button (action)="show()">Show Toast</button>
       <div t0Toaster [toaster]="queue" side="top" align="start" aria-label="Alerts" class="max-w-md"></div>`,
    );
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const region = screen.getByRole('region', { name: 'Alerts' });
    expect(region).toHaveAttribute('data-side', 'top');
    expect(region).toHaveAttribute('data-align', 'start');
    expect(region).toHaveClass('fixed', 'max-w-md');
    expect(region).not.toHaveClass('max-w-sm');
  });

  it('renders a toast of your own in t0ToastRegion', async () => {
    const { user } = await setup(
      eventToast(),
      `<button t0Button (action)="show()">Show Toast</button>
       <div t0ToastRegion [toaster]="queue">
         <ng-template let-toast>
           <li [t0Toast]="toast" class="rounded-md">
             <div t0ToastContent>
               <div t0ToastTitle></div>
               <div t0ToastDescription></div>
               <button t0ToastClose>Dismiss</button>
             </div>
           </li>
         </ng-template>
       </div>`,
    );
    await user.click(screen.getByRole('button', { name: 'Show Toast' }));
    const toast = screen.getByRole('listitem');
    expect(toast).toHaveAccessibleName('Event created');
    expect(toast).toHaveClass('rounded-md');
    expect(toast).not.toHaveClass('rounded-2xl');
    const close = within(toast).getByRole('button', { name: 'Close toast' });
    expect(close).toHaveTextContent('Dismiss');
    expect(close.querySelector('svg')).toBeNull();
    await user.click(close);
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
  });

  it('lets an agent read a toast and press its action by name', async () => {
    const undo = vi.fn();
    await setup(eventToast(undo));
    const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    expect(entries().map((entry) => [entry.component, entry.label])).toEqual([['button', 'Show Toast']]);

    const shown = await agent.act({ steps: [{ ref: 'Show Toast', action: 'press' }] });
    expect(shown.ok, shown.error?.message).toBe(true);
    for (const entry of entries()) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const toast = entries().find((entry) => entry.component === 'toast');
    expect(toast).toMatchObject({
      label: 'Event created',
      actions: ['pause', 'press'],
      buttons: ['Undo', 'Close toast'],
    });
    expect(toast!.text).toEqual(expect.arrayContaining(['Event created', 'Sunday, December 3 at 9:00 AM']));

    const pressed = await agent.act({ steps: [{ ref: 'Event created', action: 'press', args: ['Undo'] }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(undo).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
    expect(entries().some((entry) => entry.component === 'toast')).toBe(false);
  });
});
