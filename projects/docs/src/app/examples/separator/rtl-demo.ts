import { Component } from '@angular/core';
import { Separator } from '@/components/ui/separator/separator';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ title: string; subtitle: string; description: string }> = {
  en: {
    dir: 'ltr',
    values: {
      title: 'shadcn/ui',
      subtitle: 'The Foundation for your Design System',
      description: 'A set of beautifully designed components that you can customize, extend, and build on.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      title: 'shadcn/ui',
      subtitle: 'الأساس لنظام التصميم الخاص بك',
      description: 'مجموعة من المكونات المصممة بشكل جميل يمكنك تخصيصها وتوسيعها والبناء عليها.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      title: 'shadcn/ui',
      subtitle: 'הבסיס למערכת העיצוב שלך',
      description: 'סט של רכיבים מעוצבים בצורה יפה שאתה יכול להתאים אישית, להרחיב ולבנות עליהם.',
    },
  },
};

@Component({
  selector: 'docs-separator-rtl-demo',
  imports: [Separator],
  template: `
    <div class="flex max-w-sm flex-col gap-4 text-sm" [attr.dir]="dir()">
      <div class="flex flex-col gap-1.5">
        <div class="leading-none font-medium">{{ t().title }}</div>
        <div class="text-muted-foreground">{{ t().subtitle }}</div>
      </div>
      <div t0Separator></div>
      <div>{{ t().description }}</div>
    </div>
  `,
})
export class SeparatorRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
