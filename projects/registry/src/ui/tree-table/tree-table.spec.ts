import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { agentEntries, checkAgentReady, probeBridge } from '../../../testing/agent';
import {
  TreeTable,
  TreeTableCell,
  TreeTableRow,
  TreeTableToggle,
  type TreeTableItem,
  type TreeTableMode,
} from './tree-table';

interface FileRow extends TreeTableItem {
  name: string;
  size: string;
  children?: readonly FileRow[];
}

const file = (value: string, size = '1 KB'): FileRow => ({ value, name: value, size });
const FILES: readonly FileRow[] = [
  { ...file('src', '3 KB'), children: [{ ...file('app', '2 KB'), children: [file('main'), file('routes')] }, file('styles')] },
  { ...file('docs'), children: [file('guide')] },
  { ...file('locked'), disabled: true, children: [file('secret')] },
  file('readme'),
];

@Component({
  imports: [Button, Checkbox, TableBody, TableHead, TableHeader, TableRow, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div [dir]="dir()">
      <table
        t0TreeTable
        #table="t0TreeTable"
        aria-label="Files"
        [items]="items()"
        [mode]="mode()"
        [(expanded)]="expanded"
        [(value)]="value"
        [expandOnPress]="expandOnPress()"
        (action)="log.push($event.value)"
      >
        <thead t0TableHeader>
          <tr t0TableRow><th t0TableHead>Name</th><th t0TableHead>Size</th><th t0TableHead>Keep</th></tr>
        </thead>
        <tbody t0TableBody>
          @for (row of table.rows(); track row.item.value) {
            <tr
              t0TreeTableRow
              [value]="row.item.value"
              [loading]="loading() === row.item.value"
              [present]="row.present"
              [presenceEnter]="row.added"
              (exited)="row.done()"
            >
              <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
              <td t0TreeTableCell class="text-end">{{ row.item.size }}</td>
              <td t0TreeTableCell><button t0Checkbox [attr.aria-label]="'Keep ' + row.item.name"></button></td>
            </tr>
          }
        </tbody>
      </table>
      <button t0Button (click)="table.expandAll()">Open all</button>
      <button t0Button (click)="table.collapseAll()">Close all</button>
    </div>
  `,
})
class Host {
  readonly items = signal(FILES);
  readonly mode = signal<TreeTableMode>('none');
  readonly expanded = signal<string[]>(['src']);
  readonly value = signal<string[]>([]);
  readonly expandOnPress = signal(true);
  readonly loading = signal('');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly log: string[] = [];
}

const rowsOn = () => [...document.querySelectorAll<HTMLElement>('[data-slot="tree-table-row"]')];
const nameOf = (row: Element) => row.querySelector('td')!.textContent!.trim();
const names = () => rowsOn().filter((row) => !row.inert).map(nameOf);
const row = (name: string) => rowsOn().find((other) => nameOf(other) === name)!;
const toggle = (name: string) => row(name).querySelector<HTMLElement>('[data-slot="tree-table-toggle"]')!;
const cell = (name: string) => row(name).querySelectorAll('td')[1]!;
const focused = () => document.activeElement && nameOf(document.activeElement);

async function setup(set: Partial<{ [Key in keyof Host]: unknown }> = {}) {
  const user = userEvent.setup();
  const { fixture } = await render(Host);
  const host = fixture.componentInstance;
  for (const [key, value] of Object.entries(set)) (host[key as 'loading'] as { set(value: unknown): void }).set(value);
  await fixture.whenStable();
  return { user, host, fixture };
}
/** Two arrow keys, Enter and so on, from the first row. */
async function keysFrom(user: ReturnType<typeof userEvent.setup>, name: string, keys: string) {
  row(name).focus();
  await user.keyboard(keys);
}

describe('TreeTable', () => {
  it('says what it is: a tree grid with rows that have a level, a place and cells', async () => {
    await setup();
    const table = screen.getByRole('treegrid', { name: 'Files' });
    expect(table.tagName).toBe('TABLE');
    expect(table.hasAttribute('aria-multiselectable')).toBe(false);
    const said = (name: string) => ['aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded', 'aria-disabled'].map((attribute) => row(name).getAttribute(attribute));
    expect(names()).toEqual(['src', 'app', 'styles', 'docs', 'locked', 'readme']);
    expect(said('src')).toEqual(['1', '1', '4', 'true', null]);
    expect(said('app')).toEqual(['2', '1', '2', 'false', null]);
    expect(said('styles')).toEqual(['2', '2', '2', null, null]);
    expect(said('locked')).toEqual(['1', '3', '4', 'false', 'true']);
    expect(row('src').querySelectorAll(':scope > td:not([role])')).toHaveLength(3);
    expect(toggle('src').getAttribute('aria-hidden')).toBe('true');
  });

  it('opens and closes a row with a press on it, and runs the action', async () => {
    const { user, host } = await setup();
    await user.click(cell('docs'));
    expect(names()).toEqual(['src', 'app', 'styles', 'docs', 'guide', 'locked', 'readme']);
    await user.click(cell('src'));
    expect(names()).toEqual(['src', 'docs', 'guide', 'locked', 'readme']);
    await user.click(cell('readme'));
    expect(host.log).toEqual(['docs', 'src', 'readme']);
    expect(host.value()).toEqual([]);
  });

  it('leaves opening to the toggle with expandOnPress off', async () => {
    const { user, host } = await setup({ expandOnPress: false });
    await user.click(cell('docs'));
    expect(host.expanded()).toEqual(['src']);
    expect(host.log).toEqual(['docs']);
    await user.click(toggle('docs'));
    expect(host.expanded()).toEqual(['src', 'docs']);
    expect(host.log).toEqual(['docs']);
  });

  it('keeps a press and the keys of a control in a cell for the control', async () => {
    const { user, host } = await setup({ mode: 'multiple' });
    const box = screen.getByRole('checkbox', { name: 'Keep docs' });
    await user.click(box);
    expect(box.getAttribute('aria-checked')).toBe('true');
    await user.keyboard('{ArrowDown}{ArrowRight} ');
    expect(document.activeElement).toBe(box);
    expect(box.getAttribute('aria-checked')).toBe('false');
    expect([host.expanded(), host.value(), host.log]).toEqual([['src'], [], []]);
  });

  it('does nothing on the press that ends a selection of text, and takes a click from code', async () => {
    const { user, host } = await setup();
    const click = (detail: number) => cell('docs').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
    getSelection()!.selectAllChildren(cell('docs'));
    click(1);
    expect(host.expanded()).toEqual(['src']);
    // A screen reader and an agent have no pointer that could have selected the text.
    click(0);
    expect(host.expanded()).toEqual(['src', 'docs']);
    getSelection()!.removeAllRanges();
    await user.click(cell('docs'));
    expect(host.expanded()).toEqual(['src']);
  });

  it('keeps Shift with a press from selecting the text of the rows, and leaves it to a control in a cell', async () => {
    await setup({ mode: 'multiple' });
    const prevented = (target: Element) => !target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, shiftKey: true }));
    expect(prevented(cell('docs'))).toBe(true);
    expect(prevented(screen.getByRole('checkbox', { name: 'Keep docs' }))).toBe(false);
  });

  it('keeps the indent and the toggle of a row that the data drops, until it is gone', async () => {
    const { host, fixture } = await setup();
    host.expanded.set(['src', 'app']);
    await fixture.whenStable();
    const leaving = row('app');
    const look = () => ['aria-level', 'data-branch', 'data-expanded'].map((name) => leaving.getAttribute(name)).concat(leaving.style.getPropertyValue('--tree-table-level'));
    expect(look()).toEqual(['2', '', '', '2']);
    host.items.set(FILES.map((item) => (item.value === 'src' ? { ...item, children: item.children!.slice(1) } : item)));
    fixture.detectChanges();
    expect(look()).toEqual(['2', '', '', '2']);
  });

  it('is one tab stop, which is the row that had focus last', async () => {
    const { user } = await setup();
    const stops = () => rowsOn().filter((other) => other.tabIndex === 0).map(nameOf);
    expect(stops()).toEqual(['src']);
    await user.tab();
    expect(focused()).toBe('src');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(focused()).toBe('styles');
    expect(stops()).toEqual(['styles']);
  });

  it.each([
    ['{ArrowDown}', 'app'],
    ['{ArrowUp}', 'src'],
    ['{End}', 'readme'],
    ['{End}{Home}', 'src'],
    ['{PageDown}', 'readme'],
    ['{End}{PageUp}', 'src'],
    ['{ArrowRight}', 'app'],
    ['{ArrowRight}{ArrowLeft}', 'src'],
    ['{End}{ArrowRight}{ArrowLeft}', 'readme'],
    ['r', 'readme'],
    ['lo', 'locked'],
    ['{Alt>}{ArrowDown}{/Alt}', 'src'],
    ['{Control>}{End}{/Control}', 'src'],
  ])('goes from the first row with %s to %s', async (keys, to) => {
    const { user, host } = await setup();
    await keysFrom(user, 'src', keys);
    expect(focused()).toBe(to);
    expect(host.expanded()).toEqual(['src']);
  });

  it('opens with Right, closes with Left, and goes to the row around it with Left again', async () => {
    const { user, host } = await setup();
    await keysFrom(user, 'app', '{ArrowRight}');
    expect([host.expanded(), focused()]).toEqual([['src', 'app'], 'app']);
    await user.keyboard('{ArrowRight}{ArrowLeft}{ArrowLeft}');
    expect([host.expanded(), focused()]).toEqual([['src'], 'app']);
    await user.keyboard('{ArrowLeft}');
    expect([host.expanded(), focused()]).toEqual([['src'], 'src']);
  });

  it('swaps Left and Right in right-to-left text', async () => {
    const { user, host } = await setup({ dir: 'rtl' });
    await keysFrom(user, 'app', '{ArrowLeft}');
    expect(host.expanded()).toEqual(['src', 'app']);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect([host.expanded(), focused()]).toEqual([['src'], 'src']);
  });

  it('opens the rows beside the one in focus with *, but not a disabled one', async () => {
    const { user, host } = await setup({ expanded: [] });
    await keysFrom(user, 'readme', '*');
    expect(host.expanded()).toEqual(['src', 'docs']);
  });

  it('presses the row with Enter and Space, once while the key stays down', async () => {
    const { user, host } = await setup();
    await keysFrom(user, 'docs', '{Enter}');
    expect([host.expanded(), host.log]).toEqual([['src', 'docs'], ['docs']]);
    await user.keyboard(' ');
    expect(host.expanded()).toEqual(['src']);
    await user.keyboard('{Enter>3/}');
    expect(host.expanded()).toEqual(['src', 'docs']);
  });

  it('keeps a disabled row closed and unselected, and gives it focus', async () => {
    const { user, host } = await setup({ mode: 'multiple' });
    await user.click(cell('locked'));
    await user.click(toggle('locked'));
    await keysFrom(user, 'locked', '{ArrowRight}{Enter} ');
    expect(focused()).toBe('locked');
    expect([host.expanded(), host.value(), host.log]).toEqual([['src'], [], []]);
  });

  it('selects one row', async () => {
    const { user, host } = await setup({ mode: 'single' });
    expect(row('src').getAttribute('aria-selected')).toBe('false');
    await user.click(cell('readme'));
    await user.click(cell('readme'));
    expect(host.value()).toEqual(['readme']);
    expect(row('readme').getAttribute('aria-selected')).toBe('true');
    expect(row('readme').hasAttribute('data-selected')).toBe(true);
    await keysFrom(user, 'docs', ' ');
    expect([host.value(), host.expanded()]).toEqual([['docs'], ['src']]);
    await user.keyboard(' ');
    expect(host.value()).toEqual([]);
  });

  it('selects several rows with a press, Space, Shift and select all', async () => {
    const { user, host } = await setup({ mode: 'multiple', expandOnPress: false });
    expect(screen.getByRole('treegrid').getAttribute('aria-multiselectable')).toBe('true');
    await user.click(cell('app'));
    await user.click(cell('docs'));
    expect(host.value()).toEqual(['app', 'docs']);
    await user.click(cell('docs'));
    await user.keyboard('{Shift>}');
    await user.click(cell('readme'));
    await user.keyboard('{/Shift}');
    expect(host.value()).toEqual(['app', 'docs', 'readme']);
    expect(host.log).toEqual(['app', 'docs', 'docs']);
    host.value.set([]);
    await keysFrom(user, 'src', '{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(host.value()).toEqual(['src', 'app', 'styles']);
    await user.keyboard('{Control>}a{/Control}');
    expect(host.value()).toEqual(['src', 'app', 'styles', 'docs', 'readme']);
  });

  it('moves the focus to the row around it when the app closes the one it is in', async () => {
    const { host, fixture } = await setup({ expanded: ['src', 'app'] });
    row('routes').focus();
    host.expanded.set([]);
    await fixture.whenStable();
    expect(focused()).toBe('src');
    expect(names()).toEqual(['src', 'docs', 'locked', 'readme']);
  });

  it('opens every row but a disabled one, and closes them', async () => {
    const { user, host } = await setup();
    await user.click(screen.getByText('Open all'));
    expect(host.expanded()).toEqual(['src', 'app', 'docs']);
    await user.click(screen.getByText('Close all'));
    expect(host.expanded()).toEqual([]);
  });

  it('shows a spinner in a row whose rows are loading, and the rows once they are there', async () => {
    const { host, fixture } = await setup({ items: [{ ...file('src'), children: [] }], loading: 'src' });
    expect(row('src').getAttribute('aria-busy')).toBe('true');
    expect(toggle('src').querySelector('.lucide-loader-circle')).toBeTruthy();
    host.items.set([{ ...file('src'), children: [file('app')] }]);
    host.loading.set('');
    await fixture.whenStable();
    expect(names()).toEqual(['src', 'app']);
    expect(row('src').hasAttribute('aria-busy')).toBe(false);
    expect(toggle('src').querySelector('.lucide-chevron-right')).toBeTruthy();
  });

  it('asks before it opens a row or selects one', async () => {
    const { fixture } = await render(
      `<table t0TreeTable #table="t0TreeTable" aria-label="Files" mode="single" [items]="items"
        (beforeExpandedChange)="log.push($event.reason + ' ' + $event.expanded); $event.cancel()"
        (beforeValueChange)="log.push($event.reason + ' ' + $event.value); $event.cancel()"
      ><tbody>@for (row of table.rows(); track row.item.value) {
        <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" (exited)="row.done()"><td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td></tr>
      }</tbody></table>`,
      { imports: [TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle], componentProperties: { items: FILES, log: [] as string[] } as object },
    );
    const user = userEvent.setup();
    await user.click(row('docs').querySelector('td')!);
    expect((fixture.componentInstance as unknown as { log: string[] }).log).toEqual(['item-press docs', 'item-press docs']);
    expect(names()).toEqual(['src', 'docs', 'locked', 'readme']);
  });

  const bridge = probeBridge();

  it('lets an agent read the rows and open them', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, 'tree-table');
      expect(result.failures.join('\n')).toBe('');

      const table = () => agentEntries(bridge.agent).find(({ component }) => component === 'tree-table')!;
      expect(table()).toMatchObject({ label: 'Files', expanded: ['src'], items: ['src', 'app', 'styles', 'docs', 'locked', 'readme'].map((value) => ({ value, label: value })) });
      const act = (ref: string, action: string, ...args: unknown[]) => bridge.agent.act({ steps: [{ ref, action, args }] });
      expect(await act(table().ref, 'expand', 'docs')).toMatchObject({ ok: true });
      expect(fixture.componentInstance.expanded()).toEqual(['src', 'docs']);
      expect(await act(table().ref, 'collapse', 'nowhere')).toMatchObject({ ok: false, error: { message: expect.stringContaining('No row "nowhere"') } });
      expect(await act(table().ref, 'setValue', ['docs'])).toMatchObject({ ok: false, error: { message: expect.stringContaining('cannot be selected') } });
      // A row has the name of its first cell, and not the names of the controls in the others.
      const entry = agentEntries(bridge.agent).find(({ component, label }) => component === 'tree-table-row' && label === 'readme')!;
      expect([...document.querySelectorAll('td')].every((cell) => cell.dataset['slot'] === 'tree-table-cell')).toBe(true);
      expect(await act(entry.ref, 'activate')).toMatchObject({ ok: true });
      expect(fixture.componentInstance.log).toEqual(['readme']);
    } finally {
      fixture.destroy();
    }
  });
});
