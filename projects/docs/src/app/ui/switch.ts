import { Component, input, output } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/angular/field';
import { Switch, SwitchThumb } from '@ui-sdk/angular/switch';

// Stand-in until the registry ships a switch.
@Component({
  selector: 'docs-switch',
  imports: [Field, FieldDescription, FieldLabel, Switch, SwitchThumb],
  host: { class: 'block' },
  template: `
    <div uiField class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
      <label uiFieldLabel class="text-sm font-medium">{{ label() }}</label>
      <button
        uiSwitch
        type="button"
        [checked]="checked()"
        (checkedChange)="checkedChange.emit($event)"
        class="motion-effects inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent bg-input p-0.5 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-primary dark:data-unchecked:bg-input/80"
      >
        <span
          uiSwitchThumb
          class="pointer-events-none block size-4 transition-[translate] duration-motion-spatial ease-motion-spatial rounded-full bg-background shadow-sm data-checked:translate-x-4 dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground"
        ></span>
      </button>
      @if (description()) {
        <p uiFieldDescription class="col-span-2 text-xs text-muted-foreground">
          {{ description() }}
        </p>
      }
    </div>
  `,
})
export class DocsSwitch {
  readonly label = input.required<string>();
  readonly checked = input.required<boolean>();
  readonly description = input<string | null>(null);
  readonly checkedChange = output<boolean>();
}
