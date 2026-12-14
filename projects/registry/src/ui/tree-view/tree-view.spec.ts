import { Component, signal } from '@angular/core';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createTreeController, type TreeAction, type TreeExpandedChange, type TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems } from './tree-view';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems];
const row = (name: string) => `<span t0TreeItemLabel><span t0TreeItemIndicator></span><span>${name}</span></span>`;
const files = (attributes = '', inside = '') => `
  <div t0Tree aria-label="Files" ${attributes}>
    ${inside}
    <div t0TreeItem value="src">
      ${row('src')}
      <div t0TreeGroup>
        <div t0TreeItem value="app">${row('app.ts')}</div>
        <div t0TreeItem value="main">${row('main.ts')}</div>
      </div>
    </div>
    <div t0TreeItem value="readme">${row('README.md')}</div>
  </div>`;

const item = (name: string) => screen.getByRole('treeitem', { name });
const names = () => screen.getAllByRole('treeitem').map((element) => element.querySelector('[data-slot="tree-label"]')!.textContent!.trim());
const label = (name: string) => item(name).querySelector<HTMLElement>('[data-slot="tree-label"]')!;
const part = (name: string, slot: string) => label(name).querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((element) => element.textContent!.trim());

/** A promise the test settles. */
const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => ([resolve, reject] = [yes, no]));
  return { promise, resolve, reject };
};

const ITEMS: TreeItemData[] = [
  {
    value: 'content',
    label: 'Content',
    children: [
      { value: 'read', label: 'Read' },
      { value: 'write', label: 'Write', children: [{ value: 'draft', label: 'Draft' }, { value: 'publish', label: 'Publish' }] },
    ],
  },
  { value: 'billing', label: 'Billing', disabled: true },
];

