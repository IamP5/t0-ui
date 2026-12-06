import { Component, computed, input, output } from '@angular/core';
import { Field, FieldLabel } from '@ui-sdk/angular/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/angular/select';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  /** A CSS color shown as a dot before the label. */
  readonly swatch?: string;
  /** A font stack the label is set in. */
  readonly font?: string;
}

// Stand-in until the registry ships a select: ui-sdk's parts with the registry's look.
@Component({
  selector: 'docs-select',
  imports: [Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue],
  host: { class: 'block' },
  template: `
    <div uiField class="grid gap-2">
      <label uiFieldLabel class="text-sm font-medium">{{ label() }}</label>
      <ng-container uiSelect [items]="items()" [value]="value()" (valueChange)="onChange($event)">
        <button
          uiSelectTrigger
          type="button"
          class="motion-effects flex h-8 w-full items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
        >
          @if (selected()?.swatch; as swatch) {
            <span
              class="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/10"
              [style.background]="swatch"
              aria-hidden="true"
            ></span>
          }
          <span
            uiSelectValue
            class="min-w-0 flex-1 truncate text-start"
            [style.font-family]="selected()?.font"
          ></span>
          <svg
            viewBox="0 0 24 24"
            class="size-4 shrink-0 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div
          uiSelectContent
          [sideOffset]="4"
          class="motion-presence motion-fade motion-zoom z-50 max-h-[min(var(--available-height),20rem)] w-(--anchor-width) min-w-40 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none"
        >
          @for (option of options(); track option.value) {
            <div
              uiSelectItem
              [value]="option.value"
              class="group/item flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
            >
              @if (option.swatch) {
                <span
                  class="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/10"
                  [style.background]="option.swatch"
                  aria-hidden="true"
                ></span>
              }
              <span class="flex-1" [style.font-family]="option.font">{{ option.label }}</span>
              <svg
                viewBox="0 0 24 24"
                class="invisible size-4 group-data-selected/item:visible"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
          }
        </div>
      </ng-container>
    </div>
  `,
})
export class DocsSelect {
  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly value = input.required<string>();
  readonly valueChange = output<string>();

  protected readonly items = computed(() =>
    this.options().map(({ value, label }) => ({ value, label })),
  );
  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );

  protected onChange(value: unknown): void {
    if (typeof value === 'string') this.valueChange.emit(value);
  }
}
