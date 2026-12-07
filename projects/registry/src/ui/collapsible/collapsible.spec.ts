import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createCollapsibleController, type CollapsibleOpenChange } from '@ui-sdk/angular/collapsible';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from './collapsible';

const imports = [Collapsible, CollapsiblePanel, CollapsibleTrigger];

const order = (rootAttrs = '', panelAttrs = '') => `
  <div t0Collapsible ${rootAttrs}>
    <button t0CollapsibleTrigger>Order details</button>
    <div t0CollapsiblePanel ${panelAttrs}><a href="#parcel">Track parcel</a></div>
  </div>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const trigger = (name = 'Order details') => screen.getByRole('button', { name });
const panel = () => document.querySelector('[data-slot="collapsible-panel"]') as HTMLElement;

describe('Collapsible', () => {
  it('renders a named trigger that says the panel is closed, with the panel hidden', async () => {
    await render(order(), { imports });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('data-slot', 'collapsible-trigger');
    expect(trigger().closest('[data-slot="collapsible"]')).toHaveAttribute('data-closed');
    expect(panel()).not.toBeVisible();
    expect(screen.queryByRole('link', { name: 'Track parcel' })).toBeNull();
  });

  it('opens and closes with a click, Enter and Space, and keeps focus on the trigger', async () => {
    const user = userEvent.setup();
    await render(order(), { imports });

    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', panel().id);
    expect(screen.getByRole('link', { name: 'Track parcel' })).toBeVisible();

    await user.keyboard('{Enter}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeVisible();

    await user.keyboard(' ');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveFocus();
  });

  it('starts open with defaultOpen, and Tab moves from the trigger into the panel', async () => {
    const user = userEvent.setup();
    await render(order('defaultOpen'), { imports });
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    trigger().focus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Track parcel' })).toHaveFocus();
  });

  it('does not open when disabled, and its trigger stays focusable and says so', async () => {
    const user = userEvent.setup();
    await render(order('disabled'), { imports });
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    await user.click(trigger());
    await user.keyboard('{Enter}');
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('follows a bound signal, and writes the change back to it', async () => {
    const user = userEvent.setup();
    const open = signal(false);
    const { fixture } = await render(order('[(open)]="open"'), { imports, componentProperties: { open } });
    await user.click(trigger());
    expect(open()).toBe(true);
    open.set(false);
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('reports each change with its reason, lets the app cancel it, and reports when it has finished', async () => {
    const user = userEvent.setup();
    const changes: [boolean, string][] = [];
    let refuse = true;
    const before = (change: CollapsibleOpenChange) => {
      changes.push([change.value, change.reason]);
      if (refuse) change.cancel();
    };
    const changed = vi.fn();
    const complete = vi.fn();
    await render(order('(beforeOpenChange)="before($event)" (openChange)="changed($event)" (openChangeComplete)="complete($event)"'), {
      imports,
      componentProperties: { before, changed, complete },
    });

    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(changed).not.toHaveBeenCalled();

    refuse = false;
    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(changes).toEqual([
      [true, 'trigger-press'],
      [true, 'trigger-press'],
    ]);
    expect(changed).toHaveBeenCalledExactlyOnceWith(true);
    await vi.waitFor(() => expect(complete).toHaveBeenCalledExactlyOnceWith(true));
  });

  it('opens and closes from a controller', async () => {
    const controller = createCollapsibleController();
    const { fixture } = await render(order('[controller]="controller"'), { imports, componentProperties: { controller } });
    expect(controller.open()).toBe(true);
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(controller.toggle()).toBe(true);
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps a closed panel findable with hiddenUntilFound, and marks it closed with keepMounted', async () => {
    await render(order('', 'hiddenUntilFound') + order('', 'keepMounted'), { imports });
    const [findable, kept] = document.querySelectorAll('[data-slot="collapsible-panel"]');
    expect(findable).toHaveAttribute('hidden', 'until-found');
    expect(kept).toHaveAttribute('hidden', '');
    expect(kept).toHaveAttribute('data-closed');
  });

  it('draws the trigger as a button only when it names a variant, and lets a user class win', async () => {
    await render(
      `<div t0Collapsible class="flex flex-col">
        <button t0CollapsibleTrigger variant="ghost" size="icon" class="size-8">Toggle details</button>
        <div t0CollapsiblePanel class="grid gap-2">Details</div>
      </div>
      <div t0Collapsible><button t0CollapsibleTrigger>Plain</button><div t0CollapsiblePanel>More</div></div>`,
      { imports },
    );
    const styled = trigger('Toggle details');
    expect(styled).toHaveAttribute('data-variant', 'ghost');
    expect(styled).toHaveAttribute('data-size', 'icon');
    expect(styled).toHaveClass('hover:bg-muted', 'motion-press', 'size-8');
    expect(styled.closest('[data-slot="collapsible"]')).toHaveClass('flex', 'flex-col');
    expect(panel()).toHaveClass('grid', 'gap-2');
    expect(trigger('Plain').className).toBe('');
    expect(trigger('Plain')).not.toHaveAttribute('data-variant');
  });

  it('lets an agent find it by the name of its trigger, and open and close it', async () => {
    const sources: [boolean, string][] = [];
    const before = (change: CollapsibleOpenChange) => sources.push([change.value, change.source]);
    await render(order('(beforeOpenChange)="before($event)"'), { imports, componentProperties: { before } });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.find((entry) => entry.label === 'Order details'), 'Order details is missing from the snapshot').toMatchObject({
      component: 'collapsible',
      open: false,
      actions: ['setOpen', 'press'],
    });

    const opened = await agent.act({ steps: [{ ref: 'Order details', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Track parcel' })).toBeVisible();

    const pressed = await agent.act({ steps: [{ ref: 'Order details', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeVisible();
    expect(sources).toEqual([
      [true, 'agent'],
      [false, 'agent'],
    ]);
  });

  it('refuses an agent that asks a disabled collapsible to open', async () => {
    await render(order('disabled'), { imports });
    const entry = agent.snapshot().find((found) => !found.offPage && found.label === 'Order details');
    expect(entry).toMatchObject({ component: 'collapsible', disabled: true, actions: [] });
    const refused = await agent.act({ steps: [{ ref: 'Order details', action: 'setOpen', args: [true] }] });
    expect(refused.ok).toBe(false);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});
