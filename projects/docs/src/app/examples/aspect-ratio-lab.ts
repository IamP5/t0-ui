import { Component } from '@angular/core';
import { AspectRatio } from '@/components/ui/aspect-ratio/aspect-ratio';

@Component({
  selector: 'docs-aspect-ratio-lab',
  imports: [AspectRatio],
  template: `
    <div class="flex max-w-sm flex-col gap-8 text-sm">
      <div class="flex flex-col gap-2">
        <span>Landscape, 16 / 9</span>
        <div t0AspectRatio [ratio]="16 / 9" class="w-full max-w-sm rounded-lg bg-muted">
          <img
            alt="Landscape photo"
            class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
            src="https://avatar.vercel.sh/shadcn1"
          />
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>Square, 1 / 1</span>
        <div t0AspectRatio [ratio]="1 / 1" class="w-full max-w-[12rem] rounded-lg bg-muted">
          <img
            alt="Square photo"
            class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
            src="https://avatar.vercel.sh/shadcn1"
          />
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>Portrait, 9 / 16</span>
        <div t0AspectRatio [ratio]="9 / 16" class="w-full max-w-[10rem] rounded-lg bg-muted">
          <img
            alt="Portrait photo"
            class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
            src="https://avatar.vercel.sh/shadcn1"
          />
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>Right to left, with a caption</span>
        <figure class="w-full max-w-sm" dir="rtl">
          <div t0AspectRatio [ratio]="16 / 9" class="rounded-lg bg-muted">
            <img
              alt="Captioned photo"
              class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
              src="https://avatar.vercel.sh/shadcn1"
            />
          </div>
          <figcaption class="mt-2 text-center text-sm text-muted-foreground">منظر طبيعي جميل</figcaption>
        </figure>
      </div>
      <div class="flex flex-col gap-2">
        <span>Empty, on a figure, with a user class</span>
        <figure t0AspectRatio [ratio]="21 / 9" class="w-full rounded-lg border border-dashed"></figure>
      </div>
    </div>
  `,
})
export class AspectRatioLab {}
