import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup, type SwipeActionsOpenChange, type SwipeActionsSide } from './swipe-actions';

// The pointer, the widths and the motion are in verification/motion/swipe-actions.test.ts, in a real
// browser. jsdom has no layout, and a side with no width has no actions to show.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const width = this.matches('[data-slot="swipe-actions-group"]') && this.childElementCount ? 100 : 400;
    return new DOMRect(0, 0, this.matches('[data-slot="swipe-actions-group"]') && !this.childElementCount ? 0 : width, 60);
  });
});
afterEach(() => vi.restoreAllMocks());
// What a key or the app does is in place at once. One test takes the spring.
beforeEach(() => document.documentElement.style.setProperty('--motion-speed', '0'));
afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

const agent = createAgent();
const imports = [SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup];
const row = (name = 'Invoice') => screen.getByRole('group', { name });
const group = (side: SwipeActionsSide, name?: string) => row(name).querySelector<HTMLElement>(`[data-side="${side}"]`)!;
const content = () => row().querySelector<HTMLElement>('[data-slot="swipe-actions-content"]')!;
const open = (name?: string) => (row(name).hasAttribute('data-open') ? (group('end', name).hasAttribute('inert') ? 'start' : 'end') : null);
const button = (name: string) => screen.getByRole('button', { name, hidden: true });
// A row closes two frames after its action.
const later = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 20))));

@Component({
  imports,
  template: `
    <ul>
      @for (name of names(); track name) {
        <li>
          <div
            t0SwipeActions
            #row="t0SwipeActions"
            [attr.aria-label]="name"
            [disabled]="disabled()"
            (beforeOpenChange)="before($event)"
            (openChange)="opened.push($event)"
          >
            <div t0SwipeActionsGroup side="start"><button t0SwipeAction (action)="log('pin')">Pin {{ name }}</button></div>
            <div t0SwipeActionsContent><button (click)="row.show('end', { focus: true })">More {{ name }}</button></div>
            <div t0SwipeActionsGroup side="end">
              <button t0SwipeAction (action)="log('mute')">Mute {{ name }}</button>
              <button t0SwipeAction variant="destructive" fullSwipe (action)="remove(name)">Delete {{ name }}</button>
            </div>
          </div>
        </li>
      }
    </ul>
    <button>After</button>
  `,
})
class ListHost {
  readonly names = signal(['Invoice', 'Receipt', 'Contract']);
  readonly disabled = signal(false);
  readonly opened: (SwipeActionsSide | null)[] = [];
  readonly reasons: string[] = [];
  readonly logged: string[] = [];
  refuse = false;
  keepOpen = false;

  before(change: SwipeActionsOpenChange) {
    this.reasons.push(`${change.open}:${change.reason}${change.source === 'agent' ? ':agent' : ''}`);
    if (this.refuse || (this.keepOpen && change.reason === 'item-press')) change.cancel();
  }
  log(what: string) {
    this.logged.push(what);
  }
  remove(name: string) {
    this.names.update((all) => all.filter((other) => other !== name));
  }
}
const list = async () => {
  const user = userEvent.setup();
  const { fixture } = await render(ListHost);
  return { user, host: fixture.componentInstance, fixture };
};

