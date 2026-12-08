import { Directive, ElementRef, computed, inject, input, numberAttribute } from '@angular/core';
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import type { ClassValue } from 'clsx';
import { toggleVariants, type ToggleSize, type ToggleVariant } from '@/components/ui/toggle/toggle';
import { FormTouch } from '@/lib/form-touch';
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
  ],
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

  protected readonly classes = computed(() =>
    override(
      'group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[size=sm]:rounded-[min(var(--radius-md),10px)]',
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
        'shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pe-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:ps-1.5 group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:first:rounded-s-lg group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:last:rounded-e-lg group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-[orientation=horizontal]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-[orientation=vertical]/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t',
        toggleVariants({ variant: this.shownVariant(), size: this.shownSize() }),
      ),
      this.userClass(),
    ),
  );
}
