import { Component, inject } from '@angular/core';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Card, CardContent } from '@/components/ui/card/card';

@Component({
  selector: 't0-style-overview',
  imports: [Card, CardContent],
  template: `
    <div t0Card>
      <div t0CardContent class="flex flex-col gap-6">
        <div class="flex flex-col gap-1">
          <div class="cn-font-heading text-2xl font-medium">
            {{ context().styleTitle }} - {{ context().fontHeading ?? context().font }}
          </div>
          <div class="line-clamp-2 text-base text-muted-foreground">
            Designers love packing quirky glyphs into test phrases. This is a preview of the typography styles.
          </div>
        </div>
        <div class="grid grid-cols-6 gap-3">
          @for (variant of variants; track variant) {
            <div class="flex flex-col flex-wrap items-center gap-2">
              <div
                class="relative aspect-square w-full rounded-lg bg-(--color) after:absolute after:inset-0 after:rounded-lg after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten"
                [style.--color]="'var(' + variant + ')'"
              ></div>
              <div class="hidden max-w-14 truncate font-mono text-[0.60rem] md:block">{{ variant }}</div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class StyleOverview {
  protected readonly context = inject(PREVIEW_CONTEXT);
  protected readonly variants = [
    '--background',
    '--foreground',
    '--primary',
    '--secondary',
    '--muted',
    '--accent',
    '--border',
    '--chart-1',
    '--chart-2',
    '--chart-3',
    '--chart-4',
    '--chart-5',
  ];
}
