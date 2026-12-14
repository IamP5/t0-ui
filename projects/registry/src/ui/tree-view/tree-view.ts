import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  type Signal,
} from '@angular/core';
import { LucideCheck, LucideChevronRight, LucideLoaderCircle, LucideMinus, LucideRotateCw } from '@lucide/angular';
import {
  Tree as TreePrimitive,
  TreeGroup as TreeGroupPrimitive,
  TreeItem as TreeItemPrimitive,
  TreeItemCheckbox as TreeItemCheckboxPrimitive,
  TreeItemIndicator as TreeItemIndicatorPrimitive,
  TreeItemLabel as TreeItemLabelPrimitive,
  treeFromPaths,
  type TreeItemData,
  type TreeItemState,
} from '@ui-sdk/angular/tree';
import type { ClassValue } from 'clsx';
import { Highlight, HighlightIndicator, provideHighlight } from '@/lib/highlight';
import { override } from '@/lib/utils';

// ui-sdk gives a group the height `auto` once it is open and at rest. In a group that opens or closes
// the row draws its own background, which the group clips. The highlight would be drawn over the edge.
// A server writes the style without the space.
const AT_REST =
  ':not([data-slot="tree-group"]:not([style*="--tree-group-height: auto"], [style*="--tree-group-height:auto"]) *)';

@Directive({
  selector: '[t0Tree]',
  exportAs: 't0Tree',
  hostDirectives: [
    {
      directive: TreePrimitive,
      inputs: [
        'items',
        'paths',
        'mode',
        'value',
        'defaultValue',
        'activation',
        'expanded',
        'defaultExpanded',
        'expandOnPress',
        'checkable',
        'checked',
        'defaultChecked',
        'checkStrategy',
        'pendingAnnouncement',
        'loadChildren',
        'current',
        'disabled',
        'focusableWhenDisabled',
        'keepMounted',
        'hiddenUntilFound',
        'announcement',
        'controller',
        'debug',
      ],
      outputs: [
        'valueChange',
        'beforeValueChange',
        'expandedChange',
        'beforeExpandedChange',
        'checkedChange',
        'beforeCheckedChange',
        'action',
        'highlight',
      ],
    },
    Highlight,
  ],
  providers: [
    provideHighlight({
      itemSelector: '[data-slot="tree-label"]',
      stateSelector: `:is([data-selected], [data-current])${AT_REST}`,
    }),
  ],
  host: { '[class]': 'classes()' },
})
export class Tree {
  /** Draws a line down the children of each open branch. */
  readonly lines = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreePrimitive).state;

  readonly #tree = inject(TreePrimitive);
  /** For `TreeItems`: the `items`, or the `paths` as items. */
  readonly data = computed<readonly TreeItemData[]>(() => this.#tree.items() ?? treeFromPaths(this.#tree.paths() ?? []));

  constructor() {
    // Several selected items have no one place for the highlight. Each then draws its own background.
    const highlight = inject(Highlight);
    effect(() => highlight.setDisabled(this.state().mode === 'multiple'));
  }

  protected readonly classes = computed(() =>
    override(
      'cn-tree group/tree relative isolate flex flex-col gap-(--tree-gap) [--tree-indent:--spacing(4)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TreeItem]',
  exportAs: 't0TreeItem',
  hostDirectives: [{ directive: TreeItemPrimitive, inputs: ['value', 'branch', 'disabled', 'label'] }],
  host: { '[class]': 'classes()' },
})
export class TreeItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreeItemPrimitive).state;

  protected readonly classes = computed(() =>
    override('min-w-0 outline-hidden in-data-[slot=tree-group]:mt-(--tree-gap)', this.userClass()),
  );
}

