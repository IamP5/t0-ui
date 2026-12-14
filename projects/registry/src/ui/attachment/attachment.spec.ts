import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
  AttachmentTrigger,
} from './attachment';

const imports = [
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
  AttachmentTrigger,
];

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

describe('Attachment', () => {
  it('gives every part its data-slot', async () => {
    await render(
      `<div t0AttachmentGroup data-testid="group">
         <div t0Attachment data-testid="attachment">
           <div t0AttachmentMedia data-testid="media"></div>
           <div t0AttachmentContent data-testid="content">
             <span t0AttachmentTitle>report.pdf</span>
             <span t0AttachmentDescription>PDF · 2 MB</span>
           </div>
           <div t0AttachmentActions data-testid="actions"></div>
         </div>
       </div>`,
      { imports },
    );
    const slots: Record<string, string> = {
      group: 'attachment-group',
      attachment: 'attachment',
      media: 'attachment-media',
      content: 'attachment-content',
      actions: 'attachment-actions',
    };
    for (const [id, slot] of Object.entries(slots)) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-slot', slot);
    }
    expect(screen.getByText('report.pdf')).toHaveAttribute('data-slot', 'attachment-title');
    expect(screen.getByText('PDF · 2 MB')).toHaveAttribute('data-slot', 'attachment-description');
  });

  it('is done, default sized and horizontal unless told otherwise, and writes all three for the parts inside', async () => {
    await render(
      `<div t0Attachment data-testid="plain"></div>
       <div t0Attachment state="error" size="xs" orientation="vertical" data-testid="failed"></div>`,
      { imports },
    );
    const plain = screen.getByTestId('plain');
    expect(plain).toHaveAttribute('data-state', 'done');
    expect(plain).toHaveAttribute('data-size', 'default');
    expect(plain).toHaveAttribute('data-orientation', 'horizontal');
    expect(plain).toHaveClass('rounded-xl', 'gap-2', 'min-w-40', 'items-center');
    expect(plain).not.toHaveClass('flex-col');
    expect(plain).not.toHaveAttribute('role');

    const failed = screen.getByTestId('failed');
    expect(failed).toHaveAttribute('data-state', 'error');
    expect(failed).toHaveAttribute('data-size', 'xs');
    expect(failed).toHaveAttribute('data-orientation', 'vertical');
    expect(failed).toHaveClass('rounded-lg', 'gap-1.5', 'w-24', 'flex-col');
    expect(failed).not.toHaveClass('rounded-xl');
    expect(failed).not.toHaveClass('w-fit');
    expect(failed).not.toHaveClass('min-w-40');
  });

  it('follows a state, a size and an orientation that change after the first render', async () => {
    const view = await render(
      `<div t0Attachment [state]="state" [size]="size" [orientation]="orientation" data-testid="attachment"></div>`,
      {
        imports,
        componentProperties: {
          state: 'uploading' as 'uploading' | 'done',
          size: 'default' as 'default' | 'sm',
          orientation: 'horizontal' as 'horizontal' | 'vertical',
        },
      },
    );
    expect(screen.getByTestId('attachment')).toHaveAttribute('data-state', 'uploading');
    await view.rerender({ componentProperties: { state: 'done', size: 'sm', orientation: 'vertical' } });
    expect(screen.getByTestId('attachment')).toHaveAttribute('data-state', 'done');
    expect(screen.getByTestId('attachment')).toHaveAttribute('data-size', 'sm');
    expect(screen.getByTestId('attachment')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('attachment')).toHaveClass('gap-2.5', 'flex-col');
  });

  it('holds an icon in the media unless told it is an image, which it crops and dims until it is done', async () => {
    await render(
      `<div t0AttachmentMedia data-testid="icon"></div>
       <div t0AttachmentMedia variant="image" data-testid="image"><img src="data:," alt="Desk" /></div>`,
      { imports },
    );
    expect(screen.getByTestId('icon')).toHaveAttribute('data-variant', 'icon');
    expect(screen.getByTestId('icon')).not.toHaveClass('opacity-60');
    expect(screen.getByTestId('image')).toHaveAttribute('data-variant', 'image');
    expect(screen.getByTestId('image')).toHaveClass(
      'opacity-60',
      'group-data-[state=done]/attachment:opacity-100',
      '*:[img]:object-cover',
    );
    expect(screen.getByRole('img', { name: 'Desk' })).toBeInTheDocument();
  });

  it('lets a user class win over the class it replaces', async () => {
    await render(
      `<div t0Attachment class="w-full gap-6" data-testid="attachment">
         <div t0AttachmentMedia class="w-12" data-testid="media"></div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('attachment')).toHaveClass('w-full', 'gap-6', 'min-w-40');
    expect(screen.getByTestId('attachment')).not.toHaveClass('w-fit');
    expect(screen.getByTestId('attachment')).not.toHaveClass('gap-2');
    expect(screen.getByTestId('media')).toHaveClass('w-12');
    expect(screen.getByTestId('media')).not.toHaveClass('w-10');
  });
});

describe('AttachmentAction', () => {
  it('says how far an upload is in text and in the width of its bar, and follows the value', async () => {
    const { rerender, fixture } = await render(
      `<div t0Attachment state="uploading"><div t0AttachmentContent>
         <span t0AttachmentTitle>report.pdf</span>
         <div t0AttachmentProgress aria-label="Upload of report.pdf" [value]="value"></div>
       </div></div>`,
      { imports, componentProperties: { value: 40 as number | null } },
    );
    const bar = screen.getByRole('progressbar', { name: 'Upload of report.pdf' });
    const fill = () => bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!;
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveTextContent('40%');
    expect(fill().style.width).toBe('40%');

    await rerender({ componentProperties: { value: 75 } });
    await fixture.whenStable();
    expect(bar).toHaveAttribute('aria-valuenow', '75');
    expect(bar).toHaveTextContent('75%');
    expect(fill().style.width).toBe('75%');

    await rerender({ componentProperties: { value: null } });
    await fixture.whenStable();
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).toHaveAttribute('data-indeterminate');
  });

  it('is a small ghost icon button that does not submit a form, unless told otherwise', async () => {
    const submitted = vi.fn((event: Event) => event.preventDefault());
    await render(
      `<form (submit)="submitted($event)">
         <button t0AttachmentAction aria-label="Remove report.pdf"></button>
         <button t0AttachmentAction variant="outline" size="icon-sm" aria-label="Download report.pdf"></button>
       </form>`,
      { imports, componentProperties: { submitted } },
    );
    const remove = screen.getByRole('button', { name: 'Remove report.pdf' });
    expect(remove).toHaveAttribute('type', 'button');
    expect(remove).toHaveAttribute('data-variant', 'ghost');
    expect(remove).toHaveAttribute('data-size', 'icon-xs');
    expect(remove).toHaveClass('size-6', 'hover:bg-muted');
    expect(remove).not.toHaveClass('bg-primary');
    await userEvent.click(remove);
    expect(submitted).not.toHaveBeenCalled();

    const download = screen.getByRole('button', { name: 'Download report.pdf' });
    expect(download).toHaveAttribute('data-variant', 'outline');
    expect(download).toHaveAttribute('data-size', 'icon-sm');
    expect(download).toHaveClass('size-7', 'border-border');
    expect(download).not.toHaveClass('size-6');
  });

  it('runs its action on a click, on Enter and on Space, and runs nothing while disabled', async () => {
    const removed = vi.fn();
    const blocked = vi.fn();
    await render(
      `<button t0AttachmentAction aria-label="Remove report.pdf" (action)="removed($event.source)"></button>
       <button t0AttachmentAction disabled aria-label="Share report.pdf" (action)="blocked()"></button>`,
      { imports, componentProperties: { removed, blocked } },
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    // jsdom events are untrusted, so ui-sdk reports their source as "programmatic".
    expect(removed.mock.calls).toEqual([['programmatic'], ['programmatic'], ['programmatic']]);

    const share = screen.getByRole('button', { name: 'Share report.pdf' });
    expect(share).toBeDisabled();
    await user.click(share);
    expect(blocked).not.toHaveBeenCalled();
  });

  it('stays a link on an anchor', async () => {
    await render(`<a t0AttachmentAction href="/files/report.pdf" aria-label="Download report.pdf"></a>`, { imports });
    const link = screen.getByRole('link', { name: 'Download report.pdf' });
    expect(link).toHaveAttribute('href', '/files/report.pdf');
    expect(link).not.toHaveAttribute('type');
    expect(link).toHaveClass('size-6');
  });
});

describe('AttachmentTrigger', () => {
  it('covers the attachment below its actions, and runs its action on a press', async () => {
    const opened = vi.fn();
    await render(
      `<div t0Attachment>
         <div t0AttachmentContent><span t0AttachmentTitle>report.pdf</span></div>
         <div t0AttachmentActions data-testid="actions"></div>
         <button t0AttachmentTrigger aria-label="Open report.pdf" (action)="opened()"></button>
       </div>`,
      { imports, componentProperties: { opened } },
    );
    const trigger = screen.getByRole('button', { name: 'Open report.pdf' });
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).toHaveClass('absolute', 'inset-0', 'z-10', 'outline-none');
    expect(screen.getByTestId('actions')).toHaveClass('relative', 'z-20');
    await userEvent.click(trigger);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('stays a link on an anchor, and leaves the tab order while disabled', async () => {
    await render(
      `<a t0AttachmentTrigger href="/files/report.pdf" aria-label="Open report.pdf"></a>
       <a t0AttachmentTrigger disabled href="/files/archive.zip" aria-label="Open archive.zip"></a>`,
      { imports },
    );
    const link = screen.getByRole('link', { name: 'Open report.pdf' });
    expect(link).toHaveAttribute('href', '/files/report.pdf');
    expect(link).not.toHaveAttribute('aria-disabled');
    const off = screen.getByRole('link', { name: 'Open archive.zip' });
    expect(off).toHaveAttribute('aria-disabled', 'true');
    expect(off).toHaveAttribute('tabindex', '-1');
  });
});

describe('Attachment and an agent', () => {
  it('shows an agent the trigger and each action by name, and asks a person before it removes a file', async () => {
    const opened = vi.fn();
    const downloaded = vi.fn();
    const removed = vi.fn();
    await render(
      `<div t0AttachmentGroup>
         <div t0Attachment>
           <div t0AttachmentMedia></div>
           <div t0AttachmentContent>
             <span t0AttachmentTitle>report.pdf</span>
             <span t0AttachmentDescription>PDF · 2 MB</span>
           </div>
           <div t0AttachmentActions>
             <button t0AttachmentAction aria-label="Download report.pdf" (action)="downloaded($event.source)"></button>
             <button
               t0AttachmentAction
               aria-label="Remove report.pdf"
               data-agent-confirm="Removes report.pdf from the message"
               (action)="removed($event.source)"
             ></button>
           </div>
           <button t0AttachmentTrigger aria-label="Open report.pdf" (action)="opened($event.source)"></button>
         </div>
       </div>`,
      { imports, componentProperties: { opened, downloaded, removed } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.confirm])).toEqual([
      ['button', 'Download report.pdf', undefined],
      ['button', 'Remove report.pdf', 'Removes report.pdf from the message'],
      ['button', 'Open report.pdf', undefined],
    ]);

    const result = await agent.act({
      steps: [
        { ref: 'Open report.pdf', action: 'press' },
        { ref: 'Download report.pdf', action: 'press' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(opened).toHaveBeenCalledExactlyOnceWith('agent');
    expect(downloaded).toHaveBeenCalledExactlyOnceWith('agent');

    const remove = { steps: [{ ref: 'Remove report.pdf', action: 'press' }] };
    approve = false;
    expect((await agent.act(remove)).ok).toBe(false);
    expect(removed).not.toHaveBeenCalled();
    approve = true;
    const allowed = await agent.act(remove);
    expect(allowed.ok, allowed.error?.message).toBe(true);
    expect(removed).toHaveBeenCalledExactlyOnceWith('agent');
  });
});
