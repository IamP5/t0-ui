import { Component } from '@angular/core';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  title: string;
  description: string;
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
      title: 'Dimensions',
      description: 'Set the dimensions for the layer.',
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
      title: 'الأبعاد',
      description: 'تعيين الأبعاد للطبقة.',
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
      title: 'מימדים',
      description: 'הגדר את המימדים לשכבה.',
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
  selector: 'docs-popover-rtl-demo',
  imports: [Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, PopupLazy],
  template: `
    <div class="grid gap-4" [attr.dir]="dir()">
      @for (row of rows; track $index) {
        <div class="flex flex-wrap justify-center gap-2">
          @for (side of row; track side) {
            <ng-container t0Popover>
              <button t0PopoverTrigger variant="outline">{{ t()[side] }}</button>
              <div t0PopoverContent [side]="side" [attr.dir]="dir()">
                <ng-container *t0PopupLazy>
                  <div t0PopoverHeader>
                    <h2 t0PopoverTitle>{{ t().title }}</h2>
                    <p t0PopoverDescription>{{ t().description }}</p>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          }
        </div>
      }
    </div>
  `,
})
export class PopoverRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly rows = [
    ['left', 'top', 'bottom', 'right'],
    ['inline-start', 'inline-end'],
  ] as const;
}
