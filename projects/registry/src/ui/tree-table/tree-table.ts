import { Component, Directive, ElementRef, booleanAttribute, computed, inject, input, linkedSignal, output, type Signal } from '@angular/core';
import { LucideChevronRight, LucideLoaderCircle } from '@lucide/angular';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  createChange,
  createRovingFocus,
  createSelection,
  createTreeCollection,
  createTypeahead,
  definePrimitive,
  elements,
  idPart,
  isRTL,
  isTypeaheadKey,
  labelOf,
  matchesShortcut,
  type ChangeDetails,
  type TreeCollection,
  type TreeCollectionNode,
} from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { Presence, presenceList, type PresenceItem } from '@/lib/presence';
import { override } from '@/lib/utils';

/** What each row of the data has. Add the fields of your own rows to it. */
export interface TreeTableItem {
  /** Identifies the row. Unique in the table. */
  readonly value: string;
  /** The rows inside this one. An empty list is a branch with nothing in it, or one whose rows load when it opens. */
  readonly children?: readonly TreeTableItem[];
  /** Whether the row cannot be opened, selected or run. It still takes focus. */
  readonly disabled?: boolean;
}

export type TreeTableMode = 'none' | 'single' | 'multiple';
export type TreeTableExpandedChangeReason = 'item-press' | 'trigger-press' | 'list-navigation' | 'imperative';
export type TreeTableValueChangeReason = 'item-press' | 'list-navigation' | 'imperative';
/** What `(beforeExpandedChange)` emits: the rows about to be open, why, and `cancel()` to keep them as they are. */
export type TreeTableExpandedChange = ChangeDetails<TreeTableExpandedChangeReason> & { expanded: string[] };
/** What `(beforeValueChange)` emits: the rows about to be selected, why, and `cancel()` to keep the selection. */
export type TreeTableValueChange = ChangeDetails<TreeTableValueChangeReason> & { value: string[] };
/** What `(action)` emits: the row that was pressed, and the click or the key that did it. */
export interface TreeTableAction {
  value: string;
  event: Event;
}

export interface TreeTableRowState {
  /** The depth of the row, from 1. */
  level: number;
  /** Whether the row has rows inside it, or can load them. */
  branch: boolean;
  expanded: boolean;
  selected: boolean;
  disabled: boolean;
  loading: boolean;
}

interface TreeTableOptions {
  items?: readonly TreeTableItem[];
  expanded?: string[];
  defaultExpanded?: string[];
  mode?: TreeTableMode;
  value?: string[];
  defaultValue?: string[];
  expandOnPress?: boolean;
  onExpandedChange?: (expanded: string[], details: ChangeDetails<TreeTableExpandedChangeReason>) => void;
  onValueChange?: (value: string[], details: ChangeDetails<TreeTableValueChangeReason>) => void;
  onAction?: (value: string, event: Event) => void;
}

/** The rows of the data by their value, with the shape they have. */
interface Shape {
  readonly tree: TreeCollection;
  readonly items: ReadonlyMap<string, TreeTableItem>;
}

interface TreeTableStore {
  shape: Shape;
  expanded: string[];
  mode: TreeTableMode;
  value: string[];
  focused: string | null;
}

/** Where a row is in the data. */
interface Place {
  level: number;
  branch: boolean;
}

interface OfRow {
  value: string;
  loading?: boolean;
  /** Where it was last, for a row on its way out that the data no longer holds. */
  place?: Place;
}

const shapes = new WeakMap<readonly TreeTableItem[], Shape>();
const NO_ITEMS: readonly TreeTableItem[] = [];

function shapeOf(items: readonly TreeTableItem[] = NO_ITEMS): Shape {
  let shape = shapes.get(items);
  if (!shape) {
    const [nodes, byValue] = [[] as TreeCollectionNode[], new Map<string, TreeTableItem>()];
    const add = (list: readonly TreeTableItem[], parent: string | null) => {
      for (const item of list) {
        nodes.push({ key: item.value, parent, branch: !!item.children });
        byValue.set(item.value, item);
        if (item.children) add(item.children, item.value);
      }
    };
    add(items, null);
    shapes.set(items, (shape = { tree: createTreeCollection(nodes), items: byValue }));
  }
  return shape;
}

