import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToolbarController } from '@ui-sdk/angular/toolbar';
import { Toggle } from '@/components/ui/toggle/toggle';
import { ToolbarInput } from '@/components/ui/toolbar/toolbar';
import { FloatingButtonGroup, FloatingButtonGroupItem, FloatingButtonGroupSeparator } from './floating-button-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [FloatingButtonGroup, FloatingButtonGroupItem, FloatingButtonGroupSeparator];
const button = (name: string) => screen.getByRole('button', { name });
const bar = () => screen.getByRole('toolbar', { hidden: true });

@Component({
  imports: [FloatingButtonGroup, FloatingButtonGroupItem],
  template: `
    <section aria-label="Files">
      @if (file()) {
        <button (click)="open.set(true)">Select</button>
      }
      <div t0FloatingButtonGroup [open]="open()" (exited)="exits = exits + 1" aria-label="Selection">
        <button t0FloatingButtonGroupItem (click)="open.set(false)">Clear</button>
        <button t0FloatingButtonGroupItem (click)="file.set(false); open.set(false)">Delete</button>
        <button t0FloatingButtonGroupItem (click)="next.focus(); open.set(false)">Move</button>
      </div>
      <button #next>Next</button>
    </section>
  `,
})
class Host {
  readonly open = signal(false);
  readonly file = signal(true);
  exits = 0;
}

describe('FloatingButtonGroup', () => {
  it('is hidden until it opens, and again once its exit is over', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    expect(bar().hidden).toBe(true);
    expect(host.exits).toBe(0);
    expect(screen.queryByRole('toolbar')).toBeNull();
    host.open.set(true);
    await fixture.whenStable();
    expect(screen.getByRole('toolbar', { name: 'Selection' }).hidden).toBe(false);
    host.open.set(false);
    await vi.waitFor(() => expect(bar().hidden).toBe(true));
    expect(host.exits).toBe(1);
    expect(bar()).not.toHaveAttribute('inert');
  });

  it('is there from the start without `open`', async () => {
    await render(`<div t0FloatingButtonGroup aria-label="Map"><button t0FloatingButtonGroupItem>Fit</button></div>`, { imports });
    expect(screen.getByRole('toolbar', { name: 'Map' }).hidden).toBe(false);
  });

  it('is in the page of the server in its final state', async () => {
    const providers = [{ provide: PLATFORM_ID, useValue: 'server' }];
    await render(
      `<div t0FloatingButtonGroup aria-label="Shown"><button t0FloatingButtonGroupItem>A</button></div>
       <div t0FloatingButtonGroup [open]="false" aria-label="Hidden"><button t0FloatingButtonGroupItem>B</button></div>`,
      { imports, providers },
    );
    const [shown, hidden] = screen.getAllByRole('toolbar', { hidden: true });
    expect([shown!.hidden, hidden!.hidden]).toEqual([false, true]);
    expect(shown).not.toHaveAttribute('data-starting-style');
  });

  it('gives focus back to where it came from when it closes', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.click(button('Select'));
    await user.tab();
    expect(button('Clear')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowLeft}{Enter}');
    await fixture.whenStable();
    expect(button('Select')).toHaveFocus();
  });

  it('gives focus to the element around it when the one it came from is gone', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.click(button('Select'));
    await user.click(button('Delete'));
    await fixture.whenStable();
    expect(screen.getByRole('region', { name: 'Files' })).toHaveFocus();
  });

  it('leaves focus where a handler put it', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.click(button('Select'));
    await user.click(button('Move'));
    await fixture.whenStable();
    expect(button('Next')).toHaveFocus();
  });

  it('takes a toggle and a field of the toolbar into its arrow keys', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0FloatingButtonGroup aria-label="Edit">
        <button t0Toggle>Pin</button><div t0FloatingButtonGroupSeparator></div><input t0ToolbarInput aria-label="Find" />
      </div>`,
      { imports: [...imports, Toggle, ToolbarInput] },
    );
    await user.tab();
    expect(button('Pin')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('textbox', { name: 'Find' })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('takes focus through a controller, as a shortcut would give it', async () => {
    const controller = createToolbarController();
    await render(`<div t0FloatingButtonGroup [controller]="controller" aria-label="Edit"><button t0FloatingButtonGroupItem>Cut</button></div>`, {
      imports,
      componentProperties: { controller },
    });
    controller.focus();
    expect(button('Cut')).toHaveFocus();
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0FloatingButtonGroup class="fixed gap-3 rounded-none" aria-label="Edit">
        <button t0FloatingButtonGroupItem class="h-10">Cut</button><div t0FloatingButtonGroupSeparator class="bg-primary"></div>
      </div>`,
      { imports },
    );
    expect(bar()).toHaveClass('fixed', 'gap-3', 'rounded-none');
    expect(bar()).not.toHaveClass('gap-1');
    expect(bar()).not.toHaveClass('rounded-xl');
    expect(button('Cut')).toHaveClass('h-10');
    expect(button('Cut')).not.toHaveClass('h-7');
    expect(screen.getByRole('separator')).not.toHaveClass('bg-border');
  });

  it('lets an agent press an item by its name, and shows it nothing of a closed bar', async () => {
    const { fixture } = await render(Host);
    expect(entries().some((entry) => entry.label === 'Clear')).toBe(false);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const result = await agent.act({ steps: [{ ref: 'Clear', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(fixture.componentInstance.open()).toBe(false);
  });
});
