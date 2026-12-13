import { Directive, ElementRef, computed, effect, inject, input, numberAttribute } from '@angular/core';
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import type { ClassValue } from 'clsx';
import { toggleVariants, type ToggleSize, type ToggleVariant } from '@/components/ui/toggle/toggle';
import { FormTouch } from '@/lib/form-touch';
import { Highlight, HighlightIndicator, HighlightItem, provideHighlight } from '@/lib/highlight';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0ToggleGroup]',
  exportAs: 't0ToggleGroup',
  hostDirectives: [
    {
      directive: ToggleGroupPrimitive,
      inputs: ['value', 'defaultValue', 'multiple', 'deselectable', 'disabled', 'orientation', 'loop', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
    Highlight,
  ],
  providers: [provideHighlight({ stateSelector: '[data-pressed]' })],
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-spacing]': 'spacing()',
    '[style.--gap]': 'spacing()',
    '(focusout)': 'touchWhenLeft($event)',
  },
})
export class ToggleGroup {
  readonly variant = input<ToggleVariant>();
  readonly size = input<ToggleSize>();
  readonly spacing = input(2, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToggleGroupPrimitive).state;
  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #touch = inject(FormTouch).touch;

  constructor() {
    // Several pressed toggles have no one place for the indicator. Each then draws its own background.
    const { multiple } = inject(ToggleGroupPrimitive);
    const highlight = inject(Highlight);
    effect(() => highlight.setDisabled(multiple() === true));
  }

  protected readonly classes = computed(() =>
    override(
      'cn-toggle-group group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-highlight:relative data-highlight:isolate',
      this.userClass(),
    ),
  );

  // The group never takes focus, so the blur FormTouch listens for never reaches it. The field
  // is touched when focus leaves a toggle for somewhere outside the group.
  protected touchWhenLeft(event: FocusEvent) {
    if (!this.#element.contains(event.relatedTarget as Node | null)) this.#touch.emit();
  }
}

@Directive({
  selector: 'button[t0ToggleGroupItem]',
  exportAs: 't0ToggleGroupItem',
  hostDirectives: [
    {
      directive: TogglePrimitive,
      inputs: ['pressed', 'defaultPressed', 'value', 'disabled', 'focusableWhenDisabled', 'controller', 'debug'],
      outputs: ['pressedChange', 'beforePressedChange'],
    },
    HighlightItem,
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'shownVariant()',
    '[attr.data-size]': 'shownSize()',
    '[attr.data-spacing]': 'group?.spacing()',
  },
})
export class ToggleGroupItem {
  readonly variant = input<ToggleVariant>('default');
  readonly size = input<ToggleSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TogglePrimitive).state;

  protected readonly group = inject(ToggleGroup, { optional: true });
  protected readonly shownVariant = computed(() => this.group?.variant() ?? this.variant());
  protected readonly shownSize = computed(() => this.group?.size() ?? this.size());

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-toggle-group-item shrink-0 focus:z-10 focus-visible:z-10 group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t group-data-highlight/toggle-group:[--motion-press-scale:1] data-highlight-target:data-pressed:not-hover:bg-transparent',
        toggleVariants({ variant: this.shownVariant(), size: this.shownSize() }),
      ),
      this.userClass(),
    ),
  );
}

// The indicator is the first child of the group. So the first toggle no longer matches `first:`, and in
// a joined group the indicator gives it its edge back: the border here, the corners in the style file.
@Directive({
  selector: '[t0ToggleGroupIndicator]',
  exportAs: 't0ToggleGroupIndicator',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'toggle-group-indicator', '[class]': 'classes()' },
})
export class ToggleGroupIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      "cn-toggle-group-indicator -z-10 has-[~[data-highlight-target][data-disabled]]:opacity-50 group-data-[orientation=horizontal]/toggle-group:[&:first-child+[data-spacing='0'][data-variant=outline]]:border-s group-data-[orientation=vertical]/toggle-group:[&:first-child+[data-spacing='0'][data-variant=outline]]:border-t",
      this.userClass(),
    ),
  );
}
