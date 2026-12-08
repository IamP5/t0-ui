import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { createCollapsibleController, type CollapsibleOpenChange } from '@ui-sdk/angular/collapsible';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from './trace';

const imports = [
  ButtonPrimitive,
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
];

const step = (rootAttrs = '', panelAttrs = '', lineAttrs = '') => `
  <div t0Trace>
    <div t0TraceCollapsible ${rootAttrs}>
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine ${lineAttrs}>
          <span t0TraceIcon>*</span>
          <span t0TraceTitle>Ran pnpm --version</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel ${panelAttrs}><a uiButton href="#log">Open the log</a></div>
    </div>
  </div>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const trigger = (name = 'Ran pnpm --version') => screen.getByRole('button', { name });
const panel = () => document.querySelector('[data-slot="collapsible-panel"]') as HTMLElement;
const inner = () => document.querySelector('[data-slot="trace-collapsible-content-inner"]') as HTMLElement;
const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`) as HTMLElement;

describe('Trace', () => {
  it('renders a line with its icon hidden from assistive technology, its title and its description', async () => {
    await render(
      `<div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon>*</span>
          <span t0TraceTitle>Read package.json</span>
          <span t0TraceDescription>1.2s</span>
        </span>
      </div>`,
      { imports },
    );
    expect(slot('trace')).toContainElement(slot('trace-line'));
    expect(slot('trace-line')).not.toHaveAttribute('data-status');
    expect(slot('trace-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(slot('trace-title')).toHaveTextContent('Read package.json');
    expect(slot('trace-description')).toHaveTextContent('1.2s');
  });

  it('says the status of a line in data-status, and follows a bound status', async () => {
    const status = signal<'running' | 'error' | 'pending' | undefined>('running');
    const { fixture } = await render(`<span t0TraceLine [status]="status()"><span t0TraceTitle>pnpm install</span></span>`, {
      imports,
      componentProperties: { status },
    });
    expect(slot('trace-line')).toHaveAttribute('data-status', 'running');
    status.set('error');
    await fixture.whenStable();
    expect(slot('trace-line')).toHaveAttribute('data-status', 'error');
    status.set(undefined);
    await fixture.whenStable();
    expect(slot('trace-line')).not.toHaveAttribute('data-status');
  });

  it('names the trigger by the title of its line, and draws a chevron that is not part of the name', async () => {
    await render(step(), { imports });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('type', 'button');
    const chevron = trigger().querySelector('svg.lucide-chevron-right');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron?.closest('[data-slot="trace-icon"]')).toHaveClass('group-aria-expanded/trace-collapsible-trigger:rotate-90');
    expect(panel()).not.toBeVisible();
    expect(screen.queryByRole('link', { name: 'Open the log' })).toBeNull();
  });

  it('opens and closes with a click, Enter and Space, and keeps focus on the trigger', async () => {
    const user = userEvent.setup();
    await render(step(), { imports });

    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', panel().id);
    expect(screen.getByRole('link', { name: 'Open the log' })).toBeVisible();

    await user.keyboard('{Enter}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeVisible();

    await user.keyboard(' ');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveFocus();
  });

  it('starts open with defaultOpen, and Tab moves from the trigger to the link in the panel', async () => {
    const user = userEvent.setup();
    await render(step('defaultOpen'), { imports });
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    trigger().focus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Open the log' })).toHaveFocus();
  });

  it('does not open when disabled, and its trigger stays focusable and says so', async () => {
    const user = userEvent.setup();
    await render(step('disabled'), { imports });
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    await user.click(trigger());
    await user.keyboard('{Enter}');
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('follows a bound signal, and writes the change back to it', async () => {
    const user = userEvent.setup();
    const open = signal(false);
    const { fixture } = await render(step('[(open)]="open"'), { imports, componentProperties: { open } });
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
    await render(step('(beforeOpenChange)="before($event)" (openChange)="changed($event)" (openChangeComplete)="complete($event)"'), {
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
    const { fixture } = await render(step('[controller]="controller"'), { imports, componentProperties: { controller } });
    expect(controller.open()).toBe(true);
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(controller.toggle()).toBe(true);
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps a closed panel findable with hiddenUntilFound, and marks it closed with keepMounted', async () => {
    await render(step('', 'hiddenUntilFound') + step('', 'keepMounted'), { imports });
    const [findable, kept] = document.querySelectorAll('[data-slot="collapsible-panel"]');
    expect(findable).toHaveAttribute('hidden', 'until-found');
    expect(kept).toHaveAttribute('hidden', '');
    expect(kept).toHaveAttribute('data-closed');
  });

  it('puts the content and a bound user class on the element inside the panel, so the panel can collapse to nothing', async () => {
    await render(step('defaultOpen', '[class]="\'ps-8 whitespace-pre-wrap\'"'), { imports });
    expect(panel()).toContainElement(inner());
    expect(inner()).toContainElement(screen.getByRole('link', { name: 'Open the log' }));
    expect(inner()).toHaveClass('ps-8', 'whitespace-pre-wrap', 'border-s');
    expect(inner()).not.toHaveClass('ps-4');
    expect(panel()).toHaveClass('motion-collapse', 'overflow-hidden');
    expect(panel()).not.toHaveClass('ps-8');
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0Trace class="gap-4">
        <div t0TraceCollapsible class="w-auto">
          <button t0TraceCollapsibleTrigger class="gap-3">
            <span t0TraceLine class="text-base">
              <span t0TraceIcon class="size-5">*</span>
              <span t0TraceTitle class="min-w-8">Ran it</span>
              <span t0TraceDescription class="shrink">2s</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>Output</div>
        </div>
      </div>`,
      { imports },
    );
    const won: [string, string, string][] = [
      ['trace', 'gap-4', 'gap-2'],
      ['collapsible', 'w-auto', 'w-full'],
      ['collapsible-trigger', 'gap-3', 'gap-1'],
      ['trace-line', 'text-base', 'text-sm'],
      ['trace-icon', 'size-5', 'size-4'],
      ['trace-title', 'min-w-8', 'min-w-0'],
      ['trace-description', 'shrink', 'shrink-0'],
    ];
    for (const [name, has, lacks] of won) {
      expect(slot(name), name).toHaveClass(has);
      expect(slot(name), name).not.toHaveClass(lacks);
    }
  });

  it('lets an agent find a step by the title of its line, and open and close it', async () => {
    const sources: [boolean, string][] = [];
    const before = (change: CollapsibleOpenChange) => sources.push([change.value, change.source]);
    await render(step('(beforeOpenChange)="before($event)"'), { imports, componentProperties: { before } });
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.find((entry) => entry.label === 'Ran pnpm --version'), 'Ran pnpm --version is missing from the snapshot').toMatchObject({
      component: 'collapsible',
      open: false,
      actions: ['setOpen', 'press'],
    });

    const opened = await agent.act({ steps: [{ ref: 'Ran pnpm --version', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Open the log' })).toBeVisible();
    expect(agent.snapshot().find((entry) => !entry.offPage && entry.label === 'Open the log')).toMatchObject({ component: 'button' });

    const pressed = await agent.act({ steps: [{ ref: 'Ran pnpm --version', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeVisible();
    expect(sources).toEqual([
      [true, 'agent'],
      [false, 'agent'],
    ]);
  });

  it('refuses an agent that asks a disabled step to open', async () => {
    await render(step('disabled'), { imports });
    const entry = agent.snapshot().find((found) => !found.offPage && found.label === 'Ran pnpm --version');
    expect(entry).toMatchObject({ component: 'collapsible', disabled: true, actions: [] });
    const refused = await agent.act({ steps: [{ ref: 'Ran pnpm --version', action: 'setOpen', args: [true] }] });
    expect(refused.ok).toBe(false);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});
