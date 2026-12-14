import { Component, PLATFORM_ID, signal, type WritableSignal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createTreeController } from '@ui-sdk/angular/tree';
import { JsonViewer } from './json-viewer';

const ORDER = { id: 7, customer: { name: 'Ada', address: { city: 'London' } }, items: ['a', 'b'], note: '' };

@Component({
  imports: [JsonViewer],
  template: `<div
    t0JsonViewer
    aria-label="Order"
    name="order"
    [value]="value()"
    [defaultExpandedDepth]="depth()"
    [pageSize]="pageSize()"
    [controller]="controller"
  ></div>`,
})
class Page {
  readonly value: WritableSignal<unknown> = signal(ORDER);
  readonly depth = signal(1);
  readonly pageSize = signal(100);
  readonly controller = createTreeController();
}

const open = async (set: { value?: unknown; depth?: number; pageSize?: number } = {}) => {
  const user = userEvent.setup();
  const { fixture } = await render(Page);
  const page = fixture.componentInstance;
  if ('value' in set) page.value.set(set.value);
  if (set.depth !== undefined) page.depth.set(set.depth);
  if (set.pageSize !== undefined) page.pageSize.set(set.pageSize);
  await fixture.whenStable();
  return { user, page, settle: () => fixture.whenStable() };
};
const labels = () => screen.getAllByRole('treeitem').map((element) => element.querySelector('[data-slot="tree-label"]')!.textContent!.trim());
const item = (path: string) => document.querySelector<HTMLElement>(`[role="treeitem"][data-path='${path}']`)!;
const row = (path: string) => item(path).querySelector<HTMLElement>(':scope > [data-slot="tree-label"]')!;
const copyButton = (path: string) => screen.queryByRole('button', { name: `Copy ${path}` });