describe('Tree', () => {
  it('renders a named tree whose closed group is hidden, and gives a row of a leaf an empty indicator', async () => {
    await render(files(), { imports });
    expect(screen.getByRole('tree', { name: 'Files' })).toHaveAttribute('data-slot', 'tree');
    expect(names()).toEqual(['src', 'README.md']);
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
    expect(item('README.md')).not.toHaveAttribute('aria-expanded');
    expect(part('src', 'tree-indicator')).toHaveAttribute('data-branch');
    expect(part('README.md', 'tree-indicator')).not.toHaveAttribute('data-branch');
    expect(part('README.md', 'tree-indicator')).toHaveAttribute('aria-hidden', 'true');
  });

  it('opens a branch and selects it with one press on its row, and opens it alone with a press on its indicator', async () => {
    const user = userEvent.setup();
    const values: (string | null)[] = [];
    await render(files('(valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(part('src', 'tree-indicator'));
    expect(names()).toEqual(['src', 'app.ts', 'main.ts', 'README.md']);
    expect(values).toEqual([]);
    await user.click(label('src'));
    expect(names()).toEqual(['src', 'README.md']);
    expect(values).toEqual(['src']);
    expect(item('src')).toHaveAttribute('aria-selected', 'true');
  });

  it('moves, opens and closes with the keys of a tree', async () => {
    const user = userEvent.setup();
    await render(files(), { imports });
    await user.tab();
    expect(item('src')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(item('src')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(item('main.ts')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(item('main.ts')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(item('src')).toHaveFocus();
    expect(names()).toEqual(['src', 'README.md']);
    await user.keyboard('r');
    expect(item('README.md')).toHaveFocus();
  });

  it('binds its value and its open branches, and a canceled change stays out', async () => {
    const user = userEvent.setup();
    const value = signal<string | null>('app');
    const expanded = signal<string[]>(['src']);
    let refuse = false;
    await render(files('[(value)]="value" [(expanded)]="expanded" (beforeExpandedChange)="before($event)"'), {
      imports,
      componentProperties: { value, expanded, before: (change: TreeExpandedChange) => refuse && change.cancel() },
    });
    await user.click(label('main.ts'));
    expect(value()).toBe('main');
    refuse = true;
    await user.click(part('src', 'tree-indicator'));
    expect(expanded()).toEqual(['src']);
    refuse = false;
    await user.click(part('src', 'tree-indicator'));
    expect(expanded()).toEqual([]);
  });

  it('keeps a disabled item as it is', async () => {
    const user = userEvent.setup();
    const actions: string[] = [];
    await render(`<div t0Tree aria-label="Rights" [items]="items" (action)="actions.push($event.value)"><div t0TreeItems></div></div>`, {
      imports,
      componentProperties: { items: ITEMS, actions },
    });
    await user.click(item('Billing'));
    item('Billing').focus();
    await user.keyboard('{Enter}');
    expect(item('Billing')).toHaveAttribute('aria-disabled', 'true');
    expect(label('Billing')).toHaveAttribute('data-disabled');
    expect(item('Billing')).not.toHaveAttribute('aria-selected', 'true');
    expect(actions).toEqual([]);
  });

  it('gives every group the mark of the lines with `lines`', async () => {
    const { container } = await render(
      `${files('lines defaultExpanded="src"')}<div t0Tree lines aria-label="Data" [items]="items" [defaultExpanded]="['content']"><div t0TreeItems></div></div><div t0Tree aria-label="Plain" [items]="items" [defaultExpanded]="['content']"><div t0TreeItems></div></div>`,
      { imports, componentProperties: { items: ITEMS } },
    );
    const marks = [...container.querySelectorAll('[data-slot="tree-group"]')].map((group) => group.hasAttribute('data-lines'));
    expect(marks).toEqual([true, true, false]);
  });
});

describe('TreeItemCheckbox', () => {
  const tree = `<div t0Tree aria-label="Rights" checkable mode="none" [items]="items" [(checked)]="checked" [defaultExpanded]="['content', 'write']"><div t0TreeItems></div></div>`;
  /** The marks that are drawn. The others are wiped out. */
  const marks = (name: string) =>
    [...part(name, 'tree-checkbox').querySelectorAll('svg:not([data-unchecked])')].map((icon) => /lucide-(minus|check)/.exec(icon.getAttribute('class')!)![1]);

  it('checks a branch with everything in it, and shows a dash while some of it is checked', async () => {
    const user = userEvent.setup();
    const checked = signal<string[]>([]);
    await render(tree, { imports, componentProperties: { items: ITEMS, checked } });
    await user.click(part('Write', 'tree-checkbox'));
    expect(checked()).toEqual(['draft', 'publish']);
    expect(item('Content')).toHaveAttribute('aria-checked', 'mixed');
    expect(part('Content', 'tree-checkbox')).toHaveAttribute('data-indeterminate');
    expect(marks('Content')).toEqual(['minus']);
    expect(marks('Draft')).toEqual(['check']);
    item('Read').focus();
    await user.keyboard(' ');
    expect(item('Content')).toHaveAttribute('aria-checked', 'true');
    expect(marks('Content')).toEqual(['check']);
  });

  // ui-sdk gives no mark a state to start from, so a mark that is new in the page would be there at once.
  it('keeps both marks in the page, so one is drawn out while the other is drawn in', async () => {
    const checked = signal<string[]>(['draft']);
    const { fixture } = await render(tree, { imports, componentProperties: { items: ITEMS, checked } });
    const icons = () => [...part('Write', 'tree-checkbox').querySelectorAll('svg')];
    const first = icons();
    expect(marks('Write')).toEqual(['minus']);
    for (const [next, mark] of [
      [['draft', 'publish'], ['check']],
      [[], []],
      [['publish'], ['minus']],
    ] as const) {
      checked.set([...next]);
      await fixture.whenStable();
      expect(marks('Write')).toEqual(mark);
      expect(icons()).toEqual(first);
    }
  });
});

describe('TreeItems', () => {
  it('draws paths as folders and files, and has a closed branch in the page only once it opens', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<div t0Tree aria-label="Files" [paths]="['src/app/app.ts', 'src/main.ts', 'b.md', 'empty/']"><div t0TreeItems></div></div>`, { imports });
    expect(names()).toEqual(['src', 'empty', 'b.md']);
    expect(container.querySelectorAll('[data-slot="tree-group"]')).toHaveLength(0);
    await user.click(label('src'));
    expect(names()).toEqual(['src', 'app', 'main.ts', 'empty', 'b.md']);
    expect(item('main.ts')).toHaveAttribute('aria-level', '2');
    await user.click(label('empty'));
    expect(item('empty')).toHaveAttribute('aria-expanded', 'true');
  });

  it('draws the content of one template at every depth, with the item and its state', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Tree aria-label="Rights" [items]="items" [defaultExpanded]="['content', 'write']">
        <div t0TreeItems><ng-template let-item let-state="state"><b>{{ item.label }}{{ state.expanded ? ' open' : '' }}{{ state.selected ? ' chosen' : '' }}</b></ng-template></div>
      </div>`,
      { imports, componentProperties: { items: ITEMS } },
    );
    expect(names()).toEqual(['Content open', 'Read', 'Write open', 'Draft', 'Publish', 'Billing']);
    await user.click(item('Draft').querySelector('b')!);
    expect(names()[3]).toBe('Draft chosen');
  });

  it('draws an item with `href` as a link, and marks the current one', async () => {
    const user = userEvent.setup();
    const actions: string[] = [];
    const act = (action: TreeAction) => {
      action.event?.preventDefault();
      actions.push(action.value);
    };
    const items: TreeItemData[] = [{ value: 'guide', label: 'Guide', children: [{ value: 'forms', label: 'Forms', href: '#forms' }] }];
    const { fixture } = await render(`<div t0Tree aria-label="Docs" mode="none" [items]="items" current="forms" (action)="act($event)"><span t0TreeHighlight></span><div t0TreeItems></div></div>`, {
      imports,
      componentProperties: { items, act },
    });
    expect(label('Forms').tagName).toBe('A');
    expect(label('Forms')).toHaveAttribute('href', '#forms');
    expect(label('Guide').tagName).toBe('SPAN');
    expect(item('Forms')).toHaveAttribute('aria-current', 'page');
    fixture.detectChanges();
    expect(targets()).toEqual(['Forms']);
    await user.click(label('Forms'));
    expect(actions).toEqual(['forms']);
  });

  // Enter clicks the link of a row, and the browser opens the page of a click nobody prevented.
  it.each([
    ['an item', { disabled: true }, ''],
    ['the tree', {}, 'disabled'],
  ])('opens no page on Enter in a disabled row: %s', async (_what, own, attributes) => {
    const user = userEvent.setup();
    const opened: string[] = [];
    const items: TreeItemData[] = [{ value: 'forms', label: 'Forms', href: '#forms', ...own }];
    const { container } = await render(
      `<div t0Tree aria-label="Data" mode="none" ${attributes} [items]="items"><div t0TreeItems></div></div>
       <div t0Tree aria-label="Hand" mode="none" ${attributes}>
         <div t0TreeItem value="own" ${'disabled' in own ? 'disabled' : ''}><a t0TreeItemLabel href="#own">Own</a></div>
         ${attributes ? '' : '<div t0TreeItem value="on"><a t0TreeItemLabel href="#on">On</a></div>'}
       </div>`,
      { imports, componentProperties: { items } },
    );
    container.addEventListener('click', (event) => {
      const link = (event.target as Element).closest('a[href]');
      if (link && !event.defaultPrevented) opened.push(link.getAttribute('href')!);
      event.preventDefault();
    });
    expect(label('Forms')).not.toHaveAttribute('href');
    for (const name of ['Forms', 'Own', ...(attributes ? [] : ['On'])]) {
      item(name).focus();
      await user.keyboard('{Enter}');
    }
    expect(opened).toEqual(attributes ? [] : ['#on']);
  });

  it('follows a `routerLink` on a label written by hand with the router, and not in a disabled row', async () => {
    @Component({ template: '' })
    class Empty {}
    const user = userEvent.setup();
    const { fixture } = await render(
      `<div t0Tree aria-label="Guide" mode="none">
        @for (page of ['one', 'two', 'off']; track page) {
          <div t0TreeItem [value]="page" [disabled]="page === 'off'"><a t0TreeItemLabel [routerLink]="page === 'off' ? null : '/' + page">{{ page }}</a></div>
        }
      </div>`,
      { imports: [...imports, RouterLink], providers: [provideRouter([{ path: '**', component: Empty }])] },
    );
    const router = fixture.debugElement.injector.get(Router);
    await user.click(label('one'));
    await vi.waitFor(() => expect(router.url).toBe('/one'));
    item('two').focus();
    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(router.url).toBe('/two'));
    item('off').focus();
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(router.url).toBe('/two');
  });

  it('loads the children of an empty branch when it opens, and tries again after a failure', async () => {
    const user = userEvent.setup();
    const items = signal<TreeItemData[]>([{ value: 'users', label: 'users', children: [] }]);
    const calls: ReturnType<typeof deferred>[] = [];
    const load = () => {
      calls.push(deferred());
      return calls.at(-1)!.promise;
    };
       const { fixture } = await render(`<div t0Tree aria-label="Tables" [items]="items()" [loadChildren]="load"><div t0TreeItems></div></div>`, {
      imports,
      componentProperties: { items, load },
    });
    const icon = () => part('users', 'tree-indicator').querySelector('svg')!;
    await user.click(label('users'));
    expect(item('users')).toHaveAttribute('aria-busy', 'true');
    expect(icon()).toHaveClass('lucide-loader-circle');
    calls[0]!.reject(new Error('offline'));
    await vi.waitFor(() => expect(label('users')).toHaveAttribute('data-failed'));
    await fixture.whenStable();
    expect(icon()).toHaveClass('lucide-rotate-cw');
    await user.click(label('users'));
    items.set([{ value: 'users', label: 'users', children: [{ value: 'id', label: 'id' }] }]);
    await fixture.whenStable();
    calls[1]!.resolve();
    await vi.waitFor(() => expect(names()).toEqual(['users', 'id']));
    expect(icon()).toHaveClass('lucide-chevron-right');
  });

  it('shows a spinner in the row whose action still runs', async () => {
    const user = userEvent.setup();
    const { promise, resolve } = deferred();
    await render(`<div t0Tree aria-label="Files" [paths]="['a.ts']" (action)="$event.waitUntil(promise)"><div t0TreeItems></div></div>`, {
      imports,
      componentProperties: { promise },
    });
    await user.click(label('a.ts'));
    expect(part('a.ts', 'tree-indicator')).toHaveAttribute('data-pending');
    expect(part('a.ts', 'tree-indicator').querySelector('svg')).toHaveClass('lucide-loader-circle');
    resolve();
    await vi.waitFor(() => expect(part('a.ts', 'tree-indicator')).not.toHaveAttribute('data-pending'));
  });

  it('follows a controller into a closed branch', async () => {
    const controller = createTreeController();
       const { fixture } = await render(`<div t0Tree aria-label="Rights" [items]="items" [controller]="controller"><div t0TreeItems></div></div>`, {
      imports,
      componentProperties: { items: ITEMS, controller },
    });
    controller.reveal('publish');
    await fixture.whenStable();
    await vi.waitFor(() => expect(item('Publish')).toHaveFocus());
    controller.collapseAll();
    await fixture.whenStable();
    await vi.waitFor(() => expect(names()).toEqual(['Content', 'Billing']));
    expect(item('Content')).toHaveFocus();
  });
});

describe('TreeHighlight', () => {
  const highlight = '<span t0TreeHighlight></span>';

  it('is behind the selected row, which then drops its own background', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(files(`[defaultExpanded]="['src']" defaultValue="app"`, highlight), { imports });
    // The rows are read again once the open group is at rest. A ResizeObserver asks for that, and jsdom has none.
    fixture.detectChanges();
    const tree = screen.getByRole('tree');
    expect(tree).toHaveAttribute('data-highlight');
    expect(document.querySelector('[data-slot="tree-highlight"]')).toHaveAttribute('aria-hidden', 'true');
    expect(targets()).toEqual(['app.ts']);
    await user.click(label('README.md'));
    expect(targets()).toEqual(['README.md']);
  });

  it('is off without the part', async () => {
    await render(files('defaultValue="readme"'), { imports });
    expect(screen.getByRole('tree')).not.toHaveAttribute('data-highlight');
    expect(targets()).toEqual([]);
  });

  it('leaves the rows their own background with `mode="multiple"`', async () => {
    await render(files(`mode="multiple" [defaultValue]="['src', 'readme']"`, highlight), { imports });
    expect(screen.getByRole('tree')).not.toHaveAttribute('data-highlight');
    expect(targets()).toEqual([]);
  });
});

describe('agent', () => {
  it('finds the tree by its name, reads its items, opens a branch and selects an item', async () => {
    await render(files(), { imports });
    const tree = entries().find((entry) => entry.label === 'Files')!;
    expect(tree).toMatchObject({ component: 'tree', value: null, expanded: [] });
    expect((tree['items'] as { label: string }[]).map(({ label }) => label)).toEqual(['src', 'app.ts', 'main.ts', 'README.md']);
    expect(await agent.act({ steps: [{ ref: 'Files', action: 'expand', args: ['src'] }] })).toMatchObject({ ok: true });
    expect(names()).toEqual(['src', 'app.ts', 'main.ts', 'README.md']);
    expect(await agent.act({ steps: [{ ref: 'Files', action: 'setValue', args: ['main.ts'] }] })).toMatchObject({ ok: true });
    expect(item('main.ts')).toHaveAttribute('aria-selected', 'true');
  });
});
