import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { ActionSwap, ActionSwapItem } from './action-swap';

const imports = [ActionSwap, ActionSwapItem];
const agent = createAgent();
const buttons = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'button');
const item = (value: string) => document.querySelector<HTMLElement>(`[data-slot="action-swap-item"][data-value="${value}"]`)!;
const hidden = (value: string) => [item(value).getAttribute('inert'), item(value).getAttribute('aria-hidden')];

@Component({
  imports: [...imports, Button],
  template: `
    <button t0Button (action)="save()">
      <span t0ActionSwap [value]="state()">
        <span t0ActionSwapItem value="idle">Save</span>
        <span t0ActionSwapItem value="saved">Saved</span>
      </span>
    </button>
  `,
})
class Save {
  readonly state = signal('idle');
  readonly save = () => this.state.set('saved');
}

@Component({
  imports,
  template: `
    <div t0ActionSwap [value]="step()">
      <span t0ActionSwapItem value="ask"><button (click)="step.set('sure')">Delete</button></span>
      <span t0ActionSwapItem value="sure">
        <button disabled>Keep a copy</button>
        <button (click)="step.set('ask')">Cancel</button>
        <button (click)="step.set('done')">Yes, delete</button>
      </span>
      <span t0ActionSwapItem value="done">Deleted</span>
    </div>
    <button (click)="step.set('ask')">Start over</button>
  `,
})
class Confirm {
  readonly step = signal('ask');
}

describe('ActionSwap', () => {
  it('shows the item of its value, and hides the others from everyone', async () => {
    await render(Save);
    expect([hidden('idle'), hidden('saved')]).toEqual([[null, null], ['', 'true']]);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect([hidden('idle'), hidden('saved')]).toEqual([['', 'true'], [null, null]]);
    expect(document.querySelector('[data-slot="action-swap"]')).toHaveAttribute('data-value', 'saved');
  });

  it('gives the button around it the name of the item on show, and lets it keep focus', async () => {
    await render(Save);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveFocus();
  });

  it('shows nothing for a value that no item has', async () => {
    await render(`<p t0ActionSwap value=""><span t0ActionSwapItem value="error">Try again</span></p>`, { imports });
    expect(hidden('error')).toEqual(['', 'true']);
  });

  it('keeps every item in the flow when it is stable, and only the one on show when it is not', async () => {
    const stack = (stable: string) => `<p t0ActionSwap value="a" ${stable}><span t0ActionSwapItem value="a">A</span></p>`;
    const { container } = await render(stack('') + stack('stable'), { imports });
    const [follows, keeps] = [...container.querySelectorAll('.motion-swap')];
    expect(follows).toHaveClass('w-max', '[&>[inert]]:absolute');
    expect(keeps).not.toHaveClass('w-max');
    expect(keeps).not.toHaveClass('[&>[inert]]:absolute');
  });

  it('takes the classes of the app', async () => {
    const { container } = await render(
      `<p t0ActionSwap value="a" class="w-full justify-items-start gap-3"><span t0ActionSwapItem value="a" class="gap-2 px-1">A</span></p>`,
      { imports },
    );
    const swap = container.querySelector('p')!;
    expect(swap).toHaveClass('inline-grid', 'w-full', 'justify-items-start', 'gap-3');
    expect(swap).not.toHaveClass('justify-items-center');
    expect(item('a')).toHaveClass('inline-flex', 'gap-2', 'px-1');
    expect(item('a')).not.toHaveClass('gap-[inherit]');
  });

  it('moves focus from a control that goes out to the first one it can focus in the item that comes in', async () => {
    await render(Confirm);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
  });

  it('moves focus to the item itself when it has no control, until focus leaves it', async () => {
    const { fixture } = await render(Confirm);
    fixture.componentInstance.step.set('sure');
    await fixture.whenStable();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(item('done')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Start over' })).toHaveFocus();
    expect(item('done')).not.toHaveAttribute('tabindex');
  });

  it.each(['0', '-1'])('keeps the tabindex that the app gave the item it moves focus to: %s', async (tabindex) => {
    const { rerender, fixture } = await render(
      `<div t0ActionSwap [value]="step">
        <span t0ActionSwapItem value="ask"><button>Delete</button></span>
        <div t0ActionSwapItem value="done" tabindex="${tabindex}">Deleted</div>
      </div>`,
      { imports, componentProperties: { step: 'ask' } },
    );
    screen.getByRole('button', { name: 'Delete' }).focus();
    await rerender({ componentProperties: { step: 'done' } });
    await fixture.whenStable();
    expect(item('done')).toHaveFocus();
    item('done').blur();
    expect(item('done')).toHaveAttribute('tabindex', tabindex);
  });

  it('moves focus to an item that is a control itself, and writes no tabindex on it', async () => {
    const { rerender, fixture } = await render(
      `<div t0ActionSwap [value]="step">
        <button t0ActionSwapItem value="ask">Delete</button>
        <button t0ActionSwapItem value="sure">Yes, delete</button>
      </div>`,
      { imports, componentProperties: { step: 'ask' } },
    );
    screen.getByRole('button', { name: 'Delete' }).focus();
    await rerender({ componentProperties: { step: 'sure' } });
    await fixture.whenStable();
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toHaveFocus();
    expect(item('sure')).not.toHaveAttribute('tabindex');
  });

  it('leaves focus alone when no item that goes out holds it', async () => {
    await render(Confirm);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const start = screen.getByRole('button', { name: 'Start over' });
    await userEvent.click(start);
    expect(start).toHaveFocus();
  });

  it('keeps a swap inside an item to its own value', async () => {
    const { container } = await render(
      `<div t0ActionSwap value="in">
        <span t0ActionSwapItem value="in">
          <span t0ActionSwap value="b"><span t0ActionSwapItem value="in">A</span><span t0ActionSwapItem value="b">B</span></span>
        </span>
      </div>`,
      { imports },
    );
    expect([...container.querySelectorAll('[data-slot="action-swap-item"]')].map((found) => found.hasAttribute('inert'))).toEqual([false, true, false]);
  });

  it('draws the item of its value on the server, with no size of its own', async () => {
    const { container } = await render(Save, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect([hidden('idle'), hidden('saved')]).toEqual([[null, null], ['', 'true']]);
    expect(container.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('gives an agent one button, named after the item on show', async () => {
    await render(Save);
    expect(buttons().map((entry) => entry.label)).toEqual(['Save']);
    const result = await agent.act({ steps: [{ ref: 'Save', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(buttons().map((entry) => entry.label)).toEqual(['Saved']);
  });
});
