import { Component } from '@angular/core';
import { PageFrame } from '../page-frame';
import { ColorFormatSelector } from './color-format-selector';
import { ColorSwatch } from './color-swatch';
import { PALETTES } from './colors-data';
import { ColorsState } from './colors';

// Upstream's app/(app)/colors: layout.tsx draws the hero and the section, page.tsx and
// components/color-palette.tsx the palettes. A copied color toasts in the site's toaster. Upstream's
// sonner sits at top-center, and the registry toast stacks from the bottom only, so it keeps its
// bottom-right place.
@Component({
  selector: 'docs-colors-page',
  imports: [ColorFormatSelector, ColorSwatch, PageFrame],
  providers: [ColorsState],
  host: { class: 'contents' },
  template: `
    <docs-page-frame
      heading="Tailwind Colors in Every Format"
      description="The complete Tailwind color palette in HEX, RGB, HSL, CSS variables, and classes. Ready to copy and paste into your project."
    />
    <div class="container-wrapper">
      <div class="container py-6">
        <section id="colors" class="scroll-mt-20">
          <div class="grid gap-8 lg:gap-16 xl:gap-20">
            @for (palette of palettes; track palette.name) {
              <div [id]="palette.name" class="scroll-mt-20 rounded-lg">
                <div class="flex items-center px-4">
                  <div class="flex-1 pl-1 text-sm font-medium">
                    <h2 class="capitalize">{{ palette.name }}</h2>
                  </div>
                  <docs-color-format-selector [palette]="palette" />
                </div>
                <div class="flex flex-col gap-4 py-4 sm:flex-row sm:gap-2">
                  @for (swatch of palette.swatches; track swatch.scale) {
                    <button [docsColorSwatch]="swatch" [palette]="palette"></button>
                  }
                </div>
              </div>
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class ColorsPage {
  protected readonly palettes = PALETTES;
}