const visibleOf = ({ shape, expanded }: Pick<TreeTableStore, 'shape' | 'expanded'>) => shape.tree.visible(expanded);

const placeOf = ({ tree }: Shape, key: string): Place | undefined => (tree.has(key) ? { level: tree.level(key), branch: tree.isBranch(key) } : undefined);

const rowOf = ({ shape, expanded, value }: TreeTableStore, { value: key, loading, place }: OfRow): TreeTableRowState => {
  const { level, branch } = placeOf(shape, key) ?? place ?? { level: 1, branch: false };
  return {
    level,
    branch,
    expanded: branch && expanded.includes(key),
    selected: value.includes(key),
    disabled: !!shape.items.get(key)?.disabled,
    loading: !!loading,
  };
};

const rowAttrs = (state: TreeTableStore, props: OfRow) => {
  const { branch, expanded, selected, disabled, loading } = rowOf(state, props);
  return {
    'data-branch': branch ? '' : undefined,
    'data-expanded': expanded ? '' : undefined,
    'data-selected': selected ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
    'data-loading': loading ? '' : undefined,
  };
};

// A press on one of these is for the control, and not for the row it is in.
const CONTROLS = 'a[href], button, input, select, textarea, label, summary, [contenteditable], [tabindex]';
const onControl = (event: Event, row: HTMLElement) => {
  const control = (event.target as Element).closest(CONTROLS);
  return !!control && control !== row && row.contains(control);
};
/** How many rows Page Up and Page Down go. */
const PAGE = 10;

