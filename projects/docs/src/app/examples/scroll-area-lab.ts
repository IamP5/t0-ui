import { Component } from '@angular/core';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
import type { ScrollAreaType } from '@ui-sdk/angular/scroll-area';

@Component({
  selector: 'docs-scroll-area-lab',
  imports: [ScrollArea, ScrollAreaScrollbar],
  template: `
    <div class="flex max-w-2xl flex-col gap-8 text-sm">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        @for (type of types; track type) {
          <div class="flex flex-col gap-2">
            <span class="text-muted-foreground">type="{{ type }}"</span>
            <div t0ScrollArea [type]="type" [label]="'Tags, ' + type" class="h-40 rounded-md border">
              <div class="p-3">
                @for (tag of tags; track tag) {
                  <div class="py-1">{{ tag }}</div>
                }
              </div>
            </div>
          </div>
        }
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Horizontal</span>
        <div t0ScrollArea type="auto" label="Swatches" class="w-96 max-w-full rounded-md border whitespace-nowrap">
          <div class="flex w-max gap-4 p-4">
            @for (swatch of swatches; track swatch) {
              <figure class="shrink-0">
                <div class="h-24 w-32 rounded-md bg-muted"></div>
                <figcaption class="pt-2 text-xs text-muted-foreground">{{ swatch }}</figcaption>
              </figure>
            }
          </div>
          <div t0ScrollAreaScrollbar orientation="horizontal"></div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Both axes, with the corner between the scrollbars</span>
        <div t0ScrollArea type="always" label="Releases" class="h-40 w-72 rounded-md border">
          <div class="w-max p-3">
            @for (tag of tags; track tag) {
              <div class="py-1">{{ tag }}, released to every region and channel on the same day</div>
            }
          </div>
          <div t0ScrollAreaScrollbar orientation="horizontal"></div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        @for (fade of fades; track fade.label) {
          <div class="flex flex-col gap-2">
            <span class="text-muted-foreground">fade, {{ fade.axis }}</span>
            <div t0ScrollArea fade [label]="fade.label" [stickToEnd]="fade.end" class="h-32 rounded-md border">
              <div [class.w-max]="fade.wide" class="p-3">
                @for (tag of tags.slice(0, fade.count); track tag) {
                  <div class="py-1">{{ tag }}{{ fade.wide ? ', released to every region' : '' }}</div>
                }
              </div>
              <div t0ScrollAreaScrollbar orientation="horizontal"></div>
            </div>
          </div>
        }
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="flex flex-col gap-2">
          <span class="text-muted-foreground">stickToEnd starts at the bottom</span>
          <div t0ScrollArea stickToEnd type="auto" label="Build log" class="h-32 rounded-md border">
            <div class="p-3">
              @for (tag of tags; track tag) {
                <div class="py-1">Built {{ tag }}</div>
              }
            </div>
          </div>
        </div>
        <div class="flex flex-col gap-2">
          <span class="text-muted-foreground">Content that fits, and user classes</span>
          <div t0ScrollArea label="Short list" class="h-32 rounded-xl border border-dashed bg-muted/40">
            <div class="p-3">Nothing to scroll here.</div>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">A wider scrollbar from a user class</span>
        <div t0ScrollArea type="always" label="Wide scrollbar" class="h-32 w-72 rounded-md border">
          <div class="w-max p-3">
            @for (tag of tags; track tag) {
              <div class="py-1">{{ tag }}, released to every region and channel on the same day</div>
            }
          </div>
          <div t0ScrollAreaScrollbar orientation="horizontal" class="data-[orientation=horizontal]:h-4"></div>
        </div>
      </div>
    </div>
  `,
})
export class ScrollAreaLab {
  protected readonly types: ScrollAreaType[] = ['hover', 'scroll', 'auto', 'always'];
  protected readonly tags = Array.from({ length: 20 }, (_, index) => 'v1.2.0-beta.' + (20 - index));
  protected readonly fades = [
    { axis: 'at the start', label: 'Faded list', count: 20, wide: false, end: false },
    { axis: 'at the end', label: 'Faded log', count: 20, wide: false, end: true },
    { axis: 'horizontal', label: 'Faded rows', count: 2, wide: true, end: false },
    { axis: 'content that fits', label: 'Faded pair', count: 2, wide: false, end: false },
  ];
  protected readonly swatches = ['Sand', 'Clay', 'Rust', 'Moss', 'Sage', 'Fog', 'Slate', 'Ink'];
}
