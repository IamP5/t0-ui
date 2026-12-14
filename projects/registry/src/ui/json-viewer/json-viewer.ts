import {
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
import { TreeGroup as TreeGroupPrimitive, type TreeAction, type TreeController } from '@ui-sdk/angular/tree';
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
  /** How many items or keys it holds. */
  readonly size: number;
}

/** A longer string shows this many characters until its row is pressed. */
const STRING_LIMIT = 300;
/** An object shows its first keys, which tells the items of a list apart from other lists. */
const KEYS_SHOWN = 3;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
/** Ends the `value` of the row that shows more. No path ends so: such a key is written in brackets. */
const MORE = '::more';

function nodeOf(path: string, key: string | number, given: unknown): JsonNode {
  // A date and the like show what JSON.stringify writes for them.
  const toJson = (given as { toJSON?: unknown } | null | undefined)?.toJSON;
  const value: unknown = typeof toJson === 'function' ? toJson.call(given) : given;
  if (value === null) return { path, key, value, type: 'null', size: 0 };
  if (Array.isArray(value)) return { path, key, value, type: 'array', size: value.length };
  if (typeof value === 'object') return { path, key, value, type: 'object', size: Object.keys(value).length };
  const type = typeof value;
  if (type === 'string' || type === 'boolean' || type === 'number') return { path, key, value, type, size: 0 };
  if (type === 'bigint') return { path, key, value, type: 'number', size: 0 };
  // JSON has no functions and no symbols.
  return { path, key, value: undefined, type: 'undefined', size: 0 };
}

/** The first `limit` children. The rest are not read, so a long list costs no more than a short one. */
function childrenOf({ path, value, type }: JsonNode, limit: number): JsonNode[] {
  if (type === 'array') return (value as unknown[]).slice(0, limit).map((item, index) => nodeOf(`${path}[${index}]`, index, item));
  const object = value as Record<string, unknown>;
  return Object.keys(object)
    .slice(0, limit)
    .map((key) => nodeOf(IDENTIFIER.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`, key, object[key]));
}

/** A string is copied without its quotes, and an object or a list indented. */
function copyText({ value }: JsonNode): string | undefined {
  if (typeof value !== 'object' || value === null) return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    // A value that is not JSON, such as an object that holds itself.
    return undefined;
  }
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
          <code class="min-w-0 flex-1 wrap-anywhere" [class.select-text]="!node.size">
            <span [class]="keyClasses(node.key)">{{ node.key }}</span><span [class]="mutedClasses">:</span>&ngsp;
            <span [attr.data-type]="node.type" [class]="valueClasses(node.type)">{{ textOf(node) }}</span>
            @if (hiddenIn(node); as hidden) {
              <span [class]="mutedClasses"> … {{ hidden }} more characters</span>
            }
          </code>
        </span>
        @if (viewer.active() === node.path || viewer.hovered() === node.path) {
          <!-- An empty string has nothing to copy. -->
          @if (copyTextOf(node); as text) {
            <button
              t0CopyButton
              variant="ghost"
              size="icon-xs"
              class="absolute end-1 top-4 -translate-y-1/2"
              [value]="text"
              [aria-label]="'Copy ' + node.path"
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
          <span>Show {{ next() }} more <span [class]="mutedClasses">of {{ rest }}</span></span>
        </span>
      </div>
    }
  `,
})
export class JsonViewerRows {
  /** The object or the list whose children it draws. Without one it draws the whole value. */
  readonly of = input<JsonNode>();

  protected readonly viewer = inject(JsonViewer);
  readonly #texts = new WeakMap<JsonNode, string | undefined>();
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

  protected textOf({ path, value, type, size }: JsonNode): string {
    if (type === 'array') return size ? `[${size} ${size === 1 ? 'item' : 'items'}]` : '[]';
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

  /** The text is written once per row, because a large value takes long to write. */
  protected copyTextOf(node: JsonNode): string | undefined {
    if (!this.#texts.has(node)) this.#texts.set(node, copyText(node));
    return this.#texts.get(node);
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
      (expandedChange)="setExpanded($event)"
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
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The path of the row with focus, or with the focus on its copy button. */
  readonly active = signal<string | null>(null);
  readonly hovered = signal<string | null>(null);
  readonly root = computed(() => nodeOf(this.name(), this.name(), this.value()));

  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  /** What the person opened and closed. It outlives a new `value`, as a response that is loaded again. */
  readonly #toggled = signal<ReadonlyMap<string, boolean>>(new Map());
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

  protected setExpanded(next: readonly string[]): void {
    const before = new Set(this.expanded());
    const after = new Set(next);
    this.#toggled.update((toggled) => {
      const changed = new Map(toggled);
      for (const path of after) if (!before.has(path)) changed.set(path, true);
      for (const path of before) if (!after.has(path)) changed.set(path, false);
      return changed;
    });
  }

  protected press({ value: path, event }: TreeAction): void {
    if (!path.endsWith(MORE)) {
      this.unfolded.update((unfolded) => new Set(unfolded).add(path));
      return;
    }
    const parent = path.slice(0, -MORE.length);
    this.#limits.update((limits) => new Map(limits).set(parent, this.limitOf(parent) + this.pageSize()));
    // The first new row comes where the pressed one was, and takes its focus.
    const last = (event?.target as Element | undefined)?.closest('[role="treeitem"]')?.previousElementSibling;
    afterNextRender(() => (last?.nextElementSibling as HTMLElement | null | undefined)?.focus(), { injector: this.#injector });
  }

  #beforeKey(event: KeyboardEvent): void {
    // A key that stays down would go on to press the row that the focus moves to.
    pressOnce(event);
    // Enter on the copy button is no press of its row, which would open or close.
    const onButton = (event.target as Element).closest('button');
    if (onButton && (event.key === 'Enter' || event.key === ' ')) event.stopPropagation();

    if (event.key !== 'c' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
    if (this.#document.getSelection()?.toString()) return;
    const button = (event.target as Element).closest('[role="treeitem"]')?.querySelector<HTMLElement>(':scope > button');
    button?.click();
  }

  /** The path of the row an event comes from. A row that shows more holds no value. */
  protected pathAt(event: Event): string | null {
    return (event.target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset['path'] ?? null;
  }

  protected leave(event: FocusEvent): void {
    const tree = event.currentTarget as Element;
    // Without a `relatedTarget` the window may have lost the focus, which then comes back to the same place.
    if (tree.contains(event.relatedTarget as Node | null) || tree.contains(this.#document.activeElement)) return;
    this.active.set(null);
  }
}