// ui-sdk has a tree and no tree grid, and the roles of its tree cannot be changed. This primitive has
// the keys of the WAI-ARIA tree grid whose rows take focus: one row is the tab stop, the arrows go
// along the rows that show, and the arrow that points into a row opens it.
export const treeTable = definePrimitive({
  name: 'tree-table',
  options: {
    items: 'value',
    expanded: 'list',
    defaultExpanded: 'list',
    mode: 'string',
    value: 'list',
    defaultValue: 'list',
    expandOnPress: 'boolean',
    onExpandedChange: 'callback',
    onValueChange: 'callback',
    onAction: 'callback',
  },
  controlled: ['expanded', 'value'],
  state: (options: TreeTableOptions): TreeTableStore => ({
    shape: shapeOf(options.items),
    expanded: options.expanded ?? options.defaultExpanded ?? [],
    mode: options.mode ?? 'none',
    value: options.value ?? options.defaultValue ?? [],
    focused: null,
  }),
  sync: (options) => ({
    ...(options.expanded === undefined ? {} : { expanded: options.expanded }),
    ...(options.value === undefined ? {} : { value: options.value }),
    shape: shapeOf(options.items),
    mode: options.mode ?? 'none',
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    const visible = () => visibleOf(store.get());
    const isBranch = (key: string) => rowOf(store.get(), { value: key }).branch;
    const isExpanded = (key: string) => rowOf(store.get(), { value: key }).expanded;
    const isDisabled = (key: string) => rowOf(store.get(), { value: key }).disabled;

    const roving = createRovingFocus<TreeTableStore, OfRow>(context, {
      slot: 'row',
      key: 'focused',
      // A row that is on its way out is still on the page.
      focusable: (row) => visible().includes(row.key),
      preferred: (row) => store.get().value.includes(row.key),
      claims: (state, row) => {
        const keys = visibleOf(state);
        return row.key === (keys.find((key) => state.value.includes(key)) ?? keys[0]);
      },
      move: (event, { from, items, rtl }) => {
        const at = items.findIndex((row) => row.key === from.key);
        const to = (index: number) => items[Math.min(Math.max(index, 0), items.length - 1)]?.key;
        const { tree } = store.get().shape;
        switch (event.key) {
          case 'ArrowDown':
            return to(at + 1);
          case 'ArrowUp':
            return to(at - 1);
          case 'PageDown':
            return to(at + PAGE);
          case 'PageUp':
            return to(at - PAGE);
          case 'Home':
            return to(0);
          case 'End':
            return to(items.length - 1);
          case rtl ? 'ArrowLeft' : 'ArrowRight':
            return (isExpanded(from.key) && tree.children(from.key)[0]) || from.key;
          case rtl ? 'ArrowRight' : 'ArrowLeft':
            return tree.parent(from.key) ?? from.key;
          default:
            return undefined;
        }
      },
    });
    const selection = createSelection(context, {
      key: 'value',
      set: (value, details) => change('value', value, details),
      order: visible,
      multiple: () => store.get().mode === 'multiple',
      selectable: (key) => !isDisabled(key),
    });
    const typeahead = createTypeahead();

    const cellOf = (row: HTMLElement) => row.querySelector('[data-slot="tree-table-toggle"]')?.closest<HTMLElement>('td, th') ?? row;
    const labelOfRow = (key: string) => {
      const row = context.element('row', key);
      return row ? labelOf(cellOf(row)) : '';
    };

    // A row that closes takes the rows inside it off the page. The focus they hold goes to the nearest
    // row around them that stays, also when the app closed it.
    let shown = visible();
    context.onDestroy(
      store.subscribe(() => {
        const was = shown;
        shown = visible();
        if (was === shown) return;
        const { shape, focused } = store.get();
        const rows = elements<OfRow>(context, 'row');
        const active = (rows[0]?.el.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
        const held = active && rows.find((row) => row.el.contains(active))?.key;
        const key = held ?? focused;
        if (!key || shown.includes(key) || !shape.tree.has(key)) return;
        const around = shape.tree.ancestors(key).reverse().find((ancestor) => shown.includes(ancestor));
        if (!around) return;
        if (held) roving.focus(around);
        else roving.remember(around);
      }),
    );

    const expand = (keys: readonly string[], why: { reason: TreeTableExpandedChangeReason; event?: Event }) => {
      const { expanded } = store.get();
      const closed = keys.filter((key) => isBranch(key) && !expanded.includes(key));
      return closed.length > 0 && change('expanded', [...expanded, ...closed], why);
    };
    const collapse = (key: string, why: { reason: TreeTableExpandedChangeReason; event?: Event }) =>
      isExpanded(key) && change('expanded', store.get().expanded.filter((other) => other !== key), why);
    const toggle = (key: string, why: { reason: TreeTableExpandedChangeReason; event?: Event }) => {
      if (isDisabled(key) || !isBranch(key)) return false;
      return isExpanded(key) ? collapse(key, why) : expand([key], why);
    };

    /** What a click on a row and Enter do. */
    const press = (key: string, event: MouseEvent | KeyboardEvent) => {
      if (isDisabled(key)) return;
      const { mode, focused } = store.get();
      const why = { reason: 'item-press' as const, event };
      if (mode === 'multiple' && 'button' in event && (event.shiftKey || event.metaKey || event.ctrlKey)) {
        if (event.shiftKey) selection.extend(key, { ...why, from: focused });
        else selection.toggle(key, why);
        roving.focus(key);
        return;
      }
      if (mode === 'multiple') selection.toggle(key, why);
      if (mode === 'single') selection.choose(key, why);
      if (context.options().expandOnPress ?? true) toggle(key, why);
      context.options().onAction?.(key, event);
    };

    const keydown = (event: KeyboardEvent, el: HTMLElement, key: string) => {
      // The keys of a control in a cell are its own.
      if (event.target !== el) return;
      const { mode, shape } = store.get();
      const multiple = mode === 'multiple';
      if (multiple && matchesShortcut(event, 'mod+a')) {
        event.preventDefault();
        return selection.toggleAll({ reason: 'list-navigation', event });
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const enter = event.key === 'Enter';
      const space = event.key === ' ' && !typeahead.active();
      if (enter || space) {
        event.preventDefault();
        if (event.repeat) return;
        if (enter || mode === 'none') return press(key, event);
        if (isDisabled(key)) return;
        const why = { reason: 'item-press' as const, event };
        return multiple && event.shiftKey ? selection.extend(key, { ...why, from: key }) : selection.toggle(key, why);
      }

      const why = { reason: 'list-navigation' as const, event };
      if (event.key === '*') {
        event.preventDefault();
        expand(shape.tree.children(shape.tree.parent(key)).filter((sibling) => !isDisabled(sibling)), why);
        return;
      }
      const rtl = isRTL(el);
      if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') && isBranch(key) && !isExpanded(key) && !isDisabled(key)) {
        event.preventDefault();
        expand([key], why);
        return;
      }
      if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') && isExpanded(key) && !isDisabled(key)) {
        event.preventDefault();
        collapse(key, why);
        return;
      }
      if (isTypeaheadKey(event)) {
        const keys = visible();
        const found = keys[typeahead(event.key, keys.map(labelOfRow), keys.indexOf(key))];
        event.preventDefault();
        if (found) roving.focus(found);
        return;
      }
      const moved = roving.keydown(event, el);
      if (!moved || !multiple) return;
      if (moved.shift) selection.extend(moved.key, { from: moved.from, ...why });
      else selection.setAnchor(moved.key);
    };

    const check = (key: string) => {
      const { tree } = store.get().shape;
      if (!tree.has(key)) throw new Error(`No row "${key}". The rows that show are: ${visible().join(', ')}.`);
      return key;
    };

    return {
      roving,
      toggle,
      press,
      keydown,
      click(event: MouseEvent, row: HTMLElement, key: string) {
        if (event.defaultPrevented) return;
        if (onControl(event, row)) return;
        // The press that ends a selection of text is not for the row. A click from code or from a screen
        // reader has no `detail` and ends none.
        const text = event.detail > 0 && row.ownerDocument.getSelection();
        if (text && !text.isCollapsed && row.contains(text.anchorNode)) return;
        press(key, event);
      },
      /** Opens a row. Returns whether it was closed and is open now. */
      expand: (value: string) => expand([check(value)], { reason: 'imperative' }),
      collapse: (value: string) => collapse(check(value), { reason: 'imperative' }),
      expandAll: () => expand(store.get().shape.tree.keys().filter((key) => !isDisabled(key)), { reason: 'imperative' }),
      collapseAll: () => store.get().expanded.length > 0 && change('expanded', [], { reason: 'imperative' }),
      setValue(value: string[]) {
        if (store.get().mode === 'none') throw new Error('The rows of this table cannot be selected.');
        if (value.length > 1 && store.get().mode === 'single') throw new Error('One row of this table can be selected at a time.');
        value.forEach(check);
        return change('value', value, { reason: 'imperative' });
      },
      rows: () => visible().map((value) => ({ value, label: labelOfRow(value) || value })),
    };
  },
  slots: (slot) => ({
    root: slot<object, { expanded: string[]; value: string[]; mode: TreeTableMode }>({
      role: 'treegrid',
      keys: { none: 'The rows handle them.' },
      state: ({ expanded, value, mode }) => ({ expanded, value, mode }),
      attrs: (state) => ({ 'aria-multiselectable': state.mode === 'multiple' ? 'true' : undefined }),
    }),
    row: slot<OfRow, TreeTableRowState>({
      props: { value: 'string', loading: 'boolean', place: 'value' },
      role: 'row',
      focus: 'roving',
      keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', '*', 'mod+a', 'typeahead'],
      state: (state, part) => rowOf(state, part.props),
      attrs: (state, part) => {
        const { tree } = state.shape;
        const { level, branch, expanded, selected, disabled, loading } = rowOf(state, part.props);
        const place = tree.has(part.key) ? tree.position(part.key) : undefined;
        return {
          ...rowAttrs(state, part.props),
          id: `${part.id}-${idPart(part.key)}`,
          tabindex: part.api.roving.tabIndex(state, part),
          'aria-level': String(level),
          'aria-posinset': place && String(place.index),
          'aria-setsize': place && String(place.size),
          'aria-expanded': branch ? String(expanded) : undefined,
          'aria-selected': state.mode === 'none' ? undefined : String(selected),
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-busy': loading ? 'true' : undefined,
        };
      },
      on: {
        keydown: (event, { el, api, key }) => void (el && api.keydown(event, el, key)),
        click: (event, { el, api, key }) => void (el && api.click(event, el, key)),
        // Shift with a press selects the rows up to this one, and the browser would select their text.
        mousedown: (event, { el, store }) => void (el && event.shiftKey && store.get().mode === 'multiple' && !onControl(event, el) && event.preventDefault()),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    // A cell of a tree grid is a `gridcell` with no role written.
    cell: slot({}),
    toggle: slot<OfRow, TreeTableRowState>({
      props: { value: 'string', loading: 'boolean', place: 'value' },
      state: (state, part) => rowOf(state, part.props),
      attrs: (state, part) => ({ ...rowAttrs(state, part.props), 'aria-hidden': 'true' }),
      on: {
        click: (event, { api, key }) => {
          // The row has the same press, which would close it again.
          event.preventDefault();
          api.toggle(key, { reason: 'trigger-press', event });
        },
      },
    }),
  }),
  agent: {
    actions: ['expand', 'collapse', 'expandAll', 'collapseAll', 'setValue'],
    items: (api) => api.rows(),
  },
});

interface RowOptions {
  disabled?: boolean;
  onPress?: () => void;
}

// An agent finds each row by its name, as a person does, and presses it. The table draws the element,
// and its slot has the same `data-slot`, so the two parts on it write nothing that differs.
export const treeTableRow = definePrimitive({
  name: 'tree-table-row',
  options: { disabled: 'boolean', onPress: 'callback' },
  state: ({ disabled }: RowOptions) => ({ disabled: !!disabled }),
  sync: ({ disabled }) => ({ disabled: !!disabled }),
  api: ({ options }) => ({ activate: () => options().onPress?.() }),
  slots: (slot) => ({ root: slot({}), label: slot({}) }),
  agent: { actions: ['activate'] },
});

/**
 * A table whose rows open to show the rows inside them. Give it the data as `items`, and draw a
 * `t0TreeTableRow` for each of its `rows()`.
 */
@Directive({
  selector: 'table[t0TreeTable]',
  exportAs: 't0TreeTable',
  host: { '[class]': 'classes()' },
})
export class TreeTable<T extends TreeTableItem = TreeTableItem> {
  /** The rows as data, each with a `value` and, when it opens, its `children`. Pass a new list when the data changes. */
  readonly items = input.required<readonly T[]>();
  /** The values of the open rows. */
  readonly expanded = input<string[]>();
  /** The rows that are open at first. */
  readonly defaultExpanded = input<string[]>();
  /** How many rows can be selected. */
  readonly mode = input<TreeTableMode>('none');
  /** The values of the selected rows. */
  readonly value = input<string[]>();
  readonly defaultValue = input<string[]>();
  /** Whether a press anywhere on a row opens and closes it. Its toggle always does. */
  readonly expandOnPress = input(true, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly expandedChange = output<string[]>();
  readonly beforeExpandedChange = output<TreeTableExpandedChange>();
  readonly valueChange = output<string[]>();
  readonly beforeValueChange = output<TreeTableValueChange>();
  /** A row was pressed, or Enter was pressed on it, such as to open what it stands for. */
  readonly action = output<TreeTableAction>();

  readonly handle = usePrimitive(treeTable, () => ({
    items: this.items(),
    expanded: this.expanded(),
    defaultExpanded: this.defaultExpanded(),
    mode: this.mode(),
    value: this.value(),
    defaultValue: this.defaultValue(),
    expandOnPress: this.expandOnPress(),
    onExpandedChange: (expanded, details) => {
      this.beforeExpandedChange.emit({ ...details, expanded });
      if (!details.canceled) this.expandedChange.emit(expanded);
    },
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
    onAction: (value, event) => this.action.emit({ value, event }),
  }));
  /** `expanded`, `value` and `mode`. */
  readonly state = usePart(this.handle, 'root').state;

  readonly #shown = computed(() => {
    const shape = shapeOf(this.items());
    return shape.tree.visible(this.state().expanded).map((value) => shape.items.get(value) as T);
  });
  /** The rows to draw: the ones that show, and the ones that are on their way out. */
  readonly rows: Signal<readonly PresenceItem<T>[]> = presenceList(this.#shown, (item) => item.value);

  protected readonly classes = computed(() => override('cn-table [--tree-table-indent:--spacing(5)]', this.userClass()));

  /** @internal */
  placeOf(value: string): Place | undefined {
    return placeOf(shapeOf(this.items()), value);
  }

  /** Opens every row that has rows inside it, but a disabled one. */
  expandAll(): void {
    this.handle.api.expandAll();
  }

  collapseAll(): void {
    this.handle.api.collapseAll();
  }
}

// Nothing is drawn with `before:` or `after:` here. In a row of a table each of them is one more
// cell, which moves the others or adds a column.
@Directive({
  selector: 'tr[t0TreeTableRow]',
  exportAs: 't0TreeTableRow',
  hostDirectives: [{ directive: Presence, inputs: ['t0Presence: present', 'presenceEnter'], outputs: ['exited'] }],
  host: { '[style.--tree-table-level]': 'state().level', '[class]': 'classes()' },
})
export class TreeTableRow {
  /** The `value` of the item this row shows. */
  readonly value = input.required<string>();
  /** Whether the rows inside this one are loading. Its toggle shows a spinner. */
  readonly loading = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly table = inject(TreeTable);
  // A row that the data drops keeps its indent and its toggle until it is gone.
  readonly #place = linkedSignal<Place | undefined, Place | undefined>({
    source: () => this.table.placeOf(this.value()),
    computation: (place, before) => place ?? before?.value,
  });
  /** @internal */
  readonly props = computed(() => ({ value: this.value(), loading: this.loading(), place: this.#place() }));
  /** `level`, `branch`, `expanded`, `selected`, `disabled` and `loading`. */
  readonly state = usePart(this.table.handle, 'row', this.props).state;

  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly row = usePrimitive(treeTableRow, () => ({ disabled: this.state().disabled, onPress: () => this.#element.click() }));
  protected readonly root = usePart(this.row, 'root');

  protected readonly classes = computed(() =>
    override(
      'cn-tree-table-row group/tree-table-row motion-presence motion-fade motion-morph outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid data-branch:cursor-default data-disabled:opacity-50',
      this.userClass(),
    ),
  );
}

// A row of a table has the height of its cells and cannot be made lower than them. So each cell folds
// what is in it, with its space above and below, and the row goes along. The line below a row is drawn
// over the cells, because a border would keep a closed row a pixel high. What is in a cell stays in the
// middle of it while it folds, so a row that opens shows its text and not an empty strip. The outer
// element cuts it off and not the inner one: on the way a browser makes the track lower than the grid,
// by the same part again, and what the track cut would leave the rest of the row empty.
@Component({
  selector: 'td[t0TreeTableCell]',
  exportAs: 't0TreeTableCell',
  host: { '[class]': 'classes()' },
  template: `
    <div
      class="motion-morph grid grid-rows-[1fr] content-center overflow-y-clip group-data-ending-style/tree-table-row:grid-rows-[0fr] group-data-starting-style/tree-table-row:grid-rows-[0fr]"
    >
      <div class="grid min-h-0 content-center">
        <div class="py-(--tree-table-cell-y)"><ng-content /></div>
      </div>
    </div>
  `,
})
export class TreeTableCell {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // The first cell is what an agent calls the row. The whole row would hold the names of its buttons too.
  protected readonly label = usePart(inject(TreeTableRow).row, 'label');
  readonly state = usePart(inject(TreeTable).handle, 'cell').state;

  protected readonly classes = computed(() =>
    override(
      'cn-tree-table-cell relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b after:border-border group-last/tree-table-row:after:hidden',
      this.userClass(),
    ),
  );
}

// It is hidden from a screen reader, which hears from the row that it opens. In a row with nothing
// inside, it is an empty place that keeps the text in line with the rows beside it.
@Component({
  selector: '[t0TreeTableToggle]',
  exportAs: 't0TreeTableToggle',
  imports: [LucideChevronRight, LucideLoaderCircle],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content>
      @if (state().loading) {
        <svg lucideLoaderCircle class="motion-spin" />
      } @else {
        <svg lucideChevronRight />
      }
    </ng-content>
  `,
})
export class TreeTableToggle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly row = inject(TreeTableRow);
  readonly state = usePart(this.row.table.handle, 'toggle', this.row.props).state;

  protected readonly classes = computed(() =>
    override(
      'relative ms-[calc((var(--tree-table-level)-1)*var(--tree-table-indent))] me-1.5 inline-flex h-lh w-4 items-center justify-center align-top text-muted-foreground motion-morph not-[[data-branch],[data-loading]]:invisible after:absolute after:-inset-1.5 rtl:rotate-180 data-expanded:rotate-90 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
      this.userClass(),
    ),
  );
}