// Focus is on the item, which holds the rows of its children too. So the label draws the ring of the
// item it is a direct child of. The ring is inside the row, because the group around it clips.
// Enter on a link clicks it, also in a disabled row, which the mouse cannot press.
@Directive({
  selector: '[t0TreeItemLabel]',
  exportAs: 't0TreeItemLabel',
  hostDirectives: [TreeItemLabelPrimitive],
  host: { '[class]': 'classes()', '(click)': 'stay($event)' },
})
export class TreeItemLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreeItemLabelPrimitive).state;

  // Not an expression in `host`: Angular prevents an event whose listener gives `false`.
  protected stay(event: Event): void {
    if (this.state().disabled) event.preventDefault();
  }

  protected readonly classes = computed(() =>
    override(
      "cn-tree-item-label flex min-w-0 cursor-default items-center py-1 ps-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent))] pe-(--tree-padding) select-none hover:bg-accent/50 hover:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:bg-accent data-selected:font-medium data-selected:text-accent-foreground data-current:bg-accent data-current:font-medium data-current:text-accent-foreground data-highlight-target:not-hover:bg-transparent group-data-highlight/tree:transition-[color] group-data-highlight/tree:duration-motion-effects group-data-highlight/tree:ease-motion-effects [:focus-visible>&]:ring-2 [:focus-visible>&]:ring-ring [:focus-visible>&]:ring-inset [a]:cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&>span:last-child]:truncate",
      this.userClass(),
    ),
  );
}

// A leaf has no children to show, so its indicator is an empty place that keeps its text in line with
// the branches beside it. While the action of the row runs, the spinner is there.
@Component({
  selector: '[t0TreeItemIndicator]',
  exportAs: 't0TreeItemIndicator',
  imports: [LucideChevronRight, LucideLoaderCircle, LucideRotateCw],
  hostDirectives: [TreeItemIndicatorPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content>
      @if (state().loading || state().pending) {
        <svg lucideLoaderCircle class="motion-spin" />
      } @else if (state().failed) {
        <svg lucideRotateCw class="text-destructive" />
      } @else {
        <svg lucideChevronRight />
      }
    </ng-content>
  `,
})
export class TreeItemIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreeItemIndicatorPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'flex size-4 shrink-0 items-center justify-center motion-morph not-[[data-branch],[data-pending]]:invisible rtl:rotate-180 data-expanded:rotate-90',
      this.userClass(),
    ),
  );
}

// Both marks are always there, so one is drawn out while the other is drawn in.
@Component({
  selector: '[t0TreeItemCheckbox]',
  exportAs: 't0TreeItemCheckbox',
  imports: [LucideCheck, LucideMinus],
  hostDirectives: [TreeItemCheckboxPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    <svg lucideMinus class="motion-wipe size-3.5" [attr.data-unchecked]="state().checked === 'indeterminate' ? null : ''" />
    <svg lucideCheck class="absolute motion-wipe size-3.5" [attr.data-unchecked]="state().checked === true ? null : ''" />
  `,
})
export class TreeItemCheckbox {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreeItemCheckboxPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-checkbox relative shrink-0 duration-motion-effects ease-motion-effects data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary',
      this.userClass(),
    ),
  );
}

// A flex box keeps the gap above the first row inside, so the gap opens and closes with the group.
const GROUP =
  'relative flex flex-col motion-collapse motion-fade [--motion-collapse-height:var(--tree-group-height)] data-lines:before:absolute data-lines:before:inset-y-0 data-lines:before:start-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent)+--spacing(2))] data-lines:before:-z-20 data-lines:before:w-px data-lines:before:bg-border';

@Directive({
  selector: '[t0TreeGroup]',
  exportAs: 't0TreeGroup',
  hostDirectives: [{ directive: TreeGroupPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] }],
  host: { '[class]': 'classes()', '[attr.data-lines]': 'tree?.lines() ? "" : null' },
})
export class TreeGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TreeGroupPrimitive).state;

  protected readonly tree = inject(Tree, { optional: true });

  protected readonly classes = computed(() => override(GROUP, this.userClass()));
}

