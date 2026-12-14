import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, Directive, ElementRef, afterNextRender, computed, forwardRef, inject, input, linkedSignal } from '@angular/core';
import {
  TriggerMenu as TriggerMenuPrimitive,
  TriggerMenuContent as TriggerMenuContentPrimitive,
  TriggerMenuEmpty as TriggerMenuEmptyPrimitive,
  TriggerMenuGroup as TriggerMenuGroupPrimitive,
  TriggerMenuGroupLabel as TriggerMenuGroupLabelPrimitive,
  TriggerMenuHint as TriggerMenuHintPrimitive,
  TriggerMenuInput as TriggerMenuInputPrimitive,
  TriggerMenuItem as TriggerMenuItemPrimitive,
  TriggerMenuItemIcon as TriggerMenuItemIconPrimitive,
  TriggerMenuList as TriggerMenuListPrimitive,
  TriggerMenuSeparator as TriggerMenuSeparatorPrimitive,
  TriggerMenuStatus as TriggerMenuStatusPrimitive,
  type TriggerMenuData,
  type TriggerMenuDataGroup,
  type TriggerMenuDataItem,
} from '@ui-sdk/angular/trigger-menu';
import type { ClassValue } from 'clsx';
import { Highlight, HighlightIndicator, HighlightItem, provideHighlight } from '@/lib/highlight';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0TriggerMenu]',
  hostDirectives: [
    {
      directive: TriggerMenuPrimitive,
      inputs: [
        'triggers',
        'editor',
        'open',
        'pendingAnnouncement',
        'status',
        'autoHighlight',
        'loop',
        'shortcut',
        'controller',
        'dismissible',
        'container',
        'debug',
      ],
      outputs: [
        'itemSelect',
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'queryChange',
        'beforeQueryChange',
        'highlight',
        'dismissAttempt',
      ],
    },
  ],
})
export class TriggerMenu {}

/**
 * The field the menu suggests into. It has no look of its own: write it beside the part that draws the
 * field, such as `t0Textarea`, `t0Input` or `t0InputGroupTextarea`.
 */
@Directive({
  selector: 'textarea[t0TriggerMenuInput], input[t0TriggerMenuInput]',
  exportAs: 't0TriggerMenuInput',
  hostDirectives: [TriggerMenuInputPrimitive],
})
export class TriggerMenuInput {
  readonly state = inject(TriggerMenuInputPrimitive).state;
}

/** What typing hides: rows, and the groups and separators around them. */
const FILTERED = '[data-slot=trigger-menu-item], [data-slot=trigger-menu-group], [data-slot=trigger-menu-separator]';

// The width is fixed, because a list as wide as its longest row changes its width with every key.
@Directive({
  selector: '[t0TriggerMenuContent]',
  exportAs: 't0TriggerMenuContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => TriggerMenuContent) },
    provideHighlight({ mode: 'state', stateSelector: '[data-highlighted]' }),
  ],
  hostDirectives: [
    {
      directive: TriggerMenuContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'keepMounted',
        'container',
      ],
    },
    Highlight,
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class TriggerMenuContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TriggerMenuContentPrimitive).state;

  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #menu = inject(TriggerMenuPrimitive).handle;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => destroyRef.onDestroy(this.#follow()));
  }

  #follow(): () => void {
    const { api, instance } = this.#menu;
    let { open } = instance.get();
    let waiting = false;
    return instance.subscribe(() => {
      const now = instance.get();
      // ui-sdk forgets what was typed as it closes, which brings back the rows that did not match. So the
      // rows that are hidden at that moment stay hidden until the list is gone.
      if (open && !now.open) {
        for (const part of this.#element.querySelectorAll(FILTERED)) part.toggleAttribute('data-filtered', part.hasAttribute('hidden'));
      }
      open = now.open;
      // The rows on show while new ones load match the text before this key, so Enter must not write one.
      if (now.loading !== 'loading' || now.highlighted === null || waiting) return;
      waiting = true;
      queueMicrotask(() => {
        waiting = false;
        const { loading, highlighted } = instance.get();
        if (loading === 'loading' && highlighted !== null) api.internal.listbox.highlight(null);
      });
    });
  }

  protected readonly classes = computed(() =>
    override(
      'cn-dropdown-menu-content cn-menu-target cn-menu-translucent max-h-[min(--spacing(72),var(--available-height))] w-64 max-w-[calc(100vw-1rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain border-0 outline-none data-closed:overflow-hidden data-closed:[&_[data-filtered]]:hidden',
      this.userClass(),
    ),
  );
}

