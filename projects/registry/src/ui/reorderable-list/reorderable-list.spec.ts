import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  ReorderableHandle,
  ReorderableItem,
  ReorderableList,
  type ReorderableListMessage,
  type ReorderableListOrderChange,
  type ReorderableListOrientation,
} from './reorderable-list';

// The pointer, the scrolling and the motion are in verification/motion/reorderable-list.test.ts, in a
// real browser. jsdom has no layout.
const agent = createAgent();
const imports = [ReorderableHandle, ReorderableItem, ReorderableList];

interface Song {
  readonly id: number;
  readonly title: string;
  readonly locked?: boolean;
}

@Component({
  imports,
  template: `
    <ul
      t0ReorderableList
      #list="t0ReorderableList"
      aria-label="Queue"
      [(order)]="songs"
      [orientation]="orientation()"
      [disabled]="disabled()"
      [message]="message()"
      (beforeOrderChange)="before($event)"
    >
      @for (song of list.items(); track song.id) {
        <li t0ReorderableItem [value]="song.id" [label]="song.title" [disabled]="!!song.locked">
          <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + song.title">=</button>
          {{ song.title }} by someone
          <button (click)="list.move(song.id, 0)">{{ song.title }} to top</button>
        </li>
      }
    </ul>
    <button>After</button>
  `,
})
class ListHost {
  readonly songs = signal<Song[]>([
    { id: 1, title: 'Tide' },
    { id: 2, title: 'Maps' },
    { id: 3, title: 'Bus' },
  ]);
  readonly orientation = signal<ReorderableListOrientation>('vertical');
  readonly disabled = signal(false);
  readonly message = signal<((message: ReorderableListMessage) => string) | undefined>(undefined);
  readonly changes: string[] = [];
  refuse = false;

  before(change: ReorderableListOrderChange<Song>) {
    this.changes.push(
      `${change.order.map(({ title }) => title)}:${change.reason}${change.source === 'agent' ? ':agent' : ''}`,
    );
    if (this.refuse) change.cancel();
  }
}
const list = async () => {
  const user = userEvent.setup();
  const { fixture } = await render(ListHost);
  const host = fixture.componentInstance;
  return { user, host, fixture, own: () => host.songs().map(({ title }) => title) };
};
const handle = (title: string) => screen.getByRole('button', { name: `Reorder ${title}` });
const item = (title: string) => handle(title).closest('li')!;
/** The order the page shows. */
const shown = () =>
  screen
    .getAllByRole('button', { name: /^Reorder/ })
    .map((button) => button.getAttribute('aria-label')!.slice(8));
const said = () =>
  [...document.querySelectorAll('[data-ui-sdk-announcer]')]
    .map((region) => region.textContent)
    .join('');

