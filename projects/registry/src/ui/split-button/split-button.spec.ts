import { Component, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { buttonVariants } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { Menu, MenuContent, MenuHighlight, MenuItem, MenuRadioGroup, MenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from './split-button';

@Component({
  imports: [Menu, MenuContent, MenuHighlight, MenuItem, MenuRadioGroup, MenuRadioItem, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div t0SplitButton aria-label="Merge" [variant]="variant()" [size]="size()">
      <button t0SplitButtonAction [label]="method()" [disabled]="disabled()" (action)="log.push('run ' + method())"></button>
      <ng-container t0Menu [presentation]="presentation()" (action)="log.push('menu ' + $event.value)">
        <button t0SplitButtonTrigger [aria-label]="name()"></button>
        <div t0MenuContent align="end">
          <span t0MenuHighlight></span>
          <div t0MenuRadioGroup [(value)]="method">
            <div t0MenuRadioItem value="Squash and merge" closeOnSelect>Squash and merge</div>
            <div t0MenuRadioItem value="Rebase and merge" closeOnSelect>Rebase and merge</div>
          </div>
          <div t0MenuItem value="draft">Mark as draft</div>
        </div>
      </ng-container>
    </div>
  `,
})
class Page {
  readonly variant = signal<'default' | 'outline'>('default');
  readonly size = signal<'default' | 'sm' | 'icon-lg'>('default');
  readonly presentation = signal<'popover' | 'sheet'>('popover');
  readonly name = signal('Merge options');
  readonly disabled = signal(false);
  readonly method = signal('Squash and merge');
  readonly log: string[] = [];
}

async function open() {
  const user = userEvent.setup();
  const { fixture } = await render(Page);
  const action = () => screen.getByRole('button', { name: fixture.componentInstance.method() });
  const trigger = () => screen.getByRole('button', { name: fixture.componentInstance.name() });
  return { user, fixture, page: fixture.componentInstance, action, trigger };
}
/** The new label shows on the frame after it is drawn hidden. */
const frame = () => new Promise((drawn) => requestAnimationFrame(drawn));
const shownLabel = (button: HTMLElement) => button.querySelector('[t0ActionSwapItem]:not([inert])')?.textContent?.trim();

describe('SplitButton', () => {
  it('is a group of the action, a line and the chevron, which opens a menu', async () => {
    const { action, trigger } = await open();
    const group = screen.getByRole('group', { name: 'Merge' });
    expect(group).toHaveAttribute('data-slot', 'split-button');
    expect([...group.children].map((child) => child.getAttribute('data-slot'))).toEqual(['button', 'separator', 'menu-trigger', 'menu-content']);
    expect(within(group).getByRole('separator', { hidden: true })).toHaveAttribute('aria-orientation', 'vertical');
    expect(action()).toHaveAttribute('data-variant', 'default');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger().querySelector('svg.lucide-chevron-down')).toHaveAttribute('aria-hidden', 'true');
  });

  it('runs the action on a press of its half, and opens nothing', async () => {
    const { user, page, action } = await open();
    await user.click(action());
    expect(page.log).toEqual(['run Squash and merge']);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens the menu from the chevron, turns it, and Escape gives focus back to it', async () => {
    const { user, trigger } = await open();
    trigger().focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger().querySelector('svg')).toHaveClass('group-aria-expanded/button:rotate-180');
    expect(screen.getByRole('menuitemradio', { name: 'Squash and merge' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'Rebase and merge' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('swaps the label to the alternative chosen, and the action runs it', async () => {
    const { user, fixture, page, trigger } = await open();
    const button = screen.getByRole('button', { name: 'Squash and merge' });
    expect(shownLabel(button)).toBe('Squash and merge');
    await user.click(trigger());
    await user.click(screen.getByRole('menuitemradio', { name: 'Rebase and merge' }));
    await frame();
    await fixture.whenStable();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(shownLabel(button)).toBe('Rebase and merge');
    expect(button).toHaveAccessibleName('Rebase and merge');
    // The label that went out stays, hidden, so that it can fade.
    expect(button.querySelector('[t0ActionSwapItem][inert]')).toHaveTextContent('Squash and merge');
    await user.click(button);
    expect(page.log).toEqual(['run Rebase and merge']);
  });

  it('draws the new label hidden first, so that it fades in', async () => {
    const { fixture, page } = await open();
    const button = screen.getByRole('button', { name: 'Squash and merge' });
    page.method.set('Rebase and merge');
    fixture.detectChanges();
    const added = [...button.querySelectorAll('[t0ActionSwapItem]')].find((item) => item.textContent!.includes('Rebase'));
    expect(added).toHaveAttribute('inert');
    await frame();
    await fixture.whenStable();
    expect(added).not.toHaveAttribute('inert');
  });

  it('keeps no more than the label before and the one on show', async () => {
    const { fixture, page } = await open();
    for (const label of ['One', 'Two', 'Three', 'Four']) {
      page.method.set(label);
      await fixture.whenStable();
      await frame();
      await fixture.whenStable();
    }
    expect([...screen.getByRole('button', { name: 'Four' }).querySelectorAll('[t0ActionSwapItem]')].map((item) => item.textContent!.trim())).toEqual([
      'Three',
      'Four',
    ]);
  });

  it('gives both halves the variant and the size, and the chevron the square of that size', async () => {
    const { fixture, page, action, trigger } = await open();
    page.variant.set('outline');
    page.size.set('sm');
    await fixture.whenStable();
    expect(action()).toHaveAttribute('data-variant', 'outline');
    expect(action()).toHaveAttribute('data-size', 'sm');
    expect(trigger()).toHaveAttribute('data-variant', 'outline');
    expect(trigger()).toHaveAttribute('data-size', 'icon-sm');
    expect(trigger()).toHaveClass(...override(buttonVariants({ variant: 'outline', size: 'icon-sm' }), '').split(' '));
    page.size.set('icon-lg');
    await fixture.whenStable();
    expect(trigger()).toHaveAttribute('data-size', 'icon-lg');
  });

  it('presents its menu as a sheet when the menu asks for one', async () => {
    // The sheet dims the page with `Element.animate`, which jsdom does not have.
    const animate = vi.fn(() => ({ finished: Promise.resolve(), cancel() {}, finish() {}, pause() {}, play() {}, reverse() {}, addEventListener() {}, currentTime: 0 }));
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, 'animate'));
    const { user, fixture, page, trigger } = await open();
    page.presentation.set('sheet');
    await fixture.whenStable();
    await user.click(trigger());
    await settle();
    expect(screen.getByRole('menu')).toHaveAttribute('data-presentation', 'sheet');
  });

  it('puts the highlight of the menu behind the row with the focus', async () => {
    const { user, trigger } = await open();
    trigger().focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.getByRole('menuitemradio', { name: 'Squash and merge' })).toHaveAttribute('data-highlight-target');
  });

  it('names the chevron More actions unless it has a name of its own', async () => {
    await render(
      `<div t0SplitButton><button t0SplitButtonAction>Send</button>
        <ng-container t0Menu><button t0SplitButtonTrigger></button><div t0MenuContent><div t0MenuItem value="later">Later</div></div></ng-container></div>`,
      { imports: [Menu, MenuContent, MenuItem, SplitButton, SplitButtonAction, SplitButtonTrigger] },
    );
    expect(screen.getByRole('button', { name: 'More actions' })).toHaveAttribute('aria-haspopup', 'menu');
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('runs nothing from a disabled action, and the chevron still opens', async () => {
    const { user, fixture, page, trigger } = await open();
    page.disabled.set(true);
    await fixture.whenStable();
    await user.click(screen.getByRole('button', { name: 'Squash and merge' }));
    expect(page.log).toEqual([]);
    await user.click(trigger());
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('lets an agent press the action and choose an alternative by name', async () => {
    const agent = createAgent();
    const { fixture, page } = await open();
    const labels = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'button').map((entry) => entry.label);
    expect(labels()).toContain('Squash and merge');
    let result = await agent.act({ steps: [{ ref: 'Squash and merge', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(page.log).toEqual(['run Squash and merge']);
    result = await agent.act({ steps: [{ ref: 'Merge options', action: 'open' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    result = await agent.act({ steps: [{ ref: 'Mark as draft', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(page.log).toEqual(['run Squash and merge', 'menu draft']);
  });
});
