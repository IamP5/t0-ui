import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToolbarController } from '@ui-sdk/angular/toolbar';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { InputGroup, InputGroupInput } from '@/components/ui/input-group/input-group';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import {
  Toolbar,
  ToolbarButton,
  ToolbarField,
  ToolbarGroup,
  ToolbarInput,
  ToolbarItem,
  ToolbarLink,
  ToolbarSeparator,
} from './toolbar';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const parts = [Toolbar, ToolbarButton, ToolbarField, ToolbarGroup, ToolbarInput, ToolbarItem, ToolbarLink, ToolbarSeparator];
const button = (name: string) => screen.getByRole('button', { name });

@Component({
  imports: [...parts, FormField],
  template: `<button>Before</button><div t0Toolbar aria-label="Find"><input t0ToolbarInput aria-label="Text" [formField]="search.text" /><button t0ToolbarButton>Go</button></div>`,
})
class SignalFormHost {
  readonly model = signal({ text: 'start', locked: false });
  readonly search = form(this.model, (path) => disabled(path.text, ({ valueOf }) => valueOf(path.locked)));
}

describe('Toolbar', () => {
  it('is one tab stop whose arrow keys pass buttons, links, toggles and fields', async () => {
    const user = userEvent.setup();
    await render(
      `<button>Before</button>
       <div t0Toolbar aria-label="Editor">
         <button t0ToolbarButton>Save</button>
         <div t0ToggleGroup aria-label="Style"><button t0ToggleGroupItem value="bold">Bold</button></div>
         <div t0SegmentedControl aria-label="View"><button t0SegmentedControlItem value="code">Code</button></div>
         <a t0ToolbarLink href="#help">Help</a>
         <input t0ToolbarInput aria-label="Find" />
       </div>
       <button>After</button>`,
      { imports: [...parts, SegmentedControl, SegmentedControlItem, ToggleGroup, ToggleGroupItem] },
    );
    await user.tab();
    const seen: string[] = [];
    const focused = () => document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent!.trim();
    await user.tab();
    for (let step = 0; step < 6; step++) {
      seen.push(focused());
      await user.keyboard('{ArrowRight}');
    }
    expect(seen).toEqual(['Save', 'Bold', 'Code', 'Help', 'Find', 'Save']);
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'false');
    await user.tab();
    expect(button('After')).toHaveFocus();
    await user.tab({ shift: true });
    expect(button('Bold')).toHaveFocus();
  });

  it('leaves a field only from the end the arrow points at', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Toolbar aria-label="Search"><input t0ToolbarInput aria-label="Find" /><button t0ToolbarButton>Next</button></div>`,
      { imports: parts },
    );
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Find' });
    await user.type(field, 'ab');
    field.setSelectionRange(1, 1);
    await user.keyboard('{ArrowRight}');
    expect(field).toHaveFocus();
    field.setSelectionRange(2, 2);
    await user.keyboard('{ArrowRight}');
    expect(button('Next')).toHaveFocus();
  });

  it('opens a menu with ArrowDown, and the trigger keeps its own look and slot', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Toolbar aria-label="Document">
         <ng-container t0Menu>
           <button t0MenuTrigger t0ToolbarItem variant="outline" size="sm">Share</button>
           <div t0MenuContent><div t0MenuItem value="email">Email</div></div>
         </ng-container>
         <button t0ToolbarButton>Print</button>
       </div>`,
      { imports: [...parts, Menu, MenuContent, MenuItem, MenuTrigger] },
    );
    const trigger = button('Share');
    expect(trigger).toHaveAttribute('data-slot', 'menu-trigger');
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).toHaveClass('h-7', 'border-border');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(button('Print')).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowDown}');
    expect(await screen.findByRole('menuitem', { name: 'Email' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('shares a toolbar button with a tooltip trigger', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Toolbar aria-label="Edit"><ng-container t0Tooltip><button t0ToolbarButton t0TooltipTrigger>Undo</button><div t0TooltipContent>Takes back a step</div></ng-container></div>`,
      { imports: [...parts, Tooltip, TooltipContent, TooltipTrigger] },
    );
    expect(button('Undo')).toHaveClass('h-7', 'hover:bg-muted');
    await user.tab();
    expect(button('Undo')).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Takes back a step');
  });

  it('adds the input of another part to the arrow keys and keeps its look', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Toolbar aria-label="Table">
         <button t0ToolbarButton>Sort</button>
         <div t0InputGroup><input t0InputGroupInput t0ToolbarField aria-label="Filter" /></div>
       </div>`,
      { imports: [...parts, InputGroup, InputGroupInput] },
    );
    const field = screen.getByRole('textbox', { name: 'Filter' });
    expect(field).toHaveAttribute('data-slot', 'input');
    expect(field).toHaveClass('border-0');
    expect(field).not.toHaveClass('w-40');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(field).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('presses no disabled item, and skips one that is not focusable', async () => {
    const user = userEvent.setup();
    const pressed: string[] = [];
    await render(
      `<div t0Toolbar aria-label="Message">
         <button t0ToolbarButton (click)="pressed.push('reply')">Reply</button>
         <button t0ToolbarButton disabled (click)="pressed.push('archive')">Archive</button>
         <button t0ToolbarButton disabled [focusableWhenDisabled]="false">Delete</button>
         <div t0ToolbarGroup disabled aria-label="History"><button t0ToolbarButton (click)="pressed.push('undo')">Undo</button></div>
       </div>`,
      { imports: parts, componentProperties: { pressed } },
    );
    await user.tab();
    await user.keyboard('{Enter}{ArrowRight}{Enter}');
    expect(button('Archive')).toHaveFocus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(button('Undo')).toHaveFocus();
    expect(pressed).toEqual(['reply']);
  });

  it('stops at the ends with loop off, and moves with the other axis in a column', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Toolbar orientation="vertical" [loop]="false" aria-label="Canvas"><button t0ToolbarButton>Draw</button><button t0ToolbarButton>Erase</button></div>`,
      { imports: parts },
    );
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(button('Draw')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(button('Erase')).toHaveFocus();
  });

  it('takes focus from a controller, on the item that had it last', async () => {
    const user = userEvent.setup();
    const controller = createToolbarController();
    await render(
      `<div t0Toolbar [controller]="controller" aria-label="Notes"><button t0ToolbarButton>Bold</button><button t0ToolbarButton>Link</button></div><button>Out</button>`,
      { imports: parts, componentProperties: { controller } },
    );
    await user.tab();
    await user.keyboard('{ArrowRight}');
    await user.tab();
    controller.focus();
    expect(button('Link')).toHaveFocus();
  });

  it('binds a field of Signal Forms to the input', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    const field = screen.getByRole('textbox', { name: 'Text' });
    expect(field).toHaveValue('start');
    await user.clear(field);
    await user.type(field, 'end');
    expect(fixture.componentInstance.model().text).toBe('end');
  });

  it('stays in the tab order when a form disables its first item', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    await user.click(button('Before'));
    await user.tab();
    expect(screen.getByRole('toolbar')).toContainElement(document.activeElement as HTMLElement);
  });

  it.each(['t0ToolbarInput', 't0ToolbarField'])('stays in the tab order when a model with `disabled` is its first item, on %s', async (part) => {
    const user = userEvent.setup();
    await render(
      `<button>Before</button>
       <div t0Toolbar aria-label="Find"><input ${part} aria-label="Model" [(ngModel)]="model" [disabled]="true" /><button t0ToolbarButton>Go</button></div>`,
      { imports: [...parts, FormsModule], componentProperties: { model: 'two' } },
    );
    await user.click(button('Before'));
    await user.tab();
    expect(screen.getByRole('toolbar')).toContainElement(document.activeElement as HTMLElement);
  });

  it('binds a form control and a model to the input', async () => {
    const user = userEvent.setup();
    const control = new FormControl('one');
    const { fixture, getAllByRole } = await render(
      `<div t0Toolbar aria-label="Find">
         <input t0ToolbarInput aria-label="Control" [formControl]="control" />
         <input t0ToolbarInput aria-label="Model" [(ngModel)]="model" />
       </div>`,
      { imports: [...parts, FormsModule, ReactiveFormsModule], componentProperties: { control, model: 'two' } },
    );
    await fixture.whenStable();
    expect(getAllByRole<HTMLInputElement>('textbox').map((field) => field.value)).toEqual(['one', 'two']);
    await user.type(screen.getByRole('textbox', { name: 'Control' }), '!');
    await user.type(screen.getByRole('textbox', { name: 'Model' }), '!');
    expect([control.value, (fixture.componentInstance as unknown as { model: string }).model]).toEqual(['one!', 'two!']);
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0Toolbar aria-label="Plain" class="rounded-none border-0 p-0">
         <div t0ToolbarGroup aria-label="Pair" class="gap-0"><button t0ToolbarButton class="h-10">One</button></div>
         <div t0ToolbarSeparator class="bg-primary"></div>
         <a t0ToolbarLink href="#" class="px-9">Two</a>
         <input t0ToolbarInput aria-label="Three" class="w-64" />
       </div>`,
      { imports: parts },
    );
    const bar = screen.getByRole('toolbar');
    expect([bar.classList.contains('border-0'), bar.classList.contains('border'), bar.classList.contains('p-[3px]')]).toEqual([true, false, false]);
    expect(screen.getByRole('group')).not.toHaveClass('gap-[inherit]');
    expect(button('One')).not.toHaveClass('h-7');
    expect(screen.getByRole('separator')).not.toHaveClass('bg-border');
    expect(screen.getByRole('link')).not.toHaveClass('px-2.5');
    expect(screen.getByRole('textbox')).not.toHaveClass('w-40');
  });

  it('lets an agent find a button by name and press it, and refuses a disabled one', async () => {
    const pressed: string[] = [];
    await render(
      `<div t0Toolbar aria-label="Message">
         <button t0ToolbarButton (click)="pressed.push('reply')">Reply</button>
         <button t0ToolbarButton disabled (click)="pressed.push('archive')">Archive</button>
       </div>`,
      { imports: parts, componentProperties: { pressed } },
    );
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const result = await agent.act({ steps: [{ ref: 'Reply', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect((await agent.act({ steps: [{ ref: 'Archive', action: 'press' }] })).ok).toBe(false);
    expect(pressed).toEqual(['reply']);
  });
});
