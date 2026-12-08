import { Component } from '@angular/core';
import { AspectRatio } from '@/components/ui/aspect-ratio/aspect-ratio';

@Component({
  selector: 'docs-aspect-ratio-portrait-demo',
  imports: [AspectRatio],
  template: `
    <div t0AspectRatio [ratio]="9 / 16" class="w-full max-w-[10rem] rounded-lg bg-muted">
      <img
        alt="Photo"
        class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
        src="https://avatar.vercel.sh/shadcn1"
      />
    </div>
  `,
})
export class AspectRatioPortraitDemo {}
