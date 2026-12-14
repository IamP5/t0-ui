import { Component } from '@angular/core';
import {
  LucideAperture,
  LucideBox,
  LucideCloud,
  LucideFeather,
  LucideHexagon,
  LucideLeaf,
  LucideMountain,
} from '@lucide/angular';
import { Marquee, MarqueeContent } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'docs-marquee-demo',
  imports: [
    LucideAperture,
    LucideBox,
    LucideCloud,
    LucideFeather,
    LucideHexagon,
    LucideLeaf,
    LucideMountain,
    Marquee,
    MarqueeContent,
  ],
  host: { class: 'block w-full' },
  template: `
    <div t0Marquee aria-label="Customers">
      <ng-template t0MarqueeContent>
        <span class="flex items-center gap-2 font-medium"><svg lucideAperture class="size-5" /> Lumen</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideBox class="size-5" /> Parcel</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideCloud class="size-5" /> Nimbus</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideFeather class="size-5" /> Quill</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideHexagon class="size-5" /> Hexa</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideLeaf class="size-5" /> Fern</span>
        <span class="flex items-center gap-2 font-medium"><svg lucideMountain class="size-5" /> Summit</span>
      </ng-template>
    </div>
  `,
})
export class MarqueeDemo {}
