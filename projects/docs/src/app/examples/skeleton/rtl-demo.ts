import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations = {
  en: { dir: 'ltr', values: {} },
  ar: { dir: 'rtl', values: {} },
  he: { dir: 'rtl', values: {} },
};

@Component({
  selector: 'docs-skeleton-rtl-demo',
  imports: [Skeleton],
  template: `
    <div class="flex items-center gap-4" [attr.dir]="dir()">
      <div t0Skeleton class="h-12 w-12 rounded-full"></div>
      <div class="space-y-2">
        <div t0Skeleton class="h-4 w-[250px]"></div>
        <div t0Skeleton class="h-4 w-[200px]"></div>
      </div>
    </div>
  `,
})
export class SkeletonRtlDemo {
  protected readonly dir = injectTranslation(translations).dir;
}