describe('JsonViewer', () => {
  it('is a named tree with a row for each key, and takes its own name off the element around it', async () => {
    await open();
    const tree = screen.getByRole('tree', { name: 'Order' });
    expect(tree.parentElement).toHaveAttribute('data-slot', 'json-viewer');
    expect(tree.parentElement).not.toHaveAttribute('aria-label');
    expect(labels()).toEqual(['order: {id, customer, items, …}', 'id: 7', 'customer: {name, address}', 'items: [2 items]', 'note: ""']);
  });

  it('writes each type as JSON does, and marks it', async () => {
    const value = { text: 'a\n"b"', float: -0.5, big: 10n, yes: false, nothing: null, gone: undefined, run: () => 1, at: new Date(0), one: [1], none: [], empty: {} };
    await open({ value });
    expect(labels().slice(1)).toEqual([
      'text: "a\\n\\"b\\""',
      'float: -0.5',
      'big: 10',
      'yes: false',
      'nothing: null',
      'gone: undefined',
      'run: undefined',
      'at: "1970-01-01T00:00:00.000Z"',
      'one: [1 item]',
      'none: []',
      'empty: {}',
    ]);
    const types = Object.keys(value).map((key) => row(`order.${key}`).querySelector('[data-type]')!.getAttribute('data-type'));
    expect(types).toEqual(['string', 'number', 'number', 'boolean', 'null', 'undefined', 'undefined', 'string', 'array', 'array', 'object']);
    // An empty list has nothing to open.
    expect(item('order.none')).not.toHaveAttribute('aria-expanded');
    expect(item('order.one')).toHaveAttribute('aria-expanded', 'false');
  });

  it.each(['only text', 3, null])('shows a value that is no object, %s, in one row', async (value) => {
    await open({ value });
    expect(labels()).toEqual([`order: ${JSON.stringify(value)}`]);
  });

  it('opens as many levels as `defaultExpandedDepth` says, also in a value that arrives later', async () => {
    const { page, settle } = await open({ value: undefined, depth: 2 });
    expect(labels()).toEqual(['order: undefined']);
    page.value.set(ORDER);
    await settle();
    expect(labels()).toContain('name: "Ada"');
    expect(labels()).not.toContain('city: "London"');
    page.depth.set(0);
    await settle();
    expect(labels()).toEqual(['order: {id, customer, items, …}']);
  });

  it('keeps what a person opened and closed when the value is loaded again', async () => {
    const { user, page, settle } = await open();
    await user.click(row('order.customer'));
    expect(labels()).toContain('name: "Ada"');
    page.value.set({ ...ORDER, customer: { name: 'Grace', address: { city: 'New York' } } });
    await settle();
    expect(labels()).toContain('name: "Grace"');
    await user.click(row('order'));
    expect(labels()).toHaveLength(1);
    page.value.set({ ...ORDER });
    await settle();
    expect(labels()).toHaveLength(1);
  });

  it('opens and closes everything from a controller', async () => {
    const { page, settle } = await open();
    page.controller.expandAll();
    await vi.waitFor(() => expect(labels()).toContain('city: "London"'));
    page.controller.collapseAll();
    await settle();
    expect(labels()).toHaveLength(1);
    page.controller.expand('order');
    await settle();
    expect(labels()).toHaveLength(5);
  });

  it('copies a string as it is, an object as JSON, and another value as it reads', async () => {
    const { user } = await open();
    for (const [path, text] of [
      ['order.id', '7'],
      ['order.items', JSON.stringify(ORDER.items, null, 2)],
      ['order', JSON.stringify(ORDER, null, 2)],
    ] as const) {
      await user.hover(row(path));
      await user.click(copyButton(path)!);
      expect(await navigator.clipboard.readText()).toBe(text);
    }
    expect(item('order')).toHaveAttribute('aria-expanded', 'true');
    await user.click(row('order.customer'));
    await user.hover(row('order.customer.name'));
    await user.click(copyButton('order.customer.name')!);
    expect(await navigator.clipboard.readText()).toBe('Ada');
  });

  it('has a copy button on the row under the mouse and on the row with focus, and on no other', async () => {
    const { user } = await open();
    expect(screen.queryAllByRole('button')).toEqual([]);
    await user.hover(row('order.id'));
    await user.hover(row('order.items'));
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Copy order.items']);
    await user.unhover(row('order.items'));
    expect(screen.queryAllByRole('button')).toEqual([]);
    await user.tab();
    expect(copyButton('order')).toBeInTheDocument();
    // The name of the row is its text alone.
    expect(item('order')).toHaveAccessibleName('order: {id, customer, items, …}');
    await user.tab();
    expect(copyButton('order')).toHaveFocus();
    await user.tab();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });

  it('keeps the button when the window loses the focus and the person comes back to it', async () => {
    const { user, settle } = await open();
    await user.tab();
    await user.tab();
    copyButton('order')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(copyButton('order')).toHaveFocus();
  });

  it('gives no copy button to an empty string, and writes a large value as text only when the button is pressed', async () => {
    const write = vi.fn(() => ({ a: 1 }));
    const { user, settle } = await open({ value: { note: '', inner: { deep: { toJSON: write } } } });
    await user.hover(row('order.note'));
    expect(screen.queryAllByRole('button')).toEqual([]);
    const before = write.mock.calls.length;
    await user.hover(row('order.inner'));
    await settle();
    expect(copyButton('order.inner')).toBeInTheDocument();
    expect(write).toHaveBeenCalledTimes(before);
    await user.click(copyButton('order.inner')!);
    expect(write).toHaveBeenCalledTimes(before + 1);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ deep: { a: 1 } });
    // Its check stays, and goes with the value that was copied.
    expect(copyButton('order.inner')).toHaveAttribute('data-copied');
  });

  it('shows a value that holds itself with one row for the inner one, however deep it opens, and copies it so', async () => {
    const loop: Record<string, unknown> = { a: 1, list: [] };
    loop['self'] = loop;
    (loop['list'] as unknown[]).push(loop, loop['list']);
    const { user, page, settle } = await open({ value: loop, depth: Infinity });
    const all = ['order: {a, list, self}', 'a: 1', 'list: [2 items]', '0: [circular]', '1: [circular]', 'self: [circular]'];
    expect(labels()).toEqual(all);
    expect(item('order.self')).not.toHaveAttribute('aria-expanded');
    page.controller.collapseAll();
    await settle();
    page.controller.expandAll();
    await vi.waitFor(() => expect(labels()).toEqual(all));
    await user.hover(row('order'));
    await user.click(copyButton('order')!);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ a: 1, list: ['[circular]', '[circular]'], self: '[circular]' });
  });

  it('does not take two places of one value for a loop', async () => {
    const shared = { a: 1 };
    const { user } = await open({ value: { one: shared, two: shared }, depth: 2 });
    expect(labels()).toEqual(['order: {one, two}', 'one: {a}', 'a: 1', 'two: {a}', 'a: 1']);
    await user.hover(row('order'));
    await user.click(copyButton('order')!);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ one: { a: 1 }, two: { a: 1 } });
  });

  it('shows the places of a list that hold nothing', async () => {
    const value = [1, , 3]; // eslint-disable-line no-sparse-arrays
    await open({ value });
    expect(labels()).toEqual(['order: [3 items]', '0: 1', '1: undefined', '2: 3']);
  });

  it('copies an object that holds a bigint, with its digits as a text', async () => {
    const { user } = await open({ value: { id: 9007199254740993n, in: [1n] } });
    await user.hover(row('order'));
    await user.click(copyButton('order')!);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ id: '9007199254740993', in: ['1'] });
  });

  it.each([
    ['Caps Lock', { key: 'C', code: 'KeyC', ctrlKey: true }, true],
    ['a Cyrillic layout', { key: '\u0441', code: 'KeyC', ctrlKey: true }, true],
    ['Command', { key: 'c', code: 'KeyC', metaKey: true }, true],
    ['Shift, which is another shortcut', { key: 'C', code: 'KeyC', ctrlKey: true, shiftKey: true }, false],
    ['another key', { key: 'x', code: 'KeyX', ctrlKey: true }, false],
  ])('copies the row with focus with Ctrl+C: %s', async (_name, key, copies) => {
    const { user } = await open();
    await navigator.clipboard.writeText('before');
    await user.tab();
    await user.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(copyButton('order.id')).toBeInTheDocument());
    item('order.id').dispatchEvent(new KeyboardEvent('keydown', { ...key, bubbles: true, cancelable: true }));
    expect(await navigator.clipboard.readText()).toBe(copies ? '7' : 'before');
  });

  it('leaves what a person closed after "Expand all" closed when the row around it opens again', async () => {
    const { user, page, settle } = await open({ value: { a: { b: { c: { d: 1 } } } } });
    page.controller.expandAll();
    await vi.waitFor(() => expect(labels()).toContain('d: 1'));
    const rest = async () => {
      await settle();
      await new Promise((resolve) => setTimeout(resolve, 20));
      await settle();
    };
    await rest();
    await user.click(row('order.a.b.c'));
    await user.click(row('order.a'));
    await rest();
    await user.click(row('order.a'));
    await rest();
    expect(labels()).toEqual(['order: {a}', 'a: {b}', 'b: {c}', 'c: {d}']);
    // "Expand all" opens it again.
    page.controller.expandAll();
    await vi.waitFor(() => expect(labels()).toContain('d: 1'));
  });

  it('takes every text it writes from the app', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0JsonViewer name="body" pageSize="2" [value]="value" [copyLabel]="copy" copiedLabel="Kopiert" [itemsLabel]="items" [moreLabel]="more" [hiddenLabel]="hidden"></div>`,
      {
        imports: [JsonViewer],
        componentProperties: {
          value: ['x'.repeat(310), [1], 2],
          copy: (path: string) => `${path} kopieren`,
          items: (size: number) => `${size} Eintr\u00e4ge`,
          more: (next: number, rest: number) => `${next} von ${rest} zeigen`,
          hidden: (hidden: number) => `${hidden} weitere Zeichen`,
        },
      },
    );
    expect(labels()).toEqual(['body: [3 Eintr\u00e4ge]', `0: "${'x'.repeat(300)} … 10 weitere Zeichen`, '1: [1 Eintr\u00e4ge]', '1 von 1 zeigen']);
    await user.hover(row('body[1]'));
    await user.click(screen.getByRole('button', { name: 'body[1] kopieren' }));
    await vi.waitFor(() => expect(document.body.textContent).toContain('Kopiert'));
  });

  it('shows a page of a long list, and the next one on "Show more", with the focus on the first new row', async () => {
    const { user } = await open({ value: Array.from({ length: 7 }, (_, index) => index), pageSize: 3 });
    expect(labels().slice(1)).toEqual(['0: 0', '1: 1', '2: 2', 'Show 3 more of 4']);
    await user.click(screen.getByText(/^Show 3 more/));
    expect(labels().slice(1)).toEqual(['0: 0', '1: 1', '2: 2', '3: 3', '4: 4', '5: 5', 'Show 1 more of 1']);
    await vi.waitFor(() => expect(item('order[3]')).toHaveFocus());
    await user.keyboard('{End}{Enter}');
    expect(labels().at(-1)).toBe('6: 6');
    await vi.waitFor(() => expect(item('order[6]')).toHaveFocus());
  });

  it('reads no more of a long list than it shows', async () => {
    const read = vi.fn();
    const list = Array.from({ length: 500 }, (_, index) => ({ toJSON: () => (read(index), { index }) }));
    await open({ value: list, pageSize: 10, depth: 2 });
    expect(Math.max(...read.mock.calls.map(([index]) => index as number))).toBe(9);
    expect(screen.getAllByRole('treeitem')).toHaveLength(22);
  });

  it('cuts a long string until its row is pressed, and copies all of it', async () => {
    const text = 'x'.repeat(299) + '\u{1F600}' + 'y'.repeat(50);
    const { user } = await open({ value: { text } });
    expect(labels()[1]).toBe(`text: "${'x'.repeat(299)} … 51 more characters`);
    await user.hover(row('order.text'));
    await user.click(copyButton('order.text')!);
    expect(await navigator.clipboard.readText()).toBe(text);
    await user.click(row('order.text'));
    expect(labels()[1]).toBe(`text: "${text}"`);
  });

  it('tells keys apart that look like a path', async () => {
    await open({ value: { 'a.b': 1, a: { b: 2 }, 'a::more': 3, '0': 4 }, depth: 2 });
    expect([...document.querySelectorAll('[data-path]')].map((element) => element.getAttribute('data-path'))).toEqual([
      'order',
      'order["0"]',
      'order["a.b"]',
      'order.a',
      'order.a.b',
      'order["a::more"]',
    ]);
  });

  it('draws the open rows on the server', async () => {
    await render(Page, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(labels()).toHaveLength(5);
  });

  it('lets an agent find the tree by name and open a row', async () => {
    const agent = createAgent();
    await open();
    const entry = agent.snapshot().find((entry) => !entry.offPage && entry.component === 'tree')!;
    expect(entry.label).toBe('Order');
    const result = await agent.act({ steps: [{ ref: 'Order', action: 'expand', args: ['order.customer'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await vi.waitFor(() => expect(labels()).toContain('name: "Ada"'));
  });
});
