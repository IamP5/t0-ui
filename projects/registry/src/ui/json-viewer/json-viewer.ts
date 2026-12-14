import {
  ChangeDetectorRef,
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { TreeGroup as TreeGroupPrimitive, type TreeAction, type TreeController, type TreeExpandedChange } from '@ui-sdk/angular/tree';
import { matchesShortcut } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { CopyButton } from '@/components/ui/copy-button/copy-button';
import { Tree, TreeItem, TreeItemIndicator, TreeItemLabel } from '@/components/ui/tree-view/tree-view';
import { pressOnce } from '@/lib/press';
import { override } from '@/lib/utils';

export type JsonType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | 'undefined';

interface JsonNode {
  /** Where the value is, such as `root.users[0].name`. It is the `value` of the tree item. */
  readonly path: string;
  readonly key: string | number;
  readonly value: unknown;
  readonly type: JsonType;
  /** How many items or keys there are to open. */
  readonly size: number;
  /** The object or the list that holds it. */
  readonly parent?: JsonNode | undefined;
  /** Whether it is one of the values that hold it. It has no end, so it does not open. */
  readonly circular?: boolean;
}

/** A longer string shows this many characters until its row is pressed. */
const STRING_LIMIT = 300;
/** Stands for a value inside itself, in its row and in what is copied. */
const CIRCULAR = '[circular]';
/** An object shows its first keys, which tells the items of a list apart from other lists. */
const KEYS_SHOWN = 3;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
/** Ends the `value` of the row that shows more. No path ends so: such a key is written in brackets. */
const MORE = '::more';

function nodeOf(path: string, key: string | number, given: unknown, parent?: JsonNode): JsonNode {
  // A date and the like show what JSON.stringify writes for them.
  const toJson = (given as { toJSON?: unknown } | null | undefined)?.toJSON;
  const value: unknown = typeof toJson === 'function' ? toJson.call(given) : given;
  const leaf = (type: JsonType): JsonNode => ({ path, key, value, type, size: 0, parent });
  if (value === null) return leaf('null');
  if (typeof value === 'object') {
    const type = Array.isArray(value) ? 'array' : 'object';
    for (let holder = parent; holder; holder = holder.parent) if (holder.value === value) return { ...leaf(type), circular: true };
    return { ...leaf(type), size: Array.isArray(value) ? value.length : Object.keys(value).length };
  }
  const type = typeof value;
  if (type === 'string' || type === 'boolean' || type === 'number') return leaf(type);
  if (type === 'bigint') return leaf('number');
  // JSON has no functions and no symbols.
  return { ...leaf('undefined'), value: undefined };
}

/** The first `limit` children. The rest are not read, so a long list costs no more than a short one. */
function childrenOf(node: JsonNode, limit: number): JsonNode[] {
  const { path, value, type, size } = node;
  // Not `map` on the list itself, which leaves out the places that hold nothing.
  if (type === 'array') return Array.from({ length: Math.min(limit, size) }, (_, index) => nodeOf(`${path}[${index}]`, index, (value as unknown[])[index], node));
  const object = value as Record<string, unknown>;
  return Object.keys(object)
    .slice(0, limit)
    .map((key) => nodeOf(IDENTIFIER.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`, key, object[key], node));
}

/**
 * A string is copied without its quotes, and an object or a list indented. A bigint inside one is copied
 * as its digits in a text and a value inside itself as `[circular]`, because JSON has neither.
 */
function copyText(value: unknown): string {
  if (typeof value !== 'object' || value === null) return String(value);
  const holders: unknown[] = [];
  const write = function (this: unknown, _key: string, inner: unknown): unknown {
    if (typeof inner === 'bigint') return String(inner);
    if (typeof inner !== 'object' || inner === null) return inner;
    while (holders.length && holders.at(-1) !== this) holders.pop();
    if (holders.includes(inner)) return CIRCULAR;
    holders.push(inner);
    return inner;
  };
  return JSON.stringify(value, write, 2);
}

const MUTED = 'text-muted-foreground';

/** The rows of one object or list. `t0JsonViewer` draws it, and it is no use on its own. */
// The copy button is beside the label and not in it, because the label is the name of the row. Only the
// row under the mouse and the row with focus have one, so Tab goes from a row to its button and then on.
@Component({
  selector: '[t0JsonViewerRows]',
  imports: [CopyButton, TreeGroupPrimitive, TreeItem, TreeItemIndicator, TreeItemLabel, forwardRef(() => JsonViewerRows)],
  template: `
    @for (node of nodes(); track node.path) {
      <div t0TreeItem class="relative" [attr.data-path]="node.path" [value]="node.path" [branch]="node.size > 0">
        <span t0TreeItemLabel [class]="labelClasses">
          <span t0TreeItemIndicator class="h-lh rtl:not-data-expanded:rotate-0"></span>
          <!-- A branch keeps to one line. What its summary cuts off is in the rows below it. -->
          <code class="min-w-0 flex-1" [class.truncate]="node.size" [class.wrap-anywhere]="!node.size" [class.select-text]="!node.size">
            <span [class]="keyClasses(node.key)">{{ node.key }}</span><span [class]="mutedClasses">:</span>&ngsp;
            <span [attr.data-type]="node.type" [class]="valueClasses(node.type)">{{ textOf(node) }}</span>
            @if (hiddenIn(node); as hidden) {
              <span [class]="mutedClasses"> … {{ viewer.hiddenLabel()(hidden) }}</span>
            }
          </code>
        </span>
        @if (viewer.active() === node.path || viewer.hovered() === node.path) {
          <!-- An empty string has nothing to copy. -->
          @if (node.value !== '') {
            <button
              t0CopyButton
              variant="ghost"
              size="icon-xs"
              class="absolute end-1 top-4 -translate-y-1/2"
              [value]="viewer.copied(node)"
              [copiedLabel]="viewer.copiedLabel()"
              [aria-label]="viewer.copyLabel()(node.path)"
              (click)="$event.stopPropagation()"
            ></button>
          }
        }
        @if (node.size) {
          <div *uiTreeGroup [class]="groupClasses"><div t0JsonViewerRows class="contents" [of]="node"></div></div>
        }
      </div>
    }
    @if (rest(); as rest) {
      <div t0TreeItem [value]="of()!.path + more">
        <span t0TreeItemLabel [class]="labelClasses">
          <span t0TreeItemIndicator class="h-lh"></span>
          <span>{{ viewer.moreLabel()(next(), rest) }}</span>
        </span>
      </div>
    }
  `,
})
export class JsonViewerRows {
  /** The object or the list whose children it draws. Without one it draws the whole value. */
  readonly of = input<JsonNode>();

  protected readonly viewer = inject(JsonViewer);
  readonly #changes = inject(ChangeDetectorRef);
  protected readonly mutedClasses = MUTED;
  protected readonly keyClasses = (key: string | number) => (typeof key === 'number' ? MUTED : '');
  // The quotes, the brackets and the words say the type too, so nobody needs the color to read it.
  protected readonly valueClasses = (type: JsonType) =>
    type === 'string'
      ? 'text-[color:color-mix(in_oklab,var(--chart-4),var(--foreground)_20%)] dark:text-chart-1'
      : type === 'number' || type === 'boolean'
        ? 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)]'
        : MUTED;
  protected readonly more = MORE;
  // One line is 8 high in every style, so the copy button is in the middle of the first one.
  protected readonly labelClasses =
    'min-h-8 items-start py-[calc((--spacing(8)-1lh)/2)] pe-9 not-data-highlight-target:has-[+button:hover]:bg-accent/50 has-[+button:hover]:text-accent-foreground';

  // The classes of `t0TreeGroup` with its lines. `*uiTreeGroup` draws the children of open rows alone.
  protected readonly groupClasses =
    'relative flex flex-col motion-collapse motion-fade [--motion-collapse-height:var(--tree-group-height)] before:absolute before:inset-y-0 before:start-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent)+--spacing(2))] before:-z-20 before:w-px before:bg-border';

  protected readonly nodes = computed(() => {
    const node = this.of();
    return node ? childrenOf(node, this.viewer.limitOf(node.path)) : [this.viewer.root()];
  });
  protected readonly rest = computed(() => Math.max(0, (this.of()?.size ?? 1) - this.nodes().length));
  protected readonly next = computed(() => Math.min(this.rest(), this.viewer.pageSize()));

  constructor() {
    // Before the copy button sees the press, which it answers with the text it holds.
    const write = (event: Event) => {
      const path = (event.target as Element).closest('[t0CopyButton]') && this.viewer.pathAt(event);
      const node = path ? this.nodes().find((node) => node.path === path) : undefined;
      if (!node) return;
      this.viewer.write(node);
      this.#changes.detectChanges();
    };
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener('click', write, { capture: true });
  }

  protected textOf({ path, value, type, size, circular }: JsonNode): string {
    if (circular) return CIRCULAR;
    if (type === 'array') return size ? `[${this.viewer.itemsLabel()(size)}]` : '[]';
    if (type === 'object') return `{${Object.keys(value as object).slice(0, KEYS_SHOWN).join(', ')}${size > KEYS_SHOWN ? ', …' : ''}}`;
    if (type !== 'string') return String(value);
    const text = value as string;
    if (text.length <= STRING_LIMIT || this.viewer.unfolded().has(path)) return JSON.stringify(text);
    // Half of a pair of surrogates is no character.
    return JSON.stringify(text.slice(0, STRING_LIMIT).replace(/[\uD800-\uDBFF]$/, '')).slice(0, -1);
  }

  protected hiddenIn({ path, value, type }: JsonNode): number {
    return type === 'string' && !this.viewer.unfolded().has(path) ? Math.max(0, (value as string).length - STRING_LIMIT) : 0;
  }
}

/** Draws a JSON value as a tree: a row for each key and each item, with its type in a color. */
@Component({
  selector: '[t0JsonViewer]',
  exportAs: 't0JsonViewer',
  imports: [JsonViewerRows, Tree],
  host: {
    'data-slot': 'json-viewer',
    '[attr.aria-label]': 'null',
    '[class]': 'classes()',
  },
  // JSON reads from left to right in every language.
  template: `
    <div
      t0Tree
      dir="ltr"
      mode="none"
      [attr.aria-label]="label()"
      [expanded]="expanded()"
      [controller]="controller()"
      (beforeExpandedChange)="change($event)"
      (action)="press($event)"
      (focusin)="active.set(pathAt($event))"
      (focusout)="leave($event)"
      (pointerover)="hovered.set(pathAt($event))"
      (pointerleave)="hovered.set(null)"
    >
      <div t0JsonViewerRows class="contents"></div>
    </div>
  `,
})
export class JsonViewer {
  /** The value to show: what `JSON.parse` returns, or anything `JSON.stringify` takes. */
  readonly value = input.required<unknown>();
  /** Names the whole value, in its row and at the start of each path. */
  readonly name = input('root');
  /** How many levels are open at first. `0` shows one closed row. */
  readonly defaultExpandedDepth = input(1, { transform: numberAttribute });
  /** How many children of one object or list show at first, and how many each press on "Show more" adds. */
  readonly pageSize = input(100, { transform: (size: unknown) => Math.max(1, numberAttribute(size, 100)) });
  /** Opens and closes rows from elsewhere. Create one with `createTreeController()` of ui-sdk. */
  readonly controller = input<TreeController>();
  /** Names the tree for a screen reader. */
  readonly label = input('JSON', { alias: 'aria-label' });
  /** Names the copy button of a row. It gets the path of the row. */
  readonly copyLabel = input((path: string): string => `Copy ${path}`);
  /** What a screen reader hears once a value is copied. */
  readonly copiedLabel = input('Copied');
  /** The text of the row that shows more. It gets how many it shows and how many are left. */
  readonly moreLabel = input((next: number, rest: number): string => `Show ${next} more of ${rest}`);
  /** Says how many items a list has. */
  readonly itemsLabel = input((size: number): string => (size === 1 ? '1 item' : `${size} items`));
  /** Says how many characters of a long text do not show. */
  readonly hiddenLabel = input((hidden: number): string => `${hidden} more characters`);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The path of the row with focus, or with the focus on its copy button. */
  readonly active = signal<string | null>(null);
  readonly hovered = signal<string | null>(null);
  readonly root = computed(() => nodeOf(this.name(), this.name(), this.value()));

  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  /** What the person opened and closed. It outlives a new `value`, as a response that is loaded again. */
  readonly #toggled = signal<ReadonlyMap<string, boolean>>(new Map());
  /** Set while the rows come that a press has just brought. */
  #opening = false;
  /** The last value copied, as text. */
  readonly #copied = signal<{ readonly path: string; readonly value: unknown; readonly text: string } | undefined>(undefined);
  /** How many children show, where it is more than a page. */
  readonly #limits = signal<ReadonlyMap<string, number>>(new Map());
  /** The long strings that show in full. */
  readonly unfolded = signal<ReadonlySet<string>>(new Set());

  protected readonly classes = computed(() => override('w-full min-w-0', this.userClass()));

  /** The branches that are open before anyone presses one. */
  readonly #atFirst = computed(() => {
    const paths = new Set<string>();
    const walk = (node: JsonNode, depth: number): void => {
      if (!node.size || depth <= 0) return;
      paths.add(node.path);
      for (const child of childrenOf(node, this.limitOf(node.path))) walk(child, depth - 1);
    };
    walk(this.root(), this.defaultExpandedDepth());
    return paths;
  });

  protected readonly expanded = computed(() => {
    const paths = new Set(this.#atFirst());
    for (const [path, open] of this.#toggled()) {
      if (open) paths.add(path);
      else paths.delete(path);
    }
    return [...paths];
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Before the tree sees the key.
    host.addEventListener('keydown', (event) => this.#beforeKey(event), { capture: true });
  }

  limitOf(path: string): number {
    return this.#limits().get(path) ?? this.pageSize();
  }

  /** The text that the copy button of a row holds: none until it is pressed, because a large value takes long to write. */
  copied({ path, value }: JsonNode): string {
    const copied = this.#copied();
    return copied?.path === path && Object.is(copied.value, value) ? copied.text : '';
  }

  /** Called by the row whose copy button is pressed, just before the button reads its text. */
  write({ path, value }: JsonNode): void {
    this.#copied.set({ path, value, text: copyText(value) });
  }

  protected change({ value: next, reason, event }: TreeExpandedChange): void {
    const before = new Set(this.expanded());
    const after = new Set(next);
    // After "Expand all" the tree opens every branch that comes, also one that a person closed and that
    // comes back with the row around it.
    const again = this.#opening ? new Set([...this.#toggled()].flatMap(([path, open]) => (open ? [] : [path]))) : undefined;
    const opened = [...after].filter((path) => !before.has(path) && !again?.has(path));
    this.#toggled.update((toggled) => {
      const changed = new Map(toggled);
      for (const path of opened) changed.set(path, true);
      for (const path of before) if (!after.has(path)) changed.set(path, false);
      return changed;
    });
    // With Alt a press opens all that is in the row, also what was closed.
    if (!opened.length || reason === 'imperative' || (event as KeyboardEvent | undefined)?.altKey) return;
    this.#opening = true;
    afterNextRender(() => setTimeout(() => (this.#opening = false)), { injector: this.#injector });
  }

  protected press({ value: path, event }: TreeAction): void {
    if (!path.endsWith(MORE)) {
      if (this.#selects(event)) return;
      this.unfolded.update((unfolded) => new Set(unfolded).add(path));
      return;
    }
    const parent = path.slice(0, -MORE.length);
    this.#limits.update((limits) => new Map(limits).set(parent, this.limitOf(parent) + this.pageSize()));
    // The first new row comes where the pressed one was, and takes its focus.
    const last = (event?.target as Element | undefined)?.closest('[role="treeitem"]')?.previousElementSibling;
    afterNextRender(() => (last?.nextElementSibling as HTMLElement | null | undefined)?.focus(), { injector: this.#injector });
  }

  /** Whether the click is the end of a drag that selected a part of the text. */
  #selects(event: Event | undefined): boolean {
    if (event?.type !== 'click' || !(event as MouseEvent).detail) return false;
    const selection = this.#document.getSelection();
    return !!selection && !selection.isCollapsed && !!(event.target as Element).closest('[role="treeitem"]')?.contains(selection.anchorNode);
  }

  #beforeKey(event: KeyboardEvent): void {
    // A key that stays down would go on to press the row that the focus moves to.
    pressOnce(event);
    // Enter on the copy button is no press of its row, which would open or close.
    const onButton = (event.target as Element).closest('button');
    if (onButton && (event.key === 'Enter' || event.key === ' ')) event.stopPropagation();

    if (!matchesShortcut(event, 'meta+c control+c')) return;
    if (this.#document.getSelection()?.toString()) return;
    const button = (event.target as Element).closest('[role="treeitem"]')?.querySelector<HTMLElement>(':scope > button');
    button?.click();
  }

  /** The path of the row an event comes from. A row that shows more holds no value. */
  pathAt(event: Event): string | null {
    return (event.target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset['path'] ?? null;
  }

  protected leave(event: FocusEvent): void {
    const tree = event.currentTarget as Element;
    // Without a `relatedTarget` the window may have lost the focus, which then comes back to the same place.
    if (tree.contains(event.relatedTarget as Node | null) || tree.contains(this.#document.activeElement)) return;
    this.active.set(null);
  }
}
