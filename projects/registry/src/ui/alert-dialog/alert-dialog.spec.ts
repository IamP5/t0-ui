import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog';

const imports = [
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
];

const project = (contentAttrs = '') => `
  <ng-container t0AlertDialog (beforeOpenChange)="change($event.value, $event.reason, $event.source, $event.returnValue)">
    <button t0AlertDialogTrigger variant="destructive">Delete project</button>
    <div t0AlertDialogBackdrop></div>
    <div t0AlertDialogContent ${contentAttrs}>
      <div t0AlertDialogHeader>
        <div t0AlertDialogMedia></div>
        <h2 t0AlertDialogTitle>Delete Apollo?</h2>
        <p t0AlertDialogDescription>The project and its files are deleted for everyone.</p>
      </div>
      <div t0AlertDialogFooter>
        <button t0AlertDialogClose>Cancel</button>
        <button t0AlertDialogAction variant="ghost" (action)="learn()">Learn more</button>
        <button t0AlertDialogClose value="confirm" variant="destructive" data-agent-confirm="Deletes the project and all its files">Erase forever</button>
      </div>
    </div>
  </ng-container>`;

const setup = async (contentAttrs = '') => {
  const change = vi.fn();
  const learn = vi.fn();
  const user = userEvent.setup();
  await render(project(contentAttrs), { imports, componentProperties: { change, learn } });
  return { change, learn, user, trigger: screen.getByRole('button', { name: 'Delete project' }) };
};

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
// One bridge for the file. A step on the `data-agent-confirm` button asks `allow`, which a test flips.
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

describe('AlertDialog', () => {
  it('opens as a modal alert dialog, named by its title and described by its description', async () => {
    const { user, trigger } = await setup();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(trigger);
    const dialog = screen.getByRole('alertdialog', { name: 'Delete Apollo?' });
    expect(dialog).toHaveAccessibleDescription('The project and its files are deleted for everyone.');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(trigger).toHaveAttribute('aria-controls', dialog.id);
    expect(trigger).toHaveAttribute('data-open');
  });

  it('starts on Cancel, and Escape returns focus to the trigger', async () => {
    const { user, trigger } = await setup();
    for (const key of ['{Enter}', ' ']) {
      trigger.focus();
      await user.keyboard(key);
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
  });

  it('stays open on a press outside', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await user.click(document.querySelector('[data-slot="alert-dialog-backdrop"]')!);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('reports each answer through beforeOpenChange and returns focus to the trigger', async () => {
    const { user, trigger, change } = await setup();
    for (const [name, value] of [['Cancel', undefined], ['Erase forever', 'confirm']] as const) {
      await user.click(trigger);
      await user.click(screen.getByRole('button', { name }));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(change).toHaveBeenLastCalledWith(false, 'close-press', expect.any(String), value);
      expect(trigger).toHaveFocus();
    }
  });

  it('keeps the dialog open when its action button is pressed', async () => {
    const { user, trigger, learn } = await setup();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Learn more' }));
    expect(learn).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('draws Cancel as an outline button and the action as a default button unless told otherwise', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0AlertDialog>
        <button t0AlertDialogTrigger>Reset</button>
        <div t0AlertDialogContent>
          <h2 t0AlertDialogTitle>Reset settings?</h2>
          <button t0AlertDialogClose>Cancel</button>
          <button t0AlertDialogClose variant="ghost" size="sm" class="px-6">Later</button>
          <button t0AlertDialogAction>Export first</button>
        </div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Reset' });
    expect(trigger).not.toHaveAttribute('data-variant');
    expect(trigger.getAttribute('class')).toBeFalsy();

    await user.click(trigger);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(cancel).toHaveAttribute('data-variant', 'outline');
    expect(cancel).toHaveAttribute('data-size', 'default');
    expect(cancel).toHaveClass('border-border', 'h-8');
    const later = screen.getByRole('button', { name: 'Later' });
    expect(later).toHaveAttribute('data-variant', 'ghost');
    expect(later).toHaveClass('h-7', 'px-6');
    expect(later).not.toHaveClass('px-2.5');
    const action = screen.getByRole('button', { name: 'Export first' });
    expect(action).toHaveAttribute('data-variant', 'default');
    expect(action).toHaveClass('bg-primary', 'h-8');
  });

  it('writes its size on the content, default unless set, and lets a user class win', async () => {
    const { user, trigger } = await setup('size="sm" class="p-6"');
    await user.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAttribute('data-size', 'sm');
    expect(dialog).toHaveClass('p-6', 'motion-presence', 'group/alert-dialog-content');
    expect(dialog).not.toHaveClass('p-4');
  });

  it('shows the backdrop only while open', async () => {
    const { user, trigger } = await setup();
    const backdrop = document.querySelector('[data-slot="alert-dialog-backdrop"]')!;
    expect(backdrop).toHaveAttribute('hidden');
    await user.click(trigger);
    expect(backdrop).not.toHaveAttribute('hidden');
    expect(backdrop).toHaveAttribute('data-open');
  });

  it('binds open two ways', async () => {
    @Component({
      imports: [AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle, AlertDialogTrigger],
      template: `
        <ng-container t0AlertDialog [(open)]="open">
          <button t0AlertDialogTrigger>Sign out</button>
          <div t0AlertDialogContent>
            <h2 t0AlertDialogTitle>Sign out now?</h2>
            <button t0AlertDialogClose>Stay</button>
          </div>
        </ng-container>
        <output>{{ open() ? 'open' : 'closed' }}</output>`,
    })
    class Bound {
      readonly open = signal(false);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Bound);
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(screen.getByText('open', { selector: 'output' })).toBeInTheDocument();
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('lets an agent open it and answer it, and asks a person before the answer that deletes', async () => {
    const { change, learn } = await setup();
    const entries = () =>
      agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries()) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries().map((entry) => [entry.component, entry.label])).toEqual([
      ['alert-dialog', 'Delete project'],
      ['button', 'Learn more'],
    ]);
    const dialog = entries()[0]!.ref;
    const act = (ref: string, action: string, ...args: unknown[]) => agent.act({ steps: [{ ref, action, args }] });

    expect((await act(dialog, 'setOpen', true)).ok).toBe(true);
    expect(screen.getByRole('alertdialog', { name: 'Delete Apollo?' })).toBeInTheDocument();
    expect(change).toHaveBeenLastCalledWith(true, 'imperative', 'agent', undefined);
    // Open, the dialog answers to its title, as the agent-ready guide says.
    expect(entries()[0]!.label).toBe('Delete Apollo?');
    expect(entries()[0]!['buttons']).toEqual(['Cancel', 'Learn more', 'Erase forever']);

    expect((await act('Learn more', 'press')).ok).toBe(true);
    expect(learn).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    expect((await act(dialog, 'press', 'Cancel')).ok).toBe(true);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(change).toHaveBeenLastCalledWith(false, 'close-press', 'agent', undefined);

    // A press by a button's text opens the closed dialog to find the button, and closes it on a no.
    const refused = await act(dialog, 'press', 'Erase forever');
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain('Deletes the project and all its files');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(change).not.toHaveBeenCalledWith(false, 'close-press', 'agent', 'confirm');

    approve = true;
    try {
      expect((await act(dialog, 'press', 'Erase forever')).ok).toBe(true);
    } finally {
      approve = false;
    }
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(change).toHaveBeenLastCalledWith(false, 'close-press', 'agent', 'confirm');
  });
});
