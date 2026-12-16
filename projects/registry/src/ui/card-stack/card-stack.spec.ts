import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { CardStack, CardStackItem, type CardStackDismiss, type CardStackDismissal } from './card-stack';
import { PAGE_TEXT } from '../../../testing/announcers';

// The pointer and the motion are in verification/motion/card-stack.test.ts, in a real browser. jsdom
// has no layout, so here a card is 400px wide, and a swipe goes past 160px of that.
beforeEach(() => void vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400));
afterEach(() => vi.restoreAllMocks());

const agent = createAgent();
const stack = () => screen.getByRole('group', { name: 'Places' });
const card = (name: string) => stack().querySelector<HTMLElement>(`[data-value="${name}"]`)!;
const top = () => [...stack().querySelectorAll<HTMLElement>('[data-card-stack-item]:not([inert])')].map((item) => item.dataset['value']).join();
const left = () => [...stack().querySelectorAll<HTMLElement>('[data-dismissed]')].map((item) => `${item.dataset['value']} ${item.dataset['direction']}`);
const index = (name: string) => card(name).style.getPropertyValue('--card-stack-index');
const button = (name: string) => screen.getByRole('button', { name });
const said = () => [...document.querySelectorAll('[aria-live]')].map((region) => region.textContent!.trim()).filter(Boolean);

@Component({
  imports: [CardStack, CardStackItem],
  template: `
    <div
      t0CardStack
      #stack="t0CardStack"
      aria-label="Places"
      [dismissed]="owned() ? dismissed() : undefined"
      [defaultDismissed]="start"
      (dismiss)="before($event)"
      (dismissedChange)="changed($event)"
    >
      @for (name of names(); track name) {
        <div t0CardStackItem [value]="name" [attr.aria-label]="name">{{ name }} <button>In {{ name }}</button></div>
      }
      @if (stack.empty()) {
        <p>Nothing left</p>
      }
    </div>
    <button (click)="stack.swipe('left')">Skip</button>
    <button (click)="stack.swipe('right')">Save</button>
    <button (click)="returned = stack.undo()">Undo</button>
    <button (click)="returned = stack.reset()">Reset</button>
    <output>{{ stack.remaining().join(' ') }}</output>
  `,
})
class Host {
  readonly names = signal(['Lisbon', 'Kyoto', 'Oaxaca', 'Tbilisi']);
  readonly owned = signal(false);
  readonly dismissed = signal<readonly CardStackDismissal[]>([]);
  readonly log: string[] = [];
  readonly changes: string[] = [];
  start: readonly CardStackDismissal[] | undefined;
  returned: boolean | undefined;
  refuse = false;
  ignore = false;
  onDismiss: (event: CardStackDismiss) => void = () => {};

  before(event: CardStackDismiss) {
    this.log.push(`${event.value} ${event.direction} ${event.reason}${event.source === 'agent' ? ' agent' : ''}`);
    if (this.refuse) event.cancel();
    this.onDismiss(event);
  }
  changed(dismissed: readonly CardStackDismissal[]) {
    this.changes.push(dismissed.map(({ value }) => value).join(' '));
    if (!this.ignore) this.dismissed.set(dismissed);
  }
}
const show = async (componentProperties: Partial<Host> = {}) => {
  const user = userEvent.setup();
  const { fixture } = await render(Host, { componentProperties });
  return { user, host: fixture.componentInstance, fixture };
};

