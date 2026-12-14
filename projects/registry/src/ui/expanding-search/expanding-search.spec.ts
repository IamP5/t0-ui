import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger, type ExpandingSearchOpenChange } from './expanding-search';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
};

const imports = [ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger];
const search = (attributes = '', field = '') => `
  <div t0ExpandingSearch aria-label="Search projects" ${attributes}>
    <button t0ExpandingSearchTrigger></button>
    <input t0ExpandingSearchInput ${field} />
  </div>
  <button>After</button>`;
const root = () => screen.getByRole('search');
const trigger = () => document.querySelector<HTMLButtonElement>('[t0ExpandingSearchTrigger]')!;
const field = () => document.querySelector<HTMLInputElement>('[t0ExpandingSearchInput]')!;
const open = () => root().hasAttribute('data-open');

describe('ExpandingSearch', () => {
  it('is a search with a name, which its button and its input take', async () => {
    await render(search(), { imports });
    expect(root()).toHaveAccessibleName('Search projects');
    expect(root()).toHaveAttribute('data-closed');
    expect(trigger()).toHaveAccessibleName('Search projects');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(field()).toHaveAccessibleName('Search projects');
    expect(field().closest('[inert]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes its name from an element too, and leaves a name of a part alone', async () => {
    await render(
      `<h2 id="title">Orders</h2>
       <div t0ExpandingSearch aria-labelledby="title"><button t0ExpandingSearchTrigger></button><input t0ExpandingSearchInput aria-label="Order number" /></div>`,
      { imports },
    );
    expect([root(), trigger()].map((element) => element.getAttribute('aria-labelledby'))).toEqual(['title', 'title']);
    expect(field()).toHaveAccessibleName('Order number');
    expect(field()).not.toHaveAttribute('aria-labelledby');
  });

  it('opens with a press and focuses the input, and Escape closes it, empties it and returns focus', async () => {
    const user = userEvent.setup();
    const heard: string[] = [];
    await render(`<div (keydown)="heard.push($event.key)">${search()}</div>`, { imports, componentProperties: { heard } });
    await user.click(trigger());
    expect([open(), document.activeElement]).toEqual([true, field()]);
    expect(field().closest('[inert]')).toBeNull();
    expect(trigger()).toHaveAttribute('inert');
    expect(trigger()).toHaveAttribute('aria-hidden', 'true');
    await user.keyboard('a{Escape}');
    expect([open(), document.activeElement, field().value]).toEqual([false, trigger(), '']);
    // The dialog around it does not hear the key.
    expect(heard).toEqual(['a']);
    await user.keyboard('{Escape}');
    expect(heard).toEqual(['a', 'Escape']);
  });

  it('closes when focus leaves it empty, and stays open with text or spaces around it', async () => {
    const user = userEvent.setup();
    await render(search(), { imports });
    await user.click(trigger());
    await user.tab();
    expect([open(), document.activeElement]).toEqual([false, screen.getByText('After')]);
    await user.click(trigger());
    await user.keyboard('ada');
    await user.tab();
    expect([open(), field().value]).toEqual([true, 'ada']);
    await user.clear(field());
    await user.keyboard('  ');
    await user.tab();
    expect([open(), field().value]).toEqual([false, '']);
  });

  it('stays open while focus moves inside it, and when the window loses focus', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0ExpandingSearch aria-label="Search"><button t0ExpandingSearchTrigger></button><input t0ExpandingSearchInput /><button>Filter</button></div>`,
      { imports },
    );
    await user.click(trigger());
    await user.tab();
    expect([open(), document.activeElement]).toEqual([true, screen.getByText('Filter')]);
    const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    screen.getByText('Filter').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(open()).toBe(true);
    focus.mockRestore();
  });

  it('waits with closing until the press that took its focus is over', async () => {
    const user = userEvent.setup();
    const presses: boolean[] = [];
    await render(`<div (click)="presses.push(true)">${search()}</div>`, { imports, componentProperties: { presses } });
    await user.click(trigger());
    presses.length = 0;
    await user.pointer({ keys: '[MouseLeft>]', target: screen.getByText('After') });
    expect([open(), document.activeElement]).toEqual([true, screen.getByText('After')]);
    await user.pointer({ keys: '[/MouseLeft]', target: screen.getByText('After') });
    await vi.waitFor(() => expect(open()).toBe(false));
    expect(presses).toEqual([true]);
  });

  it('says why it opens and closes, and stays as it is when the change is canceled', async () => {
    const user = userEvent.setup();
    const reasons: string[] = [];
    const held = signal(false);
    await render(search('(beforeOpenChange)="hear($event)"'), {
      imports,
      componentProperties: {
        hear: (change: ExpandingSearchOpenChange) => {
          reasons.push(`${change.value}:${change.reason}`);
          if (held()) change.cancel();
        },
      },
    });
    await user.click(trigger());
    held.set(true);
    await user.keyboard('a{Escape}');
    expect([open(), document.activeElement, field().value]).toEqual([true, field(), 'a']);
    held.set(false);
    await user.keyboard('{Escape}');
    await user.click(trigger());
    await user.tab();
    expect(reasons).toEqual(['true:trigger-press', 'false:escape-key', 'false:escape-key', 'true:trigger-press', 'false:focus-out']);
  });

  it('is driven by its input and by its methods, and empties the bound text', async () => {
    const user = userEvent.setup();
    const [shown, query] = [signal(false), signal('')];
    const { fixture } = await render(
      `${search('#search="t0ExpandingSearch" [(open)]="shown"', '[(value)]="query"')}<button (click)="search.expand()">Find</button><button (click)="search.collapse()">Stop</button>`,
      { imports, componentProperties: { shown, query } },
    );
    shown.set(true);
    await fixture.whenStable();
    expect([open(), document.activeElement]).toEqual([true, field()]);
    await user.keyboard('ada');
    expect(query()).toBe('ada');
    shown.set(false);
    await fixture.whenStable();
    expect([open(), query(), field().value, document.activeElement]).toEqual([false, '', '', trigger()]);
    await user.click(screen.getByText('Find'));
    expect([shown(), document.activeElement]).toEqual([true, field()]);
    await user.keyboard('ada');
    await user.click(screen.getByText('Stop'));
    // Focus went to the button that closed it, so it stays there.
    expect([shown(), query(), document.activeElement]).toEqual([false, '', screen.getByText('Stop')]);
  });

  it('stays closed while the app that owns it does not open it', async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    await render(search('[open]="false" (openChange)="changes.push($event)"'), { imports, componentProperties: { changes } });
    await user.click(trigger());
    expect([open(), changes, document.activeElement]).toEqual([false, [true], trigger()]);
    expect(field().closest('[inert]')).not.toBeNull();
  });

  it('starts open with defaultOpen and its text, and takes no focus', async () => {
    await render(search('defaultOpen', 'defaultValue="ada"'), { imports });
    expect([open(), field().value, document.activeElement]).toEqual([true, 'ada', document.body]);
  });

  it('cannot be opened while its button is disabled', async () => {
    await render(`<div t0ExpandingSearch aria-label="Search"><button t0ExpandingSearchTrigger disabled></button><input t0ExpandingSearchInput /></div>`, { imports });
    await userEvent.setup().click(trigger());
    expect([open(), trigger().disabled]).toEqual([false, true]);
  });

  it('sends the form it is on with Enter, and not while the key that opened it is down', async () => {
    const user = userEvent.setup();
    const sent: string[] = [];
    await render(
      `<form t0ExpandingSearch #form aria-label="Search" (submit)="$event.preventDefault(); sent.push(field.value)">
         <button t0ExpandingSearchTrigger></button><input #field t0ExpandingSearchInput name="q" />
       </form>`,
      { imports, componentProperties: { sent } },
    );
    await user.click(trigger());
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
    field().dispatchEvent(held);
    expect(held.defaultPrevented).toBe(true);
    await user.keyboard('ada{Enter}');
    expect([sent, open()]).toEqual([['ada'], true]);
  });

  it('leaves Escape to an input method that is composing', async () => {
    await render(search('defaultOpen'), { imports });
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }));
    expect(open()).toBe(true);
  });

  it('emits touch when focus leaves the input', async () => {
    const user = userEvent.setup();
    const touches: string[] = [];
    await render(search('', `(touch)="touches.push('touch')"`), { imports, componentProperties: { touches } });
    await user.click(trigger());
    expect(touches).toEqual([]);
    await user.tab();
    expect(touches).toEqual(['touch']);
  });

  it('lets an agent open it, fill it and close it', async () => {
    const query = signal('');
    const { fixture } = await render(search('', '[(value)]="query"'), { imports, componentProperties: { query } });
    const found = (action: string) => entries().find((entry) => entry.label === 'Search projects' && entry.actions?.includes(action))!;
    // Only the button while it is closed, and the search and its input while it is open.
    expect(entries().filter((entry) => entry.label === 'Search projects').map((entry) => entry.component)).toEqual(['button']);
    await act(found('press').ref, 'press');
    await fixture.whenStable();
    expect(open()).toBe(true);
    expect(found('close').component).toBe('expanding-search');
    await act(found('setValue').ref, 'setValue', 'ada');
    expect(query()).toBe('ada');
    await act(found('close').ref, 'close');
    await fixture.whenStable();
    expect([open(), query()]).toEqual([false, '']);
  });
});
