import { Component, inject, input } from '@angular/core';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Separator } from '@/components/ui/separator/separator';
import { PopupLazy } from '@/lib/popup';
import { SiteIcon, type SiteIconData } from '../../site/icons';
import { LANGUAGES, PreviewLanguage } from './language';

const tablerAlertCircle: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 8v4', 'M12 16h.01'] };

// What upstream's ComponentPreviewTabs draws in the bar over a right-to-left preview: its
// LanguageSelector, and a note on the translations. The bar itself is the frame's, so the frame
// keeps its height while this loads.
@Component({
  selector: 'docs-preview-language-bar',
  imports: [Popover, PopoverContent, PopoverTrigger, PopupLazy, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Separator, SiteIcon],
  host: { class: 'contents' },
  template: `
    <ng-container t0Select [items]="languages" [value]="preview.language()" (valueChange)="preview.language.set($event)">
      <button t0SelectTrigger size="sm" class="w-36" dir="ltr" data-name="language-selector" [attr.aria-label]="'Language of ' + label()">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent dir="ltr" [alignItemWithTrigger]="true" class="data-open:animate-none data-closed:animate-none">
        <ng-container *t0PopupLazy>
          <div t0SelectGroup>
            @for (language of languages; track language.value) {
              <div t0SelectItem [value]="language.value">{{ language.label }}</div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="ghost" size="icon-sm" class="ml-auto size-7" [attr.aria-label]="'About the translations of ' + label()">
        <svg [siteIcon]="alertCircle" />
      </button>
      <div t0PopoverContent side="bottom" align="end" class="w-56 text-xs">
        <ng-container *t0PopupLazy>
          <div>I used AI to translate the text for demonstration purposes. It's not perfect and may contain errors.</div>
          <div t0Separator class="-mx-2.5 w-auto!"></div>
          <div data-lang="ar">لقد استخدمت الذكاء الاصطناعي لترجمة النص للأغراض التجريبية فقط. قد لا تكون الترجمة دقيقة وقد تحتوي على أخطاء.</div>
          <div t0Separator class="-mx-2.5 w-auto!"></div>
          <div data-lang="he">השתמשתי בבינה מלאכותית כדי לתרגם את הטקסט למטרות הדגמה. זה לא מושלם ויכול להכיל שגיאות.</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PreviewLanguageBar {
  /** The frame's label, so the selector has a name no other frame of the page uses. */
  readonly label = input.required<string>();

  protected readonly preview = inject(PreviewLanguage);
  protected readonly languages = [...LANGUAGES];
  protected readonly alertCircle = tablerAlertCircle;
}