// The row that loses the highlight to a group that closes draws its own background at once, so the
// highlight does not fade.
@Directive({
  selector: '[t0TreeHighlight]',
  exportAs: 't0TreeHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'tree-highlight', '[class]': 'classes()' },
})
export class TreeHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      '-z-10 bg-accent [--motion-duration-effects:0s] has-[~*_[data-highlight-target][data-disabled]]:opacity-50',
      this.userClass(),
    ),
  );

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const highlight = inject(Highlight);
    const listeners = new AbortController();
    // Nothing renders when a group comes to rest, so ask for a new read of the rows.
    afterNextRender(() =>
      element.closest('[data-slot="tree"]')?.addEventListener(
        'transitionend',
        ({ target }) => {
          if ((target as HTMLElement).dataset['slot'] === 'tree-group') highlight.refresh();
        },
        { signal: listeners.signal },
      ),
    );
    inject(DestroyRef).onDestroy(() => listeners.abort());
  }
}

/** What the `ng-template` of a `t0TreeItems` gets: the item, and whether it is expanded, selected or loading. */
export interface TreeItemContext {
  $implicit: TreeItemData;
  state: TreeItemState;
}

/**
 * Draws the rows of the `items` or the `paths` of the tree, at every depth. Write what a row holds
 * after its indicator and its checkbox in an `ng-template`. Without one a row holds the label.
 */
@Component({
  selector: '[t0TreeItems]',
  exportAs: 't0TreeItems',
  imports: [
    NgTemplateOutlet,
    TreeGroupPrimitive,
    TreeItem,
    TreeItemCheckbox,
    TreeItemIndicator,
    TreeItemLabel,
    forwardRef(() => TreeItems),
  ],
  host: { '[class]': 'classes()' },
  // The two kinds of row repeat their content: a part in a shared template would not find its item.
  template: `
    @for (item of shown(); track item.value) {
      <div t0TreeItem [value]="item.value" [disabled]="item.disabled">
        @if (item.href) {
          <a t0TreeItemLabel #label="t0TreeItemLabel" [attr.href]="label.state().disabled ? null : item.href">
            <span t0TreeItemIndicator></span>
            @if (tree.state().checkable) {
              <span t0TreeItemCheckbox></span>
            }
            <ng-container [ngTemplateOutlet]="content() ?? text" [ngTemplateOutletContext]="{ $implicit: item, state: label.state() }" />
          </a>
        } @else {
          <span t0TreeItemLabel #label="t0TreeItemLabel">
            <span t0TreeItemIndicator></span>
            @if (tree.state().checkable) {
              <span t0TreeItemCheckbox></span>
            }
            <ng-container [ngTemplateOutlet]="content() ?? text" [ngTemplateOutletContext]="{ $implicit: item, state: label.state() }" />
          </span>
        }
        @if (item.children) {
          <div *uiTreeGroup [class]="groupClasses" [attr.data-lines]="tree.lines() ? '' : null">
            <div t0TreeItems [items]="item.children"></div>
          </div>
        }
      </div>
    }
    <ng-template #text let-item><span>{{ item.label }}</span></ng-template>
  `,
})
export class TreeItems {
  /** The items to draw. Without it, the `items` or the `paths` of the tree. */
  readonly items = input<readonly TreeItemData[]>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // The element takes no place of its own: the rows are in the flex box around it.
  protected readonly classes = computed(() => override('contents', this.userClass()));
  protected readonly groupClasses = GROUP;
  protected readonly tree = inject(Tree);
  private readonly parent = inject(TreeItems, { optional: true, skipSelf: true });
  private readonly own = contentChild<TemplateRef<TreeItemContext>>(TemplateRef);

  protected readonly content: Signal<TemplateRef<TreeItemContext> | undefined> = computed(() => this.own() ?? this.parent?.content());
  protected readonly shown = computed(() => this.items() ?? this.tree.data());
}
