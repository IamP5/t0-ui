import { Component, computed, input, output } from '@angular/core';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/angular/segmented-control';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
  /** Raw SVG path data for an icon. With an icon, `label` becomes the accessible name only. */
  readonly icon?: string;
}

// Stand-in until the registry ships a segmented control. Styled like the registry's tabs list.
@Component({
  selector: 'docs-segmented',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  host: { class: 'contents' },
  template: `
    <div
      uiSegmentedControl
      [attr.aria-label]="label()"
      [attr.aria-labelledby]="labelledBy()"
      [value]="value()"
      (valueChange)="$event !== null && valueChange.emit($event)"
      [class]="classes()"
    >
      <span
        uiSegmentedControlIndicator
        class="motion-indicator -z-10 rounded-md bg-background shadow-sm dark:border dark:border-input dark:bg-input/30"
      ></span>
      @for (option of options(); track option.value) {
        <button
          uiSegmentedControlItem
          type="button"
          [value]="option.value"
          [attr.aria-label]="option.icon ? option.label : null"
          [attr.title]="option.icon ? option.label : null"
          class="motion-press inline-flex h-full min-w-0 flex-auto items-center justify-center gap-1.5 rounded-md border border-transparent px-2 text-sm font-medium whitespace-nowrap text-foreground/60 outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:text-foreground dark:text-muted-foreground dark:data-checked:text-foreground"
        >
          @if (option.icon) {
            <svg
              viewBox="0 0 24 24"
              class="size-4"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path [attr.d]="option.icon" />
            </svg>
          } @else {
            {{ option.label }}
          }
        </button>
      }
    </div>
  `,
})
export class DocsSegmented {
  readonly options = input.required<readonly SegmentedOption[]>();
  readonly value = input.required<string>();
  /** Name the group with `label`, or point at a visible label with `labelledBy`. */
  readonly label = input<string | null>(null);
  readonly labelledBy = input<string | null>(null);
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly valueChange = output<string>();

  protected readonly classes = computed(() =>
    cn(
      'relative isolate inline-flex h-8 w-full items-center rounded-lg bg-muted p-[3px] text-muted-foreground',
      this.userClass(),
    ),
  );
}
