import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Card, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookClose,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from './quick-look';

// jsdom has no layout and no Web Animations: the panel opens and closes at once here, and
// verification/motion/quick-look.test.ts covers the way between.
@Component({
  imports: [Card, CardHeader, CardTitle, QuickLook, QuickLookBackdrop, QuickLookCard, QuickLookClose, QuickLookContent, QuickLookDescription, QuickLookShared, QuickLookTitle, QuickLookTrigger],
  template: `
    @for (name of names; track name) {
      <ng-container
        t0QuickLook
        [dismissible]="dismissible()"
        (openChange)="log.push(name + ($event ? ' opens' : ' closes'))"
        (openChangeComplete)="log.push(name + ($event ? ' opened' : ' closed'))"
        (beforeOpenChange)="refuses && $event.cancel()"
        (dismissAttempt)="log.push('refused ' + $event.reason)"
      >
        <div t0Card t0QuickLookCard [attr.data-testid]="name">
          <div t0CardHeader>
            <h3 t0CardTitle><button t0QuickLookTrigger [disabled]="disabled()">{{ name }}</button></h3>
            <button (click)="log.push(name + ' liked')">Like {{ name }}</button>
          </div>
        </div>
        <div t0QuickLookBackdrop [attr.data-testid]="name + ' backdrop'"></div>
        <div t0QuickLookContent [size]="size()" [showCloseButton]="button()" [closeLabel]="label()">
          <h2 t0QuickLookTitle>{{ name }}</h2>
          <p t0QuickLookDescription t0QuickLookShared="description">About {{ name }}</p>
          <button t0QuickLookClose variant="outline">Done</button>
        </div>
      </ng-container>
    }
  `,
})
class Page {
  readonly names = ['Kyoto', 'Oslo'];
  readonly dismissible = signal(true);
  readonly disabled = signal(false);
  readonly button = signal(true);
  readonly label = signal('Close');
  readonly size = signal<'default' | 'sm'>('default');
  readonly log: string[] = [];
  refuses = false;
}

async function open() {
  const user = userEvent.setup();
  const { fixture } = await render(Page);
  return { user, page: fixture.componentInstance, fixture };
}
const trigger = (name: string) => screen.getByRole('button', { name, hidden: true });
const dialog = () => screen.queryByRole('dialog');
const away = (name: string) => screen.getByTestId(name).hasAttribute('data-away');