// With a TriggerMenuHighlight the row gives its background to it, and its text changes color while the
// highlight is on its way: with a bold accent the text is white, as the popup under it is. The `!` is
// for a translucent menu, whose rule is in no cascade layer. The style file also colors each part in a
// highlighted row, so those parts take the color of the row. An avatar has a surface and colors of its own.
const highlightClasses = cn(
  'data-highlight-target:bg-transparent! data-highlight-target:[&_*:not([aria-hidden]_*)]:text-inherit data-highlight-target:[&_svg]:text-inherit',
  'in-[[data-slot=trigger-menu-content][data-highlight]]:transition-[color] in-[[data-slot=trigger-menu-content][data-highlight]]:duration-motion-effects in-[[data-slot=trigger-menu-content][data-highlight]]:ease-motion-effects',
);

@Directive({
  selector: '[t0TriggerMenuItem]',
  exportAs: 't0TriggerMenuItem',
  hostDirectives: [
    { directive: TriggerMenuItemPrimitive, inputs: ['value', 'label', 'keywords', 'disabled', 'index'], outputs: ['select'] },
    HighlightItem,
  ],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TriggerMenuItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-trigger-menu-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        highlightClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TriggerMenuItemIcon]',
  hostDirectives: [{ directive: TriggerMenuItemIconPrimitive, inputs: ['mirror'] }],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuItemIcon {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex shrink-0 items-center justify-center', this.userClass()));
}

@Directive({
  selector: '[t0TriggerMenuGroup]',
  hostDirectives: [TriggerMenuGroupPrimitive],
})
export class TriggerMenuGroup {}

@Directive({
  selector: '[t0TriggerMenuGroupLabel]',
  hostDirectives: [TriggerMenuGroupLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuGroupLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-dropdown-menu-label', this.userClass()));
}

@Directive({
  selector: '[t0TriggerMenuSeparator]',
  hostDirectives: [TriggerMenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-dropdown-menu-separator', this.userClass()));
}

type Data = TriggerMenuData<unknown>;
type Entry = Data[number];
const isGroup = (entry: Entry): entry is TriggerMenuDataGroup<unknown> =>
  typeof entry === 'object' && 'type' in entry! && entry.type === 'group';
const toItem = (entry: Entry) => (typeof entry === 'string' ? { value: entry, label: entry } : (entry as TriggerMenuDataItem<unknown>));

/**
 * The state of ui-sdk's list, with the items it had while it was open. ui-sdk forgets what was typed as it
 * closes and gives every item again, while the list still fades out.
 */
const whileOpen = ({ state }: TriggerMenuListPrimitive): TriggerMenuListPrimitive['state'] => {
  type State = ReturnType<typeof state>;
  return linkedSignal<State, State>({
    source: state,
    computation: (now, before) => (now.open || !before ? now : { ...now, items: before.value.items }),
  }).asReadonly();
};

/**
 * The list of suggestions. Left empty, it draws the items of the trigger that match, with their groups
 * and separators. Read them from `state().items` to draw them yourself.
 */
// ui-sdk's list is a component, which cannot be a host directive, so this one extends it.
@Component({
  selector: '[t0TriggerMenuList]',
  exportAs: 't0TriggerMenuList',
  imports: [NgTemplateOutlet, TriggerMenuGroup, TriggerMenuGroupLabel, TriggerMenuItem, TriggerMenuSeparator],
  providers: [{ provide: TriggerMenuListPrimitive, useExisting: forwardRef(() => TriggerMenuList) }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-template #row let-item>
      <div
        t0TriggerMenuItem
        [value]="item.value"
        [label]="item.label"
        [keywords]="item.keywords"
        [disabled]="item.disabled"
      >
        {{ item.label }}
      </div>
    </ng-template>
    <ng-content>
      @for (entry of entries(); track entry.key) {
        @if (entry.separator) {
          <div t0TriggerMenuSeparator></div>
        } @else if (entry.group) {
          <div t0TriggerMenuGroup>
            @if (entry.label) {
              <div t0TriggerMenuGroupLabel>{{ entry.label }}</div>
            }
            @for (item of entry.items; track keyOf(item.value)) {
              <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: item }" />
            }
          </div>
        } @else {
          <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: entry.items[0] }" />
        }
      }
    </ng-content>
  `,
})
export class TriggerMenuList extends TriggerMenuListPrimitive {
  readonly #menu = inject(TriggerMenuPrimitive).handle;

  override readonly state = whileOpen(this);

  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected keyOf(value: unknown): string {
    return this.#menu.api.internal.keyOf(value);
  }

  protected readonly entries = computed(() =>
    this.state().items.map((entry, index) => {
      const group = isGroup(entry);
      const separator = typeof entry === 'object' && 'type' in entry! && entry.type === 'separator';
      const items = separator ? [] : group ? entry.items.map(toItem) : [toItem(entry)];
      return { key: separator || group ? `${separator ? 'separator' : 'group'}-${index}` : this.keyOf(items[0]!.value), group, separator, label: group ? entry.label : undefined, items };
    }),
  );

  protected readonly classes = computed(() =>
    override('transition-opacity duration-motion-effects ease-motion-effects aria-busy:opacity-50', this.userClass()),
  );
}

@Directive({
  selector: '[t0TriggerMenuEmpty]',
  exportAs: 't0TriggerMenuEmpty',
  hostDirectives: [TriggerMenuEmptyPrimitive],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuEmpty {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TriggerMenuEmptyPrimitive).state;

  protected readonly classes = computed(() => override('cn-combobox-empty', this.userClass()));
}

/** The text while the items of a trigger load and there is no row to show yet. */
// ui-sdk keeps the text of an Empty off the page while items load, so the list would open as an empty box.
@Directive({
  selector: '[t0TriggerMenuLoading]',
  host: { 'data-slot': 'trigger-menu-loading', '[attr.data-empty]': "state().status === 'loading' ? '' : null", '[class]': 'classes()' },
})
export class TriggerMenuLoading {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly state = inject(TriggerMenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-combobox-empty in-[[data-slot=trigger-menu-content]:has([role=option]:not([hidden]))]:hidden!', this.userClass()),
  );
}

/**
 * Says how many suggestions there are and which keys work, to a screen reader. Write it outside the
 * content. It is not drawn: give it `class="not-sr-only"` to show it.
 */
@Directive({
  selector: '[t0TriggerMenuStatus]',
  exportAs: 't0TriggerMenuStatus',
  hostDirectives: [TriggerMenuStatusPrimitive],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuStatus {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TriggerMenuStatusPrimitive).state;

  protected readonly classes = computed(() => override('sr-only', this.userClass()));
}

/** A hint with less room than this, in ems, is not drawn. It would be a letter and an ellipsis. */
const HINT_ROOM = 3;

/**
 * Faint text at the caret that names the arguments a command still asks for. ui-sdk puts it in place.
 * It ends with an ellipsis at the edge of the field.
 */
@Directive({
  selector: '[t0TriggerMenuHint]',
  exportAs: 't0TriggerMenuHint',
  hostDirectives: [TriggerMenuHintPrimitive],
  host: { '[class]': 'classes()' },
})
export class TriggerMenuHint {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TriggerMenuHintPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-trigger-menu-hint pointer-events-none overflow-hidden text-ellipsis whitespace-nowrap', this.userClass()),
  );

  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #menu = inject(TriggerMenuPrimitive).handle;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const { api, instance } = this.#menu;
      const fit = () => this.#fit();
      const stop = instance.subscribe(fit);
      const field = api.internal.editor()?.element;
      const sizes = field && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : undefined;
      if (field) sizes?.observe(field);
      destroyRef.onDestroy(() => {
        stop();
        sizes?.disconnect();
      });
    });
  }

  // ui-sdk puts a hint that is too wide for the window on the other side of the caret, over the text that
  // is there. So it is never wider than the room between the caret and the edge of the field.
  #fit(): void {
    const { api, instance } = this.#menu;
    const field = api.internal.editor()?.element;
    const caret = instance.get().hint && field ? api.internal.caretRect() : undefined;
    if (!field || !caret) return;
    const { direction, paddingLeft, paddingRight } = getComputedStyle(field);
    const left = field.getBoundingClientRect().left + field.clientLeft;
    const room =
      direction === 'rtl'
        ? caret.x - Math.max(0, left + parseFloat(paddingLeft))
        : Math.min(field.ownerDocument.documentElement.clientWidth, left + field.clientWidth - parseFloat(paddingRight)) - caret.x - caret.width;
    const { style } = this.#element;
    // The same gap ui-sdk leaves after the caret.
    const width = `${Math.max(0, Math.floor(room) - 2)}px`;
    const visibility = room < HINT_ROOM * parseFloat(getComputedStyle(this.#element).fontSize) ? 'hidden' : '';
    if (style.maxWidth !== width) style.maxWidth = width;
    if (style.visibility !== visibility) style.visibility = visibility;
  }
}

/**
 * The background of the highlighted suggestion, as one element that glides from row to row. Write it as
 * the first child of a `t0TriggerMenuContent`. Without it each row draws its own.
 */
// The rule of a translucent menu colors the highlighted row through `data-slot$=-item` with
// `data-highlighted`. This element carries both, so it gets that color too. Such a menu also has a blur
// at `z-index: -1`, so this is `-z-1`: later in the page, it is drawn over the blur.
@Directive({
  selector: '[t0TriggerMenuHighlight]',
  exportAs: 't0TriggerMenuHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'trigger-menu-highlight-item', 'data-highlighted': '', '[class]': 'classes()' },
})
export class TriggerMenuHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-combobox-highlight -z-1 has-[~*_[data-highlight-target][data-disabled]]:opacity-50 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );
}