describe('CardStack', () => {
  it('draws the first card on top, and the others under it, inert and out of the accessibility tree', async () => {
    await show();
    expect(top()).toBe('Lisbon');
    expect(['Lisbon', 'Kyoto', 'Oaxaca', 'Tbilisi'].map(index)).toEqual(['0', '1', '2', '3']);
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual(['Places', 'Lisbon']);
    expect(screen.getAllByRole('button', { name: /^In/ })).toEqual([button('In Lisbon')]);
    expect(screen.queryByText('Nothing left', PAGE_TEXT)).toBeNull();
  });

  it('sends the top card left or right with the arrow keys, says so before and after, and focus follows', async () => {
    const { user, host } = await show();
    await user.tab();
    expect(card('Lisbon')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect([top(), card('Kyoto')]).toEqual(['Kyoto', document.activeElement]);
    await user.keyboard('{ArrowRight}');
    expect([top(), card('Oaxaca')]).toEqual(['Oaxaca', document.activeElement]);
    expect(left()).toEqual(['Lisbon left', 'Kyoto right']);
    expect(host.log).toEqual(['Lisbon left list-navigation', 'Kyoto right list-navigation']);
    expect(host.changes).toEqual(['Lisbon', 'Lisbon Kyoto']);
    expect(['Lisbon', 'Kyoto', 'Oaxaca', 'Tbilisi'].map(index)).toEqual(['-2', '-1', '0', '1']);
  });

  it('takes one card for a key that stays down, and none with a modifier or from a control in the card', async () => {
    const { user, host } = await show();
    await user.tab();
    await user.keyboard('{ArrowRight>4/}');
    expect(host.log).toEqual(['Lisbon right list-navigation']);
    await user.keyboard('{Control>}{ArrowRight}{/Control}{Meta>}{ArrowLeft}{/Meta}{Alt>}{ArrowLeft}{/Alt}');
    button('In Kyoto').focus();
    await user.keyboard('{ArrowRight}{Backspace}');
    expect([top(), host.log.length]).toEqual(['Kyoto', 1]);
  });

  it('brings the last card back with Backspace, also from the empty stack, and focus goes to it', async () => {
    const { user, host } = await show();
    await user.tab();
    await user.keyboard('{ArrowLeft}{ArrowLeft}{Backspace}');
    expect([top(), card('Kyoto'), left()]).toEqual(['Kyoto', document.activeElement, ['Lisbon left']]);
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(screen.getByText('Nothing left')).toBeInTheDocument();
    expect(stack()).toHaveAttribute('data-empty');
    expect(stack()).toHaveFocus();
    await user.keyboard('{ArrowLeft}{Backspace}');
    expect([top(), card('Tbilisi')]).toEqual(['Tbilisi', document.activeElement]);
    expect(host.log).toHaveLength(5);
  });

  it('does the same from a button, which keeps the focus, and says the name of the next card', async () => {
    const { user, host } = await show();
    await user.click(button('Save'));
    expect([top(), host.log, button('Save')]).toEqual(['Kyoto', ['Lisbon right imperative'], document.activeElement]);
    await vi.waitFor(() => expect(said()).toEqual(['Kyoto']));
    await user.click(button('Undo'));
    expect([top(), host.returned]).toEqual(['Lisbon', true]);
    await user.click(button('Undo'));
    expect(host.returned).toBe(false);
    await user.click(button('Skip'));
    await user.click(button('Skip'));
    await user.click(button('Reset'));
    expect([top(), left(), host.returned]).toEqual(['Lisbon', [], true]);
    expect(document.querySelector('output')).toHaveTextContent('Lisbon Kyoto Oaxaca Tbilisi');
  });

  it('keeps a card whose dismissal was canceled, with its focus', async () => {
    const { user, host } = await show();
    host.refuse = true;
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect([top(), card('Lisbon'), host.changes]).toEqual(['Lisbon', document.activeElement, []]);
  });

  it('opens with the cards of defaultDismissed gone', async () => {
    await show({ start: [{ value: 'Lisbon', direction: 'right' }] });
    expect([top(), left()]).toEqual(['Kyoto', ['Lisbon right']]);
  });

  it('follows [dismissed] when the app owns it, and waits for the app', async () => {
    const { user, host, fixture } = await show();
    host.owned.set(true);
    fixture.detectChanges();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(top()).toBe('Kyoto');
    host.ignore = true;
    await user.keyboard('{ArrowRight}');
    expect([top(), host.changes.at(-1)]).toEqual(['Kyoto', 'Lisbon Kyoto']);
    host.dismissed.set([]);
    fixture.detectChanges();
    expect(top()).toBe('Lisbon');
  });

  it('forgets a card the app takes out of the list, so it is on the stack when it comes back', async () => {
    const { user, host, fixture } = await show();
    host.onDismiss = ({ value }) => host.names.update((names) => names.filter((name) => name !== value));
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect([top(), card('Kyoto'), left()]).toEqual(['Kyoto', document.activeElement, []]);
    host.names.update((names) => ['Lisbon', ...names]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect([top(), index('Kyoto')]).toEqual(['Lisbon', '1']);
    host.names.update((names) => [...names, 'Cusco']);
    fixture.detectChanges();
    expect(index('Cusco')).toBe('4');
  });

  it('brings back the last card that is still in the list, when the app owns the dismissals and took one out', async () => {
    const { user, host, fixture } = await show();
    host.owned.set(true);
    fixture.detectChanges();
    await user.tab();
    await user.keyboard('{ArrowLeft}{ArrowRight}');
    host.names.update((names) => names.filter((name) => name !== 'Kyoto'));
    fixture.detectChanges();
    await user.click(button('Undo'));
    expect([top(), left(), host.returned]).toEqual(['Lisbon', [], true]);
    // The entry of the card that is gone stays in the list of the app.
    expect(host.changes.at(-1)).toBe('Kyoto');
    await user.click(button('Undo'));
    expect(host.returned).toBe(false);
    await user.click(button('Reset'));
    expect(host.returned).toBe(false);
    await user.click(button('Save'));
    expect([top(), host.log.at(-1), host.changes.at(-1)]).toEqual(['Oaxaca', 'Lisbon right imperative', 'Kyoto Lisbon']);
  });

  it('lets an agent see the stack, swipe, undo and reset it', async () => {
    const { host, fixture } = await show();
    const entry = () => agent.snapshot().find(({ component }) => component === 'card-stack')!;
    const act = (ref: string, action: string, ...args: unknown[]) => agent.act({ steps: [{ ref, action, args }] });
    expect(entry()).toMatchObject({ label: 'Places', actions: ['swipe', 'undo', 'reset'], dismissed: [] });
    // Only the top card is a card an agent can move.
    expect(agent.snapshot().filter(({ component }) => component === 'drag').map(({ label }) => label)).toEqual(['Lisbon']);
    await act('Places', 'swipe', 'right');
    fixture.detectChanges();
    expect([top(), host.log]).toEqual(['Kyoto', ['Lisbon right imperative agent']]);
    await act('Places', 'undo');
    fixture.detectChanges();
    expect(top()).toBe('Lisbon');
    await act('Places', 'swipe', 'left');
    await act('Places', 'swipe', 'left');
    await act('Places', 'reset');
    fixture.detectChanges();
    expect([top(), left()]).toEqual(['Lisbon', []]);
    await act('Lisbon', 'moveTo', 40);
    await vi.waitFor(() => expect([top(), screen.getByRole('group', { name: 'Lisbon' }).style.getPropertyValue('--motion-x')]).toEqual(['Lisbon', '0px']));
    await act('Lisbon', 'moveTo', -300);
    await vi.waitFor(() => expect(left()).toEqual(['Lisbon left']));
  });

  it('throws on a direction that is none', async () => {
    const { fixture } = await show();
    const api = fixture.debugElement.query(({ attributes }) => 't0CardStack' in attributes).injector.get(CardStack);
    expect(() => api.swipe('up' as 'left')).toThrow('A card leaves to "left" or "right", not to "up".');
  });
});
