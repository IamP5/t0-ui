import { Component, Directive, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { useFieldControl } from '@ui-sdk/angular/field';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export type NativeSelectSize = 'sm' | 'default';
export type NativeSelectValueChangeReason = 'input-change' | 'imperative';

interface NativeSelectOptions {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string, details: ChangeDetails<NativeSelectValueChangeReason>) => void;
}

export type NativeSelectValueChange = ChangeDetails<NativeSelectValueChangeReason> & { value: string };

// ui-sdk ships no part for a native `<select>`. The browser keeps the role, the keys and the popup,
// and this primitive holds the value so an agent can read the options and set one.
export const nativeSelect = definePrimitive({
  name: 'native-select',
  options: { value: 'string', defaultValue: 'string', disabled: 'boolean', onValueChange: 'callback' },
  state: (options: NativeSelectOptions) => ({
    value: options.value ?? options.defaultValue,
    disabled: options.disabled ?? false,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    disabled: options.disabled ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const select = () => context.element('root') as HTMLSelectElement | null;
    const items = () =>
      [...(select()?.options ?? [])]
        .filter((option) => !option.disabled)
        .map((option) => ({ value: option.value, label: option.label }));
    return {
      items,
      setValue(value: string, event?: Event) {
        if (!items().some((item) => item.value === value)) {
          throw new Error(`No option "${value}". Options: ${items().map((item) => item.label).join(', ')}.`);
        }
        return change('value', value, { reason: event ? 'input-change' : 'imperative', event });
      },
      // The state wins once it has a value. Until then the browser's own choice stands.
      reconcile() {
        const el = select();
        if (!el) return;
        const { value } = context.store.get();
        if (value === undefined) {
          if (el.selectedIndex >= 0) context.store.set({ value: el.value });
        } else if (el.value !== value) {
          el.value = value;
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        disabled: state.disabled ? '' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
      on: {
        change: (event, { api }) => {
          try {
            api.setValue((event.target as HTMLSelectElement).value, event);
          } finally {
            // A canceled change, or a parent that keeps its value, puts the element back.
            api.reconcile();
          }
        },
      },
      bind: (_el, part) => {
        part.api.reconcile();
        return part.store.subscribe(() => part.api.reconcile());
      },
    }),
    // An option that renders after the select, as one in an `@for` over loaded data does.
    option: slot({ bind: (_el, part) => part.api.reconcile() }),
  }),
  agent: { actions: ['setValue'], closed: true, items: (api) => api.items() },
});

@Component({
  selector: '[t0NativeSelectWrapper]',
  imports: [LucideChevronDown],
  host: {
    'data-slot': 'native-select-wrapper',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `
    <ng-content />
    <svg
      lucideChevronDown
      data-slot="native-select-icon"
      class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none"
    />
  `,
})
export class NativeSelectWrapper {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // A native `size` on the `<select>` is a row count, so the size of the control goes here.
  readonly size = input<NativeSelectSize>('default');

  protected readonly classes = computed(() =>
    override('group/native-select relative w-fit has-[select:disabled]:opacity-50', this.userClass()),
  );
}

@Directive({
  selector: 'select[t0NativeSelect]',
  exportAs: 't0NativeSelect',
  hostDirectives: [{ directive: FormTouch, outputs: ['touch'] }],
  host: {
    '[attr.data-size]': 'wrapper?.size() ?? "default"',
    '[attr.name]': 'name() ?? field?.name()',
    '[class]': 'classes()',
  },
})
export class NativeSelect {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly value = input<string>();
  readonly defaultValue = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly name = input<string>();
  readonly valueChange = output<string>();
  readonly beforeValueChange = output<NativeSelectValueChange>();

  protected readonly field = useFieldControl();
  protected readonly wrapper = inject(NativeSelectWrapper, { optional: true });

  readonly handle = usePrimitive(nativeSelect, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    disabled: this.disabled(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
  }));
  readonly state = usePart(this.handle, 'root', undefined, { joined: this.field?.joined }).state;

  protected readonly classes = computed(() =>
    override(
      'h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors duration-motion-effects ease-motion-effects outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'option[t0NativeSelectOption]',
  host: { '[class]': 'classes()' },
})
export class NativeSelectOption {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(NativeSelect).handle, 'option').state;

  protected readonly classes = computed(() => override('bg-[Canvas] text-[CanvasText]', this.userClass()));
}

@Directive({
  selector: 'optgroup[t0NativeSelectOptGroup]',
  host: { 'data-slot': 'native-select-optgroup', '[class]': 'classes()' },
})
export class NativeSelectOptGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('bg-[Canvas] text-[CanvasText]', this.userClass()));
}