describe('QuickLook', () => {
  it('opens the panel of the card that was pressed, and empties the place of that card alone', async () => {
    const { user, page } = await open();
    await user.click(trigger('Oslo'));
    expect(screen.getByRole('dialog', { name: 'Oslo' })).toBeTruthy();
    expect([away('Kyoto'), away('Oslo')]).toEqual([false, true]);
    await vi.waitFor(() => expect(page.log).toEqual(['Oslo opens', 'Oslo opened']));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await vi.waitFor(() => expect(page.log).toEqual(['Oslo opens', 'Oslo opened', 'Oslo closes', 'Oslo closed']));
    expect(dialog()).toBeNull();
    expect(away('Oslo')).toBe(false);
    expect(document.activeElement).toBe(trigger('Oslo'));
  });

  it('opens and closes with the keyboard', async () => {
    const { user } = await open();
    await user.tab();
    expect(document.activeElement).toBe(trigger('Kyoto'));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog', { name: 'Kyoto' }).contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(dialog()).toBeNull());
    expect(document.activeElement).toBe(trigger('Kyoto'));
  });

  it('closes from the backdrop, unless it is not dismissible', async () => {
    const { user, page } = await open();
    await user.click(trigger('Kyoto'));
    await vi.waitFor(() => expect(page.log.at(-1)).toBe('Kyoto opened'));
    page.dismissible.set(false);
    await user.click(screen.getByTestId('Kyoto backdrop'));
    expect(dialog()).toBeTruthy();
    expect(page.log.at(-1)).toBe('refused outside-press');
    page.dismissible.set(true);
    await user.click(screen.getByTestId('Kyoto backdrop'));
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });

  it('leaves a button of the card its own press', async () => {
    const { user, page } = await open();
    await user.click(screen.getByRole('button', { name: 'Like Oslo' }));
    expect(page.log).toEqual(['Oslo liked']);
    expect(dialog()).toBeNull();
  });

  it('takes the size of the card and the name of the close button, and can leave that out', async () => {
    const { user, page, fixture } = await open();
    page.label.set('Back to the list');
    page.size.set('sm');
    await user.click(trigger('Kyoto'));
    expect(screen.getByRole('button', { name: 'Back to the list' })).toBeTruthy();
    const scroller = dialog()!.querySelector('[data-slot="quick-look-scroller"]')!;
    expect(scroller.getAttribute('data-size')).toBe('sm');
    // It holds nothing that is taller than it, so it takes no place in the tab order.
    expect(scroller.hasAttribute('tabindex')).toBe(false);
    page.button.set(false);
    await fixture.whenStable();
    expect(screen.queryByRole('button', { name: 'Back to the list' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });

  it('stays closed when it is disabled or the app refuses', async () => {
    const { user, page, fixture } = await open();
    page.refuses = true;
    await user.click(trigger('Kyoto'));
    expect([dialog(), away('Kyoto')]).toEqual([null, false]);
    page.refuses = false;
    page.disabled.set(true);
    await fixture.whenStable();
    await user.click(trigger('Kyoto'));
    expect([dialog(), away('Kyoto')]).toEqual([null, false]);
  });

  it('follows an app that holds `open`', async () => {
    const shown = signal(false);
    const { fixture } = await render(
      `<ng-container t0QuickLook [open]="shown()" (openChange)="shown.set($event)">
        <div t0Card t0QuickLookCard data-testid="card"><button t0QuickLookTrigger>Kyoto</button></div>
        <div t0QuickLookContent><h2 t0QuickLookTitle>Kyoto</h2></div>
      </ng-container>`,
      { imports: [Card, QuickLook, QuickLookCard, QuickLookContent, QuickLookTitle, QuickLookTrigger], componentProperties: { shown } as object },
    );
    for (const open of [true, false]) {
      shown.set(open);
      await fixture.whenStable();
      await vi.waitFor(() => expect([!!dialog(), away('card')]).toEqual([open, open]));
    }
  });

  it('empties the place of the card of a panel that is open at first, and fills it when the panel goes', async () => {
    const there = signal(true);
    const { fixture } = await render(
      `<ng-container t0QuickLook defaultOpen>
        <div t0Card t0QuickLookCard data-testid="card"><button t0QuickLookTrigger>Kyoto</button></div>
        @if (there()) { <div t0QuickLookContent><h2 t0QuickLookTitle>Kyoto</h2></div> }
      </ng-container>`,
      { imports: [Card, QuickLook, QuickLookCard, QuickLookContent, QuickLookTitle, QuickLookTrigger], componentProperties: { there } as object },
    );
    expect(away('card')).toBe(true);
    there.set(false);
    await fixture.whenStable();
    expect(away('card')).toBe(false);
  });

  it('is opened and closed by an agent', async () => {
    const agent = createAgent();
    const { page } = await open();
    const entry = () => agent.snapshot().find(({ label }) => label === 'Oslo')!;
    const act = async (action: string, ...args: unknown[]) => {
      const result = await agent.act({ steps: [{ ref: entry().ref, action, args }] });
      expect(result.ok, JSON.stringify(result)).toBe(true);
    };
    await act('setOpen', true);
    expect(screen.getByRole('dialog', { name: 'Oslo' })).toBeTruthy();
    await act('setOpen', false);
    await vi.waitFor(() => expect(page.log.at(-1)).toBe('Oslo closed'));
    expect(away('Oslo')).toBe(false);
  });
});
