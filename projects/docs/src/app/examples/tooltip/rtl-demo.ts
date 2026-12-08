import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  content: string;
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
      content: 'Add to library',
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
      content: 'إضافة إلى المكتبة',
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
      content: 'הוסף לספרייה',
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
  selector: 'docs-tooltip-rtl-demo',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="grid gap-4" [attr.dir]="dir()">
      @for (row of rows; track $index) {
        <div class="flex flex-wrap justify-center gap-2">
          @for (side of row; track side) {
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="outline">{{ t()[side] }}</button>
              <div t0TooltipContent [side]="side" [attr.dir]="dir()">{{ t().content }}</div>
            </ng-container>
          }
        </div>
      }
    </div>
  `,
})
export class TooltipRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly rows = [
    ['left', 'top', 'bottom', 'right'],
    ['inline-start', 'inline-end'],
  ] as const;
}
