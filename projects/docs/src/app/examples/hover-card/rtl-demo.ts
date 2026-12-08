import { Component } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  name: string;
  price: string;
  'inline-start': string;
  left: string;
  top: string;
  bottom: string;
  right: string;
  'inline-end': string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      name: 'Wireless Headphones',
      price: '$99.99',
      'inline-start': 'Inline Start',
      left: 'Left',
      top: 'Top',
      bottom: 'Bottom',
      right: 'Right',
      'inline-end': 'Inline End',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      name: 'سماعات لاسلكية',
      price: '٩٩.٩٩ $',
      'inline-start': 'بداية السطر',
      left: 'يسار',
      top: 'أعلى',
      bottom: 'أسفل',
      right: 'يمين',
      'inline-end': 'نهاية السطر',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      name: 'אוזניות אלחוטיות',
      price: '99.99 $',
      'inline-start': 'תחילת השורה',
      left: 'שמאל',
      top: 'למעלה',
      bottom: 'למטה',
      right: 'ימין',
      'inline-end': 'סוף השורה',
    },
  },
};

@Component({
  selector: 'docs-hover-card-rtl-demo',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger],
  template: `
    <div class="grid gap-4" [attr.dir]="dir()">
      @for (row of rows; track $index) {
        <div class="flex flex-wrap justify-center gap-2">
          @for (side of row; track side) {
            <ng-container t0HoverCard [delay]="10" [closeDelay]="100">
              <a t0HoverCardTrigger variant="outline" href="/docs/components/hover-card">{{ t()[side] }}</a>
              <div t0HoverCardContent [side]="side" class="flex w-64 flex-col gap-1" [attr.dir]="dir()">
                <div class="font-semibold">{{ t().name }}</div>
                <div class="text-sm text-muted-foreground">{{ t().price }}</div>
              </div>
            </ng-container>
          }
        </div>
      }
    </div>
  `,
})
export class HoverCardRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly rows = [
    ['left', 'top', 'bottom', 'right'],
    ['inline-start', 'inline-end'],
  ] as const;
}