describe('ReorderableList', () => {
  it('is a named list, with a button in each item that says which keys move it', async () => {
    await list();
    expect(screen.getByRole('list', { name: 'Queue' })).toHaveAttribute(
      'data-slot',
      'reorderable-list',
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(handle('Tide')).toHaveAttribute('type', 'button');
    expect(handle('Tide')).toHaveAccessibleDescription(/^Press Space to pick up the item/);
  });

  it('moves an item with the keys and gives the app one new array at the drop, with focus on the handle', async () => {
    const { user, host, own } = await list();
    const before = host.songs();
    await user.tab();
    await user.keyboard(' {ArrowDown}{ArrowDown}');
    expect([shown(), own()]).toEqual([
      ['Maps', 'Bus', 'Tide'],
      ['Tide', 'Maps', 'Bus'],
    ]);
    expect(item('Tide')).toHaveAttribute('data-lifted');
    expect(handle('Tide')).toHaveFocus();
    await user.keyboard(' ');
    expect([shown(), own()]).toEqual([
      ['Maps', 'Bus', 'Tide'],
      ['Maps', 'Bus', 'Tide'],
    ]);
    expect(item('Tide')).not.toHaveAttribute('data-lifted');
    expect(handle('Tide')).toHaveFocus();
    expect(host.changes).toEqual(['Maps,Bus,Tide:move-key']);
    expect(host.songs()).not.toBe(before);
    expect(before.map(({ title }) => title)).toEqual(['Tide', 'Maps', 'Bus']);
  });

  // The browser takes the focus from an item that moves in the page, and ui-sdk gives it back in a
  // timer. A key that comes before that timer would go to the page.
  it('has the focus back on the handle in the render that moved its item, before any timer', async () => {
    const { fixture } = await list();
    const press = (key: string) => {
      handle('Tide').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      fixture.detectChanges();
    };
    handle('Tide').focus();
    for (const [key, order] of [
      [' ', ['Tide', 'Maps', 'Bus']],
      ['End', ['Maps', 'Bus', 'Tide']],
      ['Escape', ['Tide', 'Maps', 'Bus']],
    ] as const) {
      press(key);
      expect([key, shown(), document.activeElement]).toEqual([key, order, handle('Tide')]);
    }
    screen.getByRole('button', { name: 'Bus to top' }).focus();
    screen.getByRole('button', { name: 'Bus to top' }).click();
    fixture.detectChanges();
    expect([shown(), document.activeElement]).toEqual([['Bus', 'Tide', 'Maps'], screen.getByRole('button', { name: 'Bus to top' })]);
  });

  it('puts the item back on Escape, and on Tab, which moves on', async () => {
    const { user, host } = await list();
    await user.tab();
    await user.keyboard(' {End}');
    expect(shown()).toEqual(['Maps', 'Bus', 'Tide']);
    await user.keyboard('{Escape}');
    expect([shown(), document.activeElement]).toEqual([['Tide', 'Maps', 'Bus'], handle('Tide')]);
    await user.keyboard(' {End}');
    await user.tab();
    expect([shown(), document.activeElement]).toEqual([
      ['Tide', 'Maps', 'Bus'],
      screen.getByRole('button', { name: 'Tide to top' }),
    ]);
    // Here the control after the item in the moved order is in the item that goes back.
    handle('Bus').focus();
    await user.keyboard(' {ArrowUp}');
    await user.tab();
    expect([shown(), document.activeElement]).toEqual([
      ['Tide', 'Maps', 'Bus'],
      screen.getByRole('button', { name: 'Bus to top' }),
    ]);
    expect(host.changes).toEqual([]);
  });

  it.each([
    ['the page', () => document.body],
    ['a button', () => screen.getByRole('button', { name: 'After' })],
    ['another handle', () => handle('Bus')],
    ['its own handle', () => handle('Tide')],
  ])('puts an item that moves with the keys back on a press on %s', async (_on, target) => {
    const { user, host } = await list();
    await user.tab();
    await user.keyboard(' {ArrowDown}');
    expect(shown()).toEqual(['Maps', 'Tide', 'Bus']);
    // Safari gives focus to nothing here, and then no `focusin` tells of it.
    target().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    expect([shown(), item('Tide').hasAttribute('data-lifted'), host.changes]).toEqual([
      ['Tide', 'Maps', 'Bus'],
      false,
      [],
    ]);
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    handle('Tide').focus();
    await user.keyboard(' {ArrowDown} ');
    expect(host.changes).toEqual(['Maps,Tide,Bus:move-key']);
  });

  it.each([' ', '{Enter}'])('takes a key that stays down for one press: "%s"', async (key) => {
    const { user, host } = await list();
    const held = key === ' ' ? '{ >4/}' : '{Enter>4/}';
    await user.tab();
    await user.keyboard(held);
    expect(item('Tide')).toHaveAttribute('data-lifted');
    await user.keyboard('{ArrowDown}' + held);
    expect(item('Tide')).not.toHaveAttribute('data-lifted');
    expect([shown(), host.changes]).toEqual([
      ['Maps', 'Tide', 'Bus'],
      ['Maps,Tide,Bus:move-key'],
    ]);
  });

  it('moves with the arrow keys of its orientation only', async () => {
    const { user, host, fixture } = await list();
    await user.tab();
    await user.keyboard(' {ArrowRight}');
    expect(shown()).toEqual(['Tide', 'Maps', 'Bus']);
    await user.keyboard('{Escape}');
    host.orientation.set('horizontal');
    fixture.detectChanges();
    await user.keyboard(' {ArrowRight}');
    expect(shown()).toEqual(['Maps', 'Tide', 'Bus']);
    expect(screen.getByRole('list')).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('says each step with the label, in the words of the app when it has some', async () => {
    const { user, host, fixture } = await list();
    await user.tab();
    await user.keyboard(' ');
    await waitFor(() => expect(said()).toMatch(/Tide/));
    expect(said()).not.toMatch(/someone/);
    await user.keyboard('{Escape}');
    host.message.set(({ type, label, position, total }) => `${type} ${label} ${position}/${total}`);
    fixture.detectChanges();
    await user.keyboard(' ');
    await waitFor(() => expect(said()).toBe('grab Tide 1/3'));
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(said()).toBe('move Tide 2/3'));
  });

  it('puts the item back when the app refuses the order', async () => {
    const { user, host, own } = await list();
    host.refuse = true;
    await user.tab();
    await user.keyboard(' {ArrowDown} ');
    expect(host.changes).toEqual(['Maps,Tide,Bus:move-key']);
    expect([shown(), own()]).toEqual([
      ['Tide', 'Maps', 'Bus'],
      ['Tide', 'Maps', 'Bus'],
    ]);
  });

  it('moves an item from a button of the app', async () => {
    const { user, host, own } = await list();
    await user.click(screen.getByRole('button', { name: 'Bus to top' }));
    expect([shown(), own(), host.changes]).toEqual([
      ['Bus', 'Tide', 'Maps'],
      ['Bus', 'Tide', 'Maps'],
      ['Bus,Tide,Maps:imperative'],
    ]);
  });

  it('does not pick up a disabled item, and others move past it', async () => {
    const { user, host, fixture } = await list();
    host.songs.update((songs) => songs.map((song) => ({ ...song, locked: song.title === 'Maps' })));
    fixture.detectChanges();
    expect(handle('Maps')).toHaveAttribute('aria-disabled', 'true');
    handle('Maps').focus();
    await user.keyboard(' {ArrowDown}');
    expect([shown(), item('Maps').hasAttribute('data-lifted')]).toEqual([
      ['Tide', 'Maps', 'Bus'],
      false,
    ]);
    handle('Tide').focus();
    await user.keyboard(' {ArrowDown} ');
    expect(shown()).toEqual(['Maps', 'Tide', 'Bus']);
  });

  it('picks up nothing while the list is disabled', async () => {
    const { user, host, fixture } = await list();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(screen.getByRole('list')).toHaveAttribute('data-disabled');
    handle('Tide').focus();
    await user.keyboard(' {ArrowDown} ');
    expect([shown(), host.changes]).toEqual([['Tide', 'Maps', 'Bus'], []]);
  });

  it('puts an item back when the list is disabled while it is up, and lets no call move one', async () => {
    const { user, host, fixture } = await list();
    await user.tab();
    await user.keyboard(' {ArrowDown}');
    host.disabled.set(true);
    fixture.detectChanges();
    await waitFor(() => expect(shown()).toEqual(['Tide', 'Maps', 'Bus']));
    expect(item('Tide')).not.toHaveAttribute('data-lifted');
    await user.keyboard(' ');
    await user.click(screen.getByRole('button', { name: 'Bus to top' }));
    expect([shown(), host.changes]).toEqual([['Tide', 'Maps', 'Bus'], []]);
  });

  it('shows the dropped order for a second while the app waits to set it', async () => {
    // ui-sdk tells a developer that the app has not answered yet.
    const told = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('__UI_SDK_STRICT__', false);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const orders: string[][] = [];
      const order = signal(['a', 'b']);
      const { fixture } = await render(
        `<ol t0ReorderableList #list="t0ReorderableList" [order]="order()" (orderChange)="orders.push($event)">
          @for (key of list.items(); track key) {
            <li t0ReorderableItem [value]="key"><button t0ReorderableHandle [attr.aria-label]="'Reorder ' + key">=</button></li>
          }
        </ol>`,
        { imports, componentProperties: { order, orders } },
      );
      const press = (key: string) => {
        handle('a').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
      };
      handle('a').focus();
      [' ', 'ArrowDown', ' '].forEach(press);
      expect([shown(), orders]).toEqual([['b', 'a'], [['b', 'a']]]);
      vi.advanceTimersByTime(900);
      fixture.detectChanges();
      expect(shown()).toEqual(['b', 'a']);
      vi.advanceTimersByTime(200);
      fixture.detectChanges();
      expect(shown()).toEqual(['a', 'b']);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      told.mockRestore();
    }
  });

  it('takes items the app adds and removes, with one picked up too', async () => {
    const { user, host, fixture } = await list();
    await user.tab();
    await user.keyboard(' {ArrowDown}');
    host.songs.update((songs) => [
      ...songs.filter(({ title }) => title !== 'Bus'),
      { id: 4, title: 'Floor' },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(shown().sort()).toEqual(['Floor', 'Maps', 'Tide']);
    await user.keyboard('{Escape}');
    expect(shown()).toEqual(['Tide', 'Maps', 'Floor']);
  });

  it('keys strings by themselves and other items with `itemKey`', async () => {
    const user = userEvent.setup();
    const template = `
      <ol t0ReorderableList #list="t0ReorderableList" aria-label="Files" [(order)]="order" [itemKey]="itemKey">
        @for (file of list.items(); track file) {
          <li t0ReorderableItem [value]="itemKey(file)"><button t0ReorderableHandle [attr.aria-label]="'Reorder ' + itemKey(file)">=</button></li>
        }
      </ol>`;
    const itemKey = ({ path }: { path: string }) => path;
    await render(template, {
      imports,
      componentProperties: { order: [{ path: 'a' }, { path: 'b' }], itemKey },
    });
    await user.tab();
    await user.keyboard(' {ArrowDown} ');
    expect(shown()).toEqual(['b', 'a']);
  });

  it('says what to do about an item with no key', async () => {
    const bare = `<ol t0ReorderableList [order]="order"></ol>`;
    await expect(
      render(bare, { imports, componentProperties: { order: [{ path: 'a' }] } }),
    ).rejects.toThrow('Set `itemKey` for anything else.');
  });

  it('keeps a description the app writes on the handle', async () => {
    const template = `
      <ol t0ReorderableList #list="t0ReorderableList" [order]="['a']">
        <li t0ReorderableItem value="a"><button t0ReorderableHandle aria-label="Reorder a" aria-description="Leertaste hebt an">=</button></li>
      </ol>`;
    await render(template, { imports });
    expect(handle('a')).toHaveAccessibleDescription('Leertaste hebt an');
  });

  it('is open to an agent, which moves an item, and is told when one or the list is disabled', async () => {
    const { host, fixture, own } = await list();
    const entry = agent.snapshot().find((each) => each.component === 'reorderable-list');
    expect(entry).toMatchObject({ label: 'Queue', actions: expect.arrayContaining(['move']) });
    expect(JSON.stringify(entry)).toMatch(/Tide.*Maps.*Bus/);
    await agent.act({ steps: [{ ref: 'Queue', action: 'move', args: ['3', 0] }] });
    expect([own(), host.changes]).toEqual([
      ['Bus', 'Tide', 'Maps'],
      ['Bus,Tide,Maps:imperative:agent'],
    ]);
    const refused = async () =>
      JSON.stringify(
        await agent.act({ steps: [{ ref: 'Queue', action: 'move', args: ['3', 2] }] }),
      );
    host.songs.update((songs) => songs.map((song) => ({ ...song, locked: song.id === 3 })));
    fixture.detectChanges();
    expect(await refused()).toContain('This item is disabled');
    host.disabled.set(true);
    fixture.detectChanges();
    expect(await refused()).toContain('takes no move now');
    expect(own()).toEqual(['Bus', 'Tide', 'Maps']);
  });
});
