import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { agentEntries, unnamedEntries } from '../../../testing/agent';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetBackdrop,
  SheetTitle,
  SheetTrigger,
} from './sheet';

const imports = [
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetBackdrop,
  SheetTitle,
  SheetTrigger,
];

const profile = (contentAttrs = '') => `
  <ng-container t0Sheet>
    <button t0SheetTrigger>Edit profile</button>
    <div t0SheetBackdrop></div>
    <div t0SheetContent ${contentAttrs}>
      <div t0SheetHeader>
        <h2 t0SheetTitle>Profile</h2>
        <p t0SheetDescription>Change your details.</p>
      </div>
      <input aria-label="Name" />
      <div t0SheetFooter>
        <button t0SheetClose>Cancel</button>
        <button t0SheetClose value="save">Save changes</button>
      </div>
    </div>
  </ng-container>`;

const agent = createAgent();

describe('Sheet', () => {
  it('opens from its trigger, named by its title and described by its description', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Edit profile' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(trigger);
    const sheet = screen.getByRole('dialog', { name: 'Profile' });
    expect(sheet).toHaveAccessibleDescription('Change your details.');
    expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(trigger).toHaveAttribute('aria-controls', sheet.id);
    expect(trigger).toHaveAttribute('data-open');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('sits on the right unless `side` names another edge', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(screen.getByRole('dialog', { name: 'Profile' })).toHaveAttribute('data-side', 'right');
  });

  it.each(['top', 'right', 'bottom', 'left'])('writes side="%s" to data-side', async (side) => {
    const user = userEvent.setup();
    await render(profile(`side="${side}"`), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const sheet = screen.getByRole('dialog', { name: 'Profile' });
    expect(sheet).toHaveAttribute('data-side', side);
    expect(sheet).toHaveClass(`data-[side=${side}]:motion-slide-from-${side}`);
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
      `<ng-container t0Sheet (beforeOpenChange)="change($event.value, $event.reason, $event.returnValue)">
        <button t0SheetTrigger>Open</button>
        <div t0SheetContent><h2 t0SheetTitle>T</h2><button t0SheetClose value="save">Save</button></div>
      </ng-container>`,
      { imports, componentProperties: { change } },
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(change).toHaveBeenLastCalledWith(false, 'close-press', 'save');
  });

  it('draws the built-in close button as a ghost icon button in the corner', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveClass('absolute', 'top-3', 'right-3', 'size-7');
    expect(close.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('hides the built-in close button with showCloseButton false', async () => {
    const user = userEvent.setup();
    await render(profile('[showCloseButton]="false"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('lets a user class win over the content class', async () => {
    const user = userEvent.setup();
    await render(profile('class="gap-6 data-[side=right]:sm:max-w-lg"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const sheet = screen.getByRole('dialog', { name: 'Profile' });
    expect(sheet).toHaveClass('gap-6', 'data-[side=right]:sm:max-w-lg', 'motion-presence', 'motion-slide');
    expect(sheet).not.toHaveClass('gap-4');
    expect(sheet).not.toHaveClass('data-[side=right]:sm:max-w-sm');
  });

  it('styles a trigger or close as a button only when it names a variant', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Sheet>
        <button t0SheetTrigger variant="outline" size="sm" class="px-6">Open</button>
        <div t0SheetContent [showCloseButton]="false">
          <h2 t0SheetTitle>T</h2>
          <button t0SheetClose class="underline">Plain</button>
          <button t0SheetClose variant="ghost">Ghost</button>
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
    expect(plain.getAttribute('class')).toBe('underline');
    expect(screen.getByRole('button', { name: 'Ghost' })).toHaveAttribute('data-size', 'default');
  });

  it('shows the backdrop only while open, and a press on it closes the sheet', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    const backdrop = document.querySelector('[data-slot="dialog-backdrop"]')!;
    expect(backdrop).toHaveAttribute('hidden');
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(backdrop).not.toHaveAttribute('hidden');
    expect(backdrop).toHaveAttribute('data-open');

    await user.click(backdrop);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit profile' })).toHaveFocus();
  });

  it('binds open two ways', async () => {
    @Component({
      imports: [Sheet, SheetContent, SheetTitle, SheetTrigger],
      template: `
        <ng-container t0Sheet [(open)]="open">
          <button t0SheetTrigger>Open</button>
          <div t0SheetContent><h2 t0SheetTitle>Bound</h2></div>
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

  it('lets an agent open it, press Save changes, and press the built-in close button', async () => {
    const change = vi.fn();
    await render(
      profile().replace('<ng-container t0Sheet>', '<ng-container t0Sheet (beforeOpenChange)="change($event.value, $event.source)">'),
      { imports, componentProperties: { change } },
    );
    const entries = agentEntries(agent);
    expect(unnamedEntries(entries)).toEqual([]);
    const sheet = entries.find((entry) => entry.label === 'Edit profile');
    expect(sheet, 'the sheet is missing from the snapshot').toMatchObject({ component: 'dialog', open: false });
    expect(sheet!.actions).toEqual(expect.arrayContaining(['setOpen', 'press']));

    const opened = await agent.act({ steps: [{ ref: 'Edit profile', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument();
    expect(change).toHaveBeenLastCalledWith(true, 'agent');
    expect(agentEntries(agent).find((entry) => entry.label === 'Profile')).toMatchObject({
      open: true,
      buttons: ['Cancel', 'Save changes', 'Close'],
    });

    const closed = await agent.act({ steps: [{ ref: 'Profile', action: 'press', args: ['Close'] }] });
    expect(closed.ok, closed.error?.message).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const saved = await agent.act({ steps: [{ ref: 'Edit profile', action: 'press', args: ['Save changes'] }] });
    expect(saved.ok, saved.error?.message).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(change).toHaveBeenLastCalledWith(false, 'agent');
  });
});