// jsdom marks no event as a person's, so the kind of input in `source` is checked in the browser test.
describe('SwipeActions', () => {
  it('is a named group that takes focus, with its actions inert until it opens', async () => {
    await list();
    expect(row()).toHaveAttribute('data-slot', 'swipe-actions');
    expect(row()).toHaveAttribute('tabindex', '0');
    expect([group('start'), group('end')].map((side) => side.hasAttribute('inert'))).toEqual([true, true]);
    expect(content().style.getPropertyValue('--swipe-x')).toBe('0px');
    expect(button('Delete Invoice')).toHaveAttribute('data-variant', 'destructive');
    expect(button('Delete Invoice')).toHaveAttribute('data-full-swipe');
  });

  it('opens the side an arrow key points away from, walks its actions, and closes toward the content and with Escape', async () => {
    const { user, host } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect([open(), content().style.getPropertyValue('--swipe-x')]).toEqual(['end', '-100px']);
    expect(button('Mute Invoice')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(button('Delete Invoice')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect([open(), document.activeElement]).toEqual(['end', button('Mute Invoice')]);
    await user.keyboard('{ArrowLeft}');
    expect([open(), document.activeElement]).toEqual([null, row()]);
    await user.keyboard('{ArrowLeft}{Escape}');
    expect([open(), document.activeElement]).toEqual([null, row()]);
    await user.keyboard('{ArrowRight}');
    expect([open(), content().style.getPropertyValue('--swipe-x')]).toEqual(['start', '100px']);
    expect(host.opened).toEqual(['end', null, 'end', null, 'start']);
    expect(new Set(host.reasons)).toEqual(
      new Set(['end:list-navigation', 'null:list-navigation', 'null:escape-key', 'start:list-navigation']),
    );
  });

  it('goes to its place on a spring after a key, and tells the app and the actions at once', async () => {
    document.documentElement.style.removeProperty('--motion-speed');
    const { user, host } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    const x = () => parseFloat(content().style.getPropertyValue('--swipe-x'));
    expect([host.opened, group('end').hasAttribute('inert')]).toEqual([['end'], false]);
    expect(x()).toBeGreaterThan(-100);
    expect(content()).toHaveAttribute('data-settling');
    expect(group('end')).toHaveAttribute('data-sharing');
    await vi.waitFor(() => expect(content()).not.toHaveAttribute('data-settling'), 3000);
    expect(x()).toBe(-100);
    expect(group('end')).not.toHaveAttribute('data-sharing');
    expect(group('end').getAttribute('style') ?? '').toBe('');
    expect(button('Mute Invoice').style.getPropertyValue('--swipe-basis')).toBe('');
  });

  it('says that an action runs until the row closes', async () => {
    const { user } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(row()).toHaveAttribute('data-running');
    await later();
    expect(row()).not.toHaveAttribute('data-running');
  });

  it('leaves the arrow keys of a control in the content alone, and closes on Escape from there', async () => {
    const { user, host } = await list();
    button('More Invoice').focus();
    await user.keyboard('{ArrowLeft}');
    expect(open()).toBeNull();
    await user.keyboard('{Enter}');
    expect([open(), document.activeElement]).toEqual(['end', button('Mute Invoice')]);
    button('More Invoice').focus();
    await user.keyboard('{Escape}');
    expect([open(), document.activeElement]).toEqual([null, row()]);
    expect(host.reasons).toEqual(['end:imperative', 'null:escape-key']);
  });

  it('closes after an action, with focus on the row, unless the app cancels that', async () => {
    const { user, host } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(host.logged).toEqual(['mute']);
    await later();
    expect([open(), document.activeElement]).toEqual([null, row()]);
    expect(host.reasons.at(-1)).toBe('null:item-press');

    host.keepOpen = true;
    await user.keyboard('{ArrowLeft}{Enter}');
    await later();
    expect([open(), document.activeElement]).toEqual(['end', button('Mute Invoice')]);
  });

  it('hears a press elsewhere again after a close was refused', async () => {
    const { user, host } = await list();
    host.keepOpen = true;
    await user.tab();
    await user.keyboard('{ArrowLeft}{Enter}');
    await later();
    expect(open()).toBe('end');
    await user.click(screen.getByRole('button', { name: 'After' }));
    expect([open(), host.reasons.at(-1)]).toEqual([null, 'null:outside-press']);
  });

  it('asks an app that keeps its row open on each press elsewhere', async () => {
    const user = userEvent.setup();
    const changes: unknown[] = [];
    const template = `
      <div t0SwipeActions aria-label="Invoice" open="end" (openChange)="changes.push($event)">
        <div t0SwipeActionsContent>Text</div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button></div>
      </div>
      <button>After</button>`;
    await render(template, { imports, componentProperties: { changes } });
    for (const asked of [1, 2, 3]) {
      await user.click(screen.getByRole('button', { name: 'After' }));
      await later();
      expect([open(), changes.length]).toEqual(['end', asked]);
    }
  });

  it('closes after an action that is a router link', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0SwipeActions aria-label="Invoice" defaultOpen="end">
        <div t0SwipeActionsContent>Text</div>
        <div t0SwipeActionsGroup side="end"><a t0SwipeAction routerLink="/" [queryParams]="{ id: 1 }">Details</a></div>
      </div>`,
      { imports: [...imports, RouterLink], providers: [provideRouter([{ path: '**', children: [] }])] },
    );
    await user.click(screen.getByRole('link', { name: 'Details' }));
    await later();
    expect([TestBed.inject(Router).url, open()]).toEqual(['/?id=1', null]);
  });

  it('keeps one row of the page open', async () => {
    const { user } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    row('Contract').focus();
    await user.keyboard('{ArrowRight}');
    expect([open(), open('Contract')]).toEqual([null, 'start']);
  });

  it('moves focus to the next row when an action removes its own', async () => {
    const { user, fixture } = await list();
    row('Receipt').focus();
    await user.keyboard('{ArrowLeft}{ArrowRight}{Enter}');
    fixture.detectChanges();
    await later();
    expect(screen.queryByRole('group', { name: 'Receipt' })).toBeNull();
    expect(row('Contract')).toHaveFocus();
  });

  it('keeps its state when the change is canceled', async () => {
    const { user, host } = await list();
    host.refuse = true;
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect([open(), host.opened]).toEqual([null, []]);
    expect(row()).toHaveFocus();
  });

  it('takes no key and no focus while it is disabled', async () => {
    const { user, host, fixture } = await list();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(row()).toHaveAttribute('tabindex', '-1');
    row().focus();
    await user.keyboard('{ArrowLeft}');
    expect(open()).toBeNull();
  });

  it('closes when it is disabled, with focus on the row, and tells the app', async () => {
    const { user, host, fixture } = await list();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    host.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect([open(), host.opened, document.activeElement]).toEqual([null, ['end', null], row()]);
  });

  it('does not start open while it is disabled', async () => {
    await render(
      `<div t0SwipeActions aria-label="Invoice" disabled defaultOpen="end"><div t0SwipeActionsContent>Text</div><div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button></div></div>`,
      { imports },
    );
    expect(open()).toBeNull();
    expect(group('end')).toHaveAttribute('inert');
  });

  it('offers no action where the app keeps a disabled row open, and closes it on Escape', async () => {
    const user = userEvent.setup();
    const changes: unknown[] = [];
    const template = `
      <div t0SwipeActions aria-label="Invoice" open="end" [disabled]="disabled" (openChange)="changes.push($event)">
        <div t0SwipeActionsContent><button>Inside</button></div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button></div>
      </div>
      <button>After</button>`;
    const { rerender } = await render(template, { imports, componentProperties: { changes, disabled: true } });
    expect(row()).toHaveAttribute('data-open');
    expect(group('end')).toHaveAttribute('inert');
    button('Inside').focus();
    await user.keyboard('{Escape}');
    expect(changes).toEqual([null]);
    await rerender({ componentProperties: { changes, disabled: false } });
    expect(group('end')).not.toHaveAttribute('inert');
    await user.click(button('After'));
    expect(changes).toEqual([null, null]);
  });

  it('follows its input, and asks to change it', async () => {
    const user = userEvent.setup();
    const changes: unknown[] = [];
    const template = `
      <div t0SwipeActions aria-label="Invoice" [open]="open" (openChange)="changed($event)">
        <div t0SwipeActionsContent>Text</div>
        <div t0SwipeActionsGroup side="start"></div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button></div>
      </div>`;
    const asked = { changed: (open: unknown) => changes.push(open) };
    const { rerender } = await render(template, { imports, componentProperties: { ...asked, open: 'end' as SwipeActionsSide | null } });
    expect(open()).toBe('end');
    row().focus();
    await user.keyboard('{Escape}');
    expect([open(), changes]).toEqual(['end', [null]]);
    await rerender({ componentProperties: { ...asked, open: null } });
    await user.keyboard('{ArrowLeft}');
    await later();
    expect([open(), changes, document.activeElement]).toEqual([null, [null, 'end'], row()]);
    await rerender({ componentProperties: { ...asked, open: 'end' } });
    expect(open()).toBe('end');
    await rerender({ componentProperties: { ...asked, open: null } });
    expect(open()).toBeNull();
  });

  it('shows nothing on a side with no actions', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0SwipeActions aria-label="Invoice"><div t0SwipeActionsGroup side="start"></div><div t0SwipeActionsContent>Text</div></div>`,
      { imports },
    );
    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowLeft}');
    expect(row()).not.toHaveAttribute('data-open');
  });

  it('is open to an agent, which shows a side, presses an action and is told when a side has none', async () => {
    const { host } = await list();
    const entry = agent.snapshot().find((each) => each.component === 'swipe-actions' && each.label === 'Invoice');
    expect(entry).toMatchObject({ actions: ['close', 'openStart', 'openEnd'], open: null });
    await agent.act({ steps: [{ ref: 'Invoice', action: 'openEnd' }] });
    expect(open()).toBe('end');
    expect(host.reasons).toEqual(['end:imperative:agent']);
    await agent.act({ steps: [{ ref: 'Mute Invoice', action: 'press' }] });
    await later();
    expect([host.logged, open()]).toEqual([['mute'], null]);

    group('start').replaceChildren();
    const failed = await agent.act({ steps: [{ ref: 'Invoice', action: 'openStart' }] });
    expect(JSON.stringify(failed)).toContain('no start actions');
  });
});
