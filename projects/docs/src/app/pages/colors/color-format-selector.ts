import { Component, computed, inject, input } from '@angular/core';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';
import type { Palette } from './colors-data';
import { COLOR_FORMATS, type ColorFormat, ColorsState, formatPreview } from './colors';

// Upstream's components/color-format-selector.tsx, which draws the new-york-v4 select: its trigger
// is h-8 at size sm, and its list is as wide as its widest item.
@Component({
  selector: 'docs-color-format-selector',
  imports: [PopupLazy, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger],
  host: { class: 'contents' },
  template: `
    <ng-container t0Select [items]="formats" [value]="state.format()" (valueChange)="$event && state.setFormat($event)">
      <button
        t0SelectTrigger
        size="sm"
        class="ml-auto gap-2 border-secondary bg-secondary px-3 text-secondary-foreground shadow-none data-[size=sm]:h-8 data-[size=sm]:rounded-md [&>svg]:opacity-50"
        [attr.aria-label]="'Format: ' + state.format() + ', ' + palette().name"
      >
        <span class="font-medium">Format: </span>
        <span class="font-mono text-muted-foreground">{{ state.format() }}</span>
      </button>
      <div t0SelectContent align="end" class="w-auto min-w-(--anchor-width) rounded-xl">
        <ng-container *t0PopupLazy>
          <div t0SelectGroup>
            @for (option of options(); track option.format) {
              <div t0SelectItem [value]="option.format" class="gap-2 rounded-lg py-1.5 pl-2 [&>span]:items-center">
                <span class="font-medium">{{ option.format }}</span>
                <span class="font-mono text-xs text-muted-foreground">{{ option.preview }}</span>
              </div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ColorFormatSelector {
  readonly palette = input.required<Palette>();

  protected readonly state = inject(ColorsState);
  protected readonly formats: ColorFormat[] = [...COLOR_FORMATS];
  protected readonly options = computed(() =>
    COLOR_FORMATS.map((format) => ({ format, preview: formatPreview(this.palette(), format) })),
  );
}
