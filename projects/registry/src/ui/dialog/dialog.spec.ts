import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';

const imports = [
  Button,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
];

const profile = (contentAttrs = '') => `
  <ng-container t0Dialog>
    <button t0DialogTrigger>Edit profile</button>
    <div t0DialogBackdrop></div>
    <div t0DialogContent ${contentAttrs}>
      <div t0DialogHeader>
        <h2 t0DialogTitle>Profile</h2>
        <p t0DialogDescription>Change your details.</p>
      </div>
      <input aria-label="Name" />
      <div t0DialogFooter>
        <button t0DialogClose>Cancel</button>
        <button t0DialogClose value="save">Save changes</button>
      </div>
    </div>
  </ng-container>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Dialog', () => {
  it('opens from its trigger, named by its title and described by its description', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Edit profile' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Profile' });
    expect(dialog).toHaveAccessibleDescription('Change your details.');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(trigger).toHaveAttribute('aria-controls', dialog.id);
    expect(trigger).toHaveAttribute('data-open');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('opens with Enter and Space, and Escape returns focus to the trigger', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    const trigger = screen.getByRole('button', { name: 'Edit profile' });
    for (const key of ['{Enter}', ' ']) {
      trigger.focus();
      await user.keyboard(key);
      expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
  });

  it('closes from Cancel, Save changes and the built-in close button', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    for (const name of ['Cancel', 'Save changes', 'Close']) {
      await user.click(screen.getByRole('button', { name: 'Edit profile' }));
      await user.click(screen.getByRole('button', { name }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Edit profile' })).toHaveFocus();
    }
  });

  it('reports the closing value through beforeOpenChange', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<ng-container t0Dialog (beforeOpenChange)="change($event.value, $event.reason, $event.returnValue)">
        <button t0DialogTrigger>Open</button>
        <div t0DialogContent><h2 t0DialogTitle>T</h2><button t0DialogClose value="save">Save</button></div>
      </ng-container>`,
      { imports, componentProperties: { change } },
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(change).toHaveBeenLastCalledWith(false, 'close-press', 'save');
  });

  it('hides the built-in close button with showCloseButton false', async () => {
    const user = userEvent.setup();
    await render(profile('[showCloseButton]="false"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('lets a user class win over the content class', async () => {
    const user = userEvent.setup();
    await render(profile('class="p-6 sm:max-w-lg"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const dialog = screen.getByRole('dialog', { name: 'Profile' });
    expect(dialog).toHaveClass('p-6', 'sm:max-w-lg', 'motion-presence', 'motion-zoom');
    expect(dialog).not.toHaveClass('p-4');
    expect(dialog).not.toHaveClass('sm:max-w-sm');
  });

  it('styles a trigger or close as a button only when it names a variant', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Dialog>
        <button t0DialogTrigger variant="outline" size="sm" class="px-6">Open</button>
        <div t0DialogContent [showCloseButton]="false">
          <h2 t0DialogTitle>T</h2>
          <button t0DialogClose class="underline">Plain</button>
          <button t0DialogClose variant="ghost">Ghost</button>
        </div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).toHaveAttribute('data-size', 'sm');
    expect(trigger).toHaveClass('border-border', 'h-7', 'px-6');
    expect(trigger).not.toHaveClass('px-2.5');

    await user.click(trigger);
    const plain = screen.getByRole('button', { name: 'Plain' });
    expect(plain).not.toHaveAttribute('data-variant');
    expect(plain).not.toHaveAttribute('data-size');
    expect(plain.getAttribute('class')).toBe('underline');
    expect(screen.getByRole('button', { name: 'Ghost' })).toHaveAttribute('data-size', 'default');
  });

  it('shows the backdrop only while open', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    const backdrop = document.querySelector('[data-slot="dialog-backdrop"]')!;
    expect(backdrop).toHaveAttribute('hidden');
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(backdrop).not.toHaveAttribute('hidden');
    expect(backdrop).toHaveAttribute('data-open');
  });

  it('binds open two ways', async () => {
    @Component({
      imports: [Dialog, DialogContent, DialogTitle, DialogTrigger],
      template: `
        <ng-container t0Dialog [(open)]="open">
          <button t0DialogTrigger>Open</button>
          <div t0DialogContent><h2 t0DialogTitle>Bound</h2></div>
        </ng-container>
        <output>{{ open() ? 'open' : 'closed' }}</output>`,
    })
    class Bound {
      readonly open = signal(false);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Bound);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('open', { selector: 'output' })).toBeInTheDocument();
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps a nested dialog on top: Escape closes only the inner one', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Dialog>
        <button t0DialogTrigger>Outer</button>
        <div t0DialogContent>
          <h2 t0DialogTitle>Outer title</h2>
          <ng-container t0Dialog>
            <button t0DialogTrigger>Inner</button>
            <div t0DialogContent><h2 t0DialogTitle>Inner title</h2></div>
          </ng-container>
        </div>
      </ng-container>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'Outer' }));
    await user.click(screen.getByRole('button', { name: 'Inner' }));
    expect(screen.getByRole('dialog', { name: 'Outer title' })).toHaveStyle('--dialog-stack: 1');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Inner title' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Outer title' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inner' })).toHaveFocus();
  });

  // ui-sdk waits for the exit animation to finish, and stops waiting 50ms after the duration the
  // styles declare. jsdom declares none, so on real time the wait ended after 50ms, and a slow
  // machine reached that before the test looked. The fixture declares 10s and the clock is faked:
  // the test looks at 5s, then finishes the animation and lets no time pass.
  it('stays on the page until its exit animation finishes', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date', 'performance'] });
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const original = Element.prototype.getAnimations;
    Element.prototype.getAnimations = function (this: Element) {
      return this.matches('[data-slot="dialog-content"][data-ending-style]')
        ? ([{ finished, playState: 'running', cancel() {} }] as unknown as Animation[])
        : [];
    };
    try {
      await render(profile('style="animation-duration: 10s"'), { imports });
      await user.click(screen.getByRole('button', { name: 'Edit profile' }));
      const dialog = screen.getByRole('dialog', { name: 'Profile' });
      await user.keyboard('{Escape}');
      await vi.advanceTimersByTimeAsync(5_000);
      expect(dialog).toHaveAttribute('data-ending-style');
      expect(dialog).not.toHaveAttribute('hidden');
      finish();
      await vi.advanceTimersByTimeAsync(0);
      expect(dialog).toHaveAttribute('hidden');
    } finally {
      Element.prototype.getAnimations = original;
      // ui-sdk still has timers and frames to run. Dropped, they would leave it waiting in the next test.
      await vi.runOnlyPendingTimersAsync();
      vi.useRealTimers();
    }
  });

  it('lets an agent open it and press Save changes', async () => {
    await render(profile(), { imports });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toContain('Edit profile');

    const result = await agent.act({
      steps: [{ ref: 'Edit profile', action: 'press', args: ['Save changes'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
