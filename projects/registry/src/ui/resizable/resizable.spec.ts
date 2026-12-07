import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createResizableController, type ResizableLayoutChange } from '@ui-sdk/angular/resizable';
import { Resizable, ResizableHandle, ResizablePanel } from './resizable';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Resizable, ResizableHandle, ResizablePanel];

const editor = `
  <div t0Resizable [step]="10" (layoutChange)="changed($event)" (beforeLayoutChange)="before($event)" (layoutCommit)="committed($event.value)">
    <div t0ResizablePanel id="files" [defaultSize]="30" [minSize]="20" collapsible>Files</div>
    <div t0ResizableHandle withHandle aria-label="Resize files"></div>
    <div t0ResizablePanel id="code" [minSize]="40">Code</div>
  </div>`;

const sizeOf = (id: string) => document.getElementById(id)!.style.getPropertyValue('--resizable-panel-size');

describe('Resizable', () => {
  it('lays out a group, its panels and a named handle that reports the size of the panel before it', async () => {
    await render(editor, { imports });
    const handle = screen.getByRole('separator', { name: 'Resize files' });
    expect(handle).toHaveAttribute('data-slot', 'resizable-handle');
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    expect(handle).toHaveAttribute('aria-controls', 'files');
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle.parentElement).toHaveAttribute('data-slot', 'resizable');
    expect(handle.parentElement).toHaveAttribute('data-orientation', 'horizontal');
    expect(sizeOf('files')).toBe('30%');
    expect(sizeOf('code')).toBe('70%');
  });

  // shadcn's panel is react-resizable-panels' `Panel`, which clips with an inline `overflow: hidden`.
  it('clips each panel, so a panel at size 0 paints nothing over its neighbour', async () => {
    await render(editor, { imports });
    for (const id of ['files', 'code']) expect(getComputedStyle(document.getElementById(id)!).overflow).toBe('hidden');
  });

  it('draws the grip only with withHandle, and keeps content written inside the handle', async () => {
    await render(
      `<div t0Resizable>
         <div t0ResizablePanel>A</div>
         <div t0ResizableHandle withHandle aria-label="With grip"></div>
         <div t0ResizablePanel>B</div>
         <div t0ResizableHandle aria-label="Plain"><span data-testid="own">::</span></div>
         <div t0ResizablePanel>C</div>
       </div>`,
      { imports },
    );
    const grip = screen.getByRole('separator', { name: 'With grip' }).querySelector('[data-slot="resizable-handle-icon"]');
    expect(grip).toHaveClass('h-6', 'w-1', 'bg-border');
    const plain = screen.getByRole('separator', { name: 'Plain' });
    expect(plain.querySelector('[data-slot="resizable-handle-icon"]')).toBeNull();
    expect(plain).toContainElement(screen.getByTestId('own'));
  });

  it('moves the handle with the arrow keys, and reports each change and its end', async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    const committed = vi.fn();
    await render(editor, { imports, componentProperties: { changed, committed, before: vi.fn() } });
    const handle = screen.getByRole('separator', { name: 'Resize files' });
    await user.tab();
    expect(handle).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(handle).toHaveAttribute('aria-valuenow', '40');
    expect(sizeOf('code')).toBe('60%');
    await user.keyboard('{End}');
    expect(handle).toHaveAttribute('aria-valuenow', '60');
    await user.keyboard('{ArrowDown}');
    expect(handle).toHaveAttribute('aria-valuenow', '60');
    expect(changed.mock.calls).toEqual([[[40, 60]], [[60, 40]]]);
    expect(committed.mock.calls).toEqual([[[40, 60]], [[60, 40]]]);
  });

  it('collapses a collapsible panel with Enter and restores it, and takes its content out of reach', async () => {
    const user = userEvent.setup();
    await render(editor, { imports, componentProperties: { changed: vi.fn(), committed: vi.fn(), before: vi.fn() } });
    const handle = screen.getByRole('separator', { name: 'Resize files' });
    const files = document.getElementById('files')!;
    await user.tab();
    await user.keyboard('{Enter}');
    expect(handle).toHaveAttribute('aria-valuenow', '0');
    expect(files).toHaveAttribute('data-collapsed');
    expect(files).toHaveAttribute('inert');
    await user.keyboard('{Enter}');
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    expect(files).not.toHaveAttribute('data-collapsed');
    expect(files).not.toHaveAttribute('inert');
  });

  it('keeps the layout when beforeLayoutChange cancels', async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    const before = (change: ResizableLayoutChange) => change.cancel();
    await render(editor, { imports, componentProperties: { changed, committed: vi.fn(), before } });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('separator', { name: 'Resize files' })).toHaveAttribute('aria-valuenow', '30');
    expect(changed).not.toHaveBeenCalled();
  });

  it('follows a bound layout, and writes a key press back to it', async () => {
    const user = userEvent.setup();
    const layout = signal([30, 70]);
    await render(
      `<div t0Resizable [(layout)]="layout" [step]="10">
         <div t0ResizablePanel>A</div>
         <div t0ResizableHandle aria-label="Resize A"></div>
         <div t0ResizablePanel>B</div>
       </div>`,
      { imports, componentProperties: { layout } },
    );
    const handle = screen.getByRole('separator', { name: 'Resize A' });
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    layout.set([50, 50]);
    await vi.waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '50'));
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(layout()).toEqual([40, 60]);
  });

  it('stacks vertically, where the handle runs across and moves with ArrowDown', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Resizable orientation="vertical" [step]="10">
         <div t0ResizablePanel>A</div>
         <div t0ResizableHandle aria-label="Resize A"></div>
         <div t0ResizablePanel>B</div>
       </div>`,
      { imports },
    );
    const handle = screen.getByRole('separator', { name: 'Resize A' });
    expect(handle.parentElement).toHaveAttribute('data-orientation', 'vertical');
    expect(handle.parentElement).toHaveClass('data-[orientation=vertical]:flex-col');
    expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(handle).toHaveAttribute('aria-valuenow', '60');
    await user.keyboard('{ArrowRight}');
    expect(handle).toHaveAttribute('aria-valuenow', '60');
  });

  it('takes a disabled handle, and every handle of a disabled group, out of the tab order', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Resizable>
         <div t0ResizablePanel>A</div>
         <div t0ResizableHandle disabled aria-label="Fixed"></div>
         <div t0ResizablePanel>B</div>
         <div t0ResizableHandle aria-label="Free"></div>
         <div t0ResizablePanel>C</div>
       </div>
       <div t0Resizable disabled>
         <div t0ResizablePanel>D</div>
         <div t0ResizableHandle aria-label="Locked"></div>
         <div t0ResizablePanel>E</div>
       </div>`,
      { imports },
    );
    for (const name of ['Fixed', 'Locked']) {
      const handle = screen.getByRole('separator', { name });
      expect(handle).toHaveAttribute('aria-disabled', 'true');
      expect(handle).toHaveAttribute('data-disabled');
      expect(handle).not.toHaveAttribute('tabindex');
    }
    await user.tab();
    expect(screen.getByRole('separator', { name: 'Free' })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('resizes from outside through a controller', async () => {
    const controller = createResizableController();
    await render(
      `<div t0Resizable [controller]="controller">
         <div t0ResizablePanel id="nav" [defaultSize]="30" [minSize]="20" collapsible>Nav</div>
         <div t0ResizableHandle aria-label="Resize nav"></div>
         <div t0ResizablePanel>Main</div>
       </div>`,
      { imports, componentProperties: { controller } },
    );
    const handle = screen.getByRole('separator', { name: 'Resize nav' });
    expect(controller.collapse('nav')).toBe(true);
    await vi.waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '0'));
    expect(controller.isCollapsed('nav')).toBe(true);
    expect(controller.setLayout([40, 60])).toBe(true);
    await vi.waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '40'));
  });

  it('lets a user class win on the group and the handle', async () => {
    await render(
      `<div t0Resizable class="h-40 w-64">
         <div t0ResizablePanel class="p-2">A</div>
         <div t0ResizableHandle aria-label="Resize A" class="bg-primary"></div>
         <div t0ResizablePanel>B</div>
       </div>`,
      { imports },
    );
    const handle = screen.getByRole('separator', { name: 'Resize A' });
    expect(handle).toHaveClass('bg-primary', 'w-px');
    expect(handle).not.toHaveClass('bg-border');
    expect(handle.parentElement).toHaveClass('flex', 'h-40', 'w-64');
    expect(handle.parentElement).not.toHaveClass('h-full', 'w-full');
    expect(handle.previousElementSibling).toHaveClass('p-2');
  });

  it('lets an agent find the group by its handle name, set the layout, and collapse and expand a panel', async () => {
    const seen: Pick<ResizableLayoutChange, 'value' | 'reason' | 'source'>[] = [];
    let refuse = false;
    const before = (change: ResizableLayoutChange) => {
      seen.push({ value: change.value, reason: change.reason, source: change.source });
      if (refuse) change.cancel();
    };
    await render(editor, { imports, componentProperties: { changed: vi.fn(), committed: vi.fn(), before } });
    const handle = screen.getByRole('separator', { name: 'Resize files' });

    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['resizable', 'Resize files', ['setLayout', 'collapse', 'expand']],
    ]);

    const result = await agent.act({
      steps: [{ ref: 'Resize files', action: 'setLayout', args: [[45, 55]] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(handle).toHaveAttribute('aria-valuenow', '45');
    expect(sizeOf('code')).toBe('55%');
    expect(seen.at(-1)).toEqual({ value: [45, 55], reason: 'imperative', source: 'agent' });

    const collapsed = await agent.act({ steps: [{ ref: 'Resize files', action: 'collapse', args: ['files'] }] });
    expect(collapsed.ok, collapsed.error?.message).toBe(true);
    expect(handle).toHaveAttribute('aria-valuenow', '0');
    expect(document.getElementById('files')).toHaveAttribute('data-collapsed');

    const expanded = await agent.act({ steps: [{ ref: 'Resize files', action: 'expand', args: ['files'] }] });
    expect(expanded.ok, expanded.error?.message).toBe(true);
    expect(handle).toHaveAttribute('aria-valuenow', '45');
    expect(document.getElementById('files')).not.toHaveAttribute('data-collapsed');

    refuse = true;
    await agent.act({ steps: [{ ref: 'Resize files', action: 'setLayout', args: [[20, 80]] }] });
    expect(handle).toHaveAttribute('aria-valuenow', '45');
  });

  it.for([
    ['its one handle', '', ['Resize a'], 'Resize a'],
    ['nothing when it has two handles', '', ['Resize a', 'Resize b'], undefined],
    ['its own aria-label when it has two handles', 'aria-label="Notes"', ['Resize a', 'Resize b'], 'Notes'],
    ['its own aria-label before its one handle', 'aria-label="Notes"', ['Resize a'], 'Notes'],
  ] as const)('names the group for an agent by %s', async ([, group, handles, label]) => {
    const rest = handles.map((name) => `<div t0ResizableHandle aria-label="${name}"></div><div t0ResizablePanel>Next</div>`);
    await render(`<div t0Resizable ${group}><div t0ResizablePanel>First</div>${rest.join('')}</div>`, { imports });
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([['resizable', label]]);
  });
});
