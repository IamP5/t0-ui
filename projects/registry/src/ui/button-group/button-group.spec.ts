import { Directive, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import { Button } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Separator } from '@/components/ui/separator/separator';
import { ButtonGroup, ButtonGroupIndicator, ButtonGroupSeparator, ButtonGroupText } from './button-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('ButtonGroup', () => {
  it('is a horizontal group by default, with the slot its children are joined by', async () => {
    await render(`<div t0ButtonGroup data-testid="group"><button t0Button>Archive</button></div>`, {
      imports: [Button, ButtonGroup],
    });
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-slot', 'button-group');
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
    expect(group).toHaveClass('flex', 'w-fit', 'items-stretch');
    expect(group).not.toHaveClass('flex-col');
    expect(screen.getByRole('button', { name: 'Archive' }).parentElement).toBe(group);
  });

  it('follows an orientation that changes after the first render', async () => {
    const { rerender } = await render(`<div t0ButtonGroup [orientation]="orientation" data-testid="group"></div>`, {
      imports: [ButtonGroup],
      componentProperties: { orientation: 'horizontal' },
    });
    await rerender({ componentProperties: { orientation: 'vertical' } });
    expect(screen.getByTestId('group')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('group')).toHaveClass('flex-col');
  });

  it('is a group to a screen reader, named by its aria-label, and keeps a role the author writes', async () => {
    await render(
      `<div t0ButtonGroup data-testid="plain"></div>
       <div t0ButtonGroup aria-label="Mail actions"><button t0Button>Archive</button></div>
       <div t0ButtonGroup role="toolbar" aria-label="Formatting"><button t0Button>Bold</button></div>`,
      { imports: [Button, ButtonGroup] },
    );
    expect(screen.getByTestId('plain')).toHaveAttribute('role', 'group');
    expect(screen.getByRole('group', { name: 'Mail actions' })).toHaveAttribute('data-slot', 'button-group');
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toHaveAttribute('data-slot', 'button-group');
  });

  it('nests, and gives each nested group its own slot for the gap between groups', async () => {
    await render(
      `<div t0ButtonGroup data-testid="outer">
         <div t0ButtonGroup data-testid="inner"><button t0Button>Archive</button></div>
       </div>`,
      { imports: [Button, ButtonGroup] },
    );
    expect(screen.getByTestId('outer')).toHaveClass('has-[>[data-slot=button-group]]:gap-2');
    expect(screen.getByTestId('inner')).toHaveAttribute('data-slot', 'button-group');
  });

  it('rounds the outer corners of a menu trigger at the end, before and after its menu has opened', async () => {
    await render(
      `<div t0ButtonGroup data-testid="group">
         <button t0Button variant="outline">Snooze</button>
         <ng-container t0Menu>
           <button t0MenuTrigger variant="outline">More</button>
           <div t0MenuContent data-testid="content"><div t0MenuItem value="archive">Archive</div></div>
         </ng-container>
       </div>`,
      { imports: [Button, ButtonGroup, Menu, MenuContent, MenuItem, MenuTrigger] },
    );
    const group = screen.getByTestId('group');
    const content = screen.getByTestId('content');
    const trigger = screen.getByRole('button', { name: 'More' });
    // The selector a class such as `[&>…]:rounded-r-lg!` compiles to, with the group as `&`.
    const reached = (utility: string) => {
      const name = [...group.classList].filter((token) => token.endsWith(`]:${utility}`)).at(-1)!;
      return [...group.querySelectorAll(name.slice(1, name.lastIndexOf(']:')).replace('&', ':scope'))];
    };

    expect(content.parentElement).toBe(group);
    expect(content).toHaveAttribute('hidden');
    expect(reached('rounded-e-lg!')).toEqual([trigger]);
    expect(reached('rounded-e-none')).not.toContain(content);

    await userEvent.click(trigger);
    expect(content).toHaveAttribute('popover');
    expect(reached('rounded-e-lg!')).toEqual([trigger]);
    expect(reached('border-s-0')).toEqual([trigger]);
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0ButtonGroup class="w-full" data-testid="group">
         <span t0ButtonGroupText class="bg-background">USD</span>
         <div t0ButtonGroupSeparator class="bg-primary"></div>
       </div>`,
      { imports: [ButtonGroup, ButtonGroupSeparator, ButtonGroupText] },
    );
    expect(screen.getByTestId('group')).toHaveClass('w-full');
    expect(screen.getByTestId('group')).not.toHaveClass('w-fit');
    expect(screen.getByText('USD')).toHaveClass('bg-background');
    expect(screen.getByText('USD')).not.toHaveClass('bg-muted');
    expect(screen.getByRole('separator')).toHaveClass('bg-primary');
    expect(screen.getByRole('separator')).not.toHaveClass('bg-input');
  });
});

describe('ButtonGroupText', () => {
  it('goes on any element, such as the label of the input beside it', async () => {
    await render(
      `<div t0ButtonGroup>
         <label t0ButtonGroupText for="amount">Amount</label>
         <input id="amount" />
       </div>`,
      { imports: [ButtonGroup, ButtonGroupText] },
    );
    const text = screen.getByText('Amount');
    expect(text.tagName).toBe('LABEL');
    expect(text).toHaveAttribute('data-slot', 'button-group-text');
    expect(screen.getByLabelText('Amount')).toHaveAttribute('id', 'amount');
  });
});

describe('ButtonGroupSeparator', () => {
  it('is a ui-sdk separator, horizontal unless told otherwise', async () => {
    await render(
      `<div t0ButtonGroupSeparator data-testid="default"></div>
       <div t0ButtonGroupSeparator orientation="vertical" data-testid="vertical"></div>
       <div t0ButtonGroupSeparator decorative data-testid="decorative"></div>`,
      { imports: [ButtonGroupSeparator] },
    );
    expect(screen.getByTestId('default')).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByTestId('vertical')).toHaveAttribute('role', 'separator');
    expect(screen.getByTestId('vertical')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByTestId('vertical')).toHaveAttribute('data-slot', 'separator');
    expect(screen.getByTestId('decorative')).toHaveAttribute('role', 'none');
    expect(screen.getByTestId('decorative')).not.toHaveAttribute('aria-orientation');
  });

  it('draws as t0Separator does, apart from the classes it replaces', async () => {
    await render(
      `<div t0Separator data-testid="plain"></div>
       <div t0ButtonGroupSeparator data-testid="grouped"></div>`,
      { imports: [ButtonGroupSeparator, Separator] },
    );
    const replaced = ['bg-border', 'data-[orientation=horizontal]:w-full'];
    const kept = [...screen.getByTestId('plain').classList].filter((name) => !replaced.includes(name));
    expect(kept.length).toBeGreaterThan(0);
    expect(screen.getByTestId('grouped')).toHaveClass(...kept);
    expect(screen.getByTestId('grouped')).not.toHaveClass(...replaced);
  });

  it("keeps ui-sdk's slot name, which a host that composes the Separator cannot replace", async () => {
    @Directive({ selector: '[fixed]', hostDirectives: [SeparatorPrimitive], host: { 'data-slot': 'button-group-separator' } })
    class Fixed {}
    @Directive({ selector: '[bound]', hostDirectives: [SeparatorPrimitive], host: { '[attr.data-slot]': '"button-group-separator"' } })
    class Bound {}
    await render(`<div fixed data-testid="fixed"></div><div bound data-testid="bound"></div>`, { imports: [Bound, Fixed] });
    expect(screen.getByTestId('fixed')).toHaveAttribute('data-slot', 'separator');
    expect(screen.getByTestId('bound')).toHaveAttribute('data-slot', 'separator');
  });
});

describe('ButtonGroup and an agent', () => {
  it('shows an agent the buttons it groups, and nothing for the group or the separator', async () => {
    const done = signal<string[]>([]);
    const run = (name: string) => done.update((names) => [...names, name]);
    await render(
      `<div t0ButtonGroup>
         <button t0Button variant="outline" (action)="run('archive')">Archive</button>
         <div t0ButtonGroupSeparator orientation="vertical"></div>
         <button t0Button variant="outline" (action)="run('report')">Report</button>
         <span t0ButtonGroupText>3 selected</span>
       </div>
       <output aria-label="Done">{{ done().join(', then ') || 'Nothing yet' }}</output>`,
      { imports: [Button, ButtonGroup, ButtonGroupSeparator, ButtonGroupText], componentProperties: { done, run } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Archive'],
      ['button', 'Report'],
    ]);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    const log = screen.getByRole('status', { name: 'Done' });
    expect(log).toHaveTextContent('Nothing yet');
    const result = await agent.act({
      steps: [
        { ref: 'Archive', action: 'press' },
        { ref: 'Report', action: 'press' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(log).toHaveTextContent('archive, then report'));
  });

  describe('with an indicator', () => {
    const toolbar = `
      <div t0ButtonGroup data-testid="group">
        <span t0ButtonGroupIndicator data-testid="indicator"></span>
        <button t0Button variant="ghost">Reply</button>
        <button t0Button variant="ghost">Archive</button>
        <button t0Button variant="ghost" disabled>Snooze</button>
        <button t0Button variant="outline">Delete</button>
        <ng-container t0Menu>
          <button t0MenuTrigger variant="ghost">More</button>
          <div t0MenuContent><div t0MenuItem value="read">Mark as read</div></div>
        </ng-container>
      </div>`;
    const mount = () =>
      render(toolbar, { imports: [Button, ButtonGroup, ButtonGroupIndicator, Menu, MenuContent, MenuItem, MenuTrigger] });
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((button) => button.textContent!.trim());

    it('goes to the ghost button and the ghost trigger under the mouse, and to no other', async () => {
      const user = userEvent.setup();
      await mount();
      expect(screen.getByTestId('group')).toHaveAttribute('data-highlight');
      expect(targets()).toEqual([]);
      await user.hover(screen.getByRole('button', { name: 'Reply' }));
      expect(targets()).toEqual(['Reply']);
      await user.hover(screen.getByRole('button', { name: 'More' }));
      expect(targets()).toEqual(['More']);
      await user.hover(screen.getByRole('button', { name: 'Archive' }));
      await user.hover(screen.getByRole('button', { name: 'Delete' }));
      expect(targets()).toEqual(['Archive']);
      await user.hover(screen.getByRole('button', { name: 'Snooze' }));
      expect(targets()).toEqual(['Archive']);
    });

    it('follows the focus, and hides when it leaves the group', async () => {
      const user = userEvent.setup();
      await mount();
      await user.tab();
      await user.tab();
      expect(targets()).toEqual(['Archive']);
      await user.tab({ shift: true });
      expect(targets()).toEqual(['Reply']);
      await user.tab({ shift: true });
      expect(targets()).toEqual([]);
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-hidden');
    });

    it('stays on the trigger while its menu is open', async () => {
      const user = userEvent.setup();
      await mount();
      await user.click(screen.getByRole('button', { name: 'More' }));
      await user.hover(screen.getByRole('menuitem', { name: 'Mark as read' }));
      const group = screen.getByTestId('group');
      expect([...group.querySelectorAll(':scope > [data-highlight-target]')]).toEqual([screen.getByRole('button', { name: 'More' })]);
    });
  });
});
