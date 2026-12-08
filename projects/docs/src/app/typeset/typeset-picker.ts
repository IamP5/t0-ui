import { Component, computed, input, output } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@ui-sdk/angular/menu';
import { injectIsMobile } from '@/lib/use-mobile';

export interface PickerOption {
  readonly value: string;
  readonly label: string;
}

/** Stroke paths on a 24 by 24 grid, or `text` for the "Aa" glyph of a font picker. */
export type PickerIcon = readonly string[] | 'text';

// Upstream's typeset picker (app/(app)/(typeset)/components/picker.tsx and option-picker.tsx): a
// menu of radio items behind a trigger that shows the label over the current value.
@Component({
  selector: 'docs-typeset-picker',
  imports: [LucideCheck, Menu, MenuContent, MenuItemIndicator, MenuRadioGroup, MenuRadioItem, MenuTrigger],
  host: { class: 'group/picker relative' },
  template: `
    <ng-container uiMenu>
      <button
        uiMenuTrigger
        type="button"
        class="relative w-36 shrink-0 touch-manipulation rounded-xl p-3 ring-1 ring-foreground/10 select-none hover:bg-muted focus-visible:ring-foreground/50 focus-visible:outline-none disabled:opacity-50 data-open:bg-muted md:w-full md:rounded-lg md:px-2.5 md:py-2"
      >
        <span class="flex min-w-0 flex-col justify-start pr-8 text-left">
          <span class="text-xs text-muted-foreground">{{ label() }}</span>
          <span class="line-clamp-1 text-sm font-medium text-foreground">{{ current()?.label }}</span>
        </span>
        <span
          class="pointer-events-none absolute top-1/2 right-4 flex size-4 -translate-y-1/2 items-center justify-center text-foreground select-none md:right-2.5"
          [class.text-base]="icon() === 'text'"
          aria-hidden="true"
        >
          @if (icon() === 'text') {
            Aa
          } @else {
            <svg
              viewBox="0 0 24 24"
              class="size-4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              @for (d of paths(); track $index) {
                <path [attr.d]="d" />
              }
            </svg>
          }
        </span>
      </button>
      <div
        uiMenuContent
        [side]="isMobile() ? 'top' : 'right'"
        [align]="isMobile() ? 'center' : 'start'"
        [sideOffset]="20"
        class="z-50 no-scrollbar max-h-(--available-height) w-52 min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-xl border-0 bg-neutral-950/80 p-1.5 text-neutral-100 ring-1 ring-neutral-950/80 backdrop-blur-xl outline-none dark:bg-neutral-800/90 dark:ring-neutral-700/50 data-closed:overflow-hidden"
      >
        <div uiMenuRadioGroup [value]="value()" (valueChange)="onChange($event)">
          @for (option of options(); track option.value) {
            <div
              uiMenuRadioItem
              [value]="option.value"
              class="relative flex cursor-default items-center gap-2 rounded-lg py-1.5 pr-8 pl-2 text-sm font-medium outline-hidden select-none focus:bg-neutral-600 dark:focus:bg-neutral-700/80 pointer-coarse:gap-3 pointer-coarse:py-2.5 pointer-coarse:pl-3 pointer-coarse:text-base"
            >
              <span class="pointer-events-none absolute right-2 flex items-center justify-center">
                <svg *uiMenuItemIndicator lucideCheck class="size-4 pointer-coarse:size-5"></svg>
              </span>
              {{ option.label }}
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class TypesetPicker {
  readonly label = input.required<string>();
  readonly options = input.required<readonly PickerOption[]>();
  readonly value = input.required<string>();
  readonly icon = input.required<PickerIcon>();
  readonly valueChange = output<string>();

  protected readonly isMobile = injectIsMobile();
  protected readonly paths = computed(() => (this.icon() === 'text' ? [] : this.icon()));
  protected readonly current = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );

  protected onChange(value: unknown): void {
    if (typeof value === 'string') this.valueChange.emit(value);
  }
}
