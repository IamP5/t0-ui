import { Component, signal } from '@angular/core';
import {
  LucideArchive,
  LucideArrowLeft,
  LucideCalendarPlus,
  LucideClock,
  LucideEllipsis,
  LucideListFilter,
  LucideMailCheck,
  LucideTag,
  LucideTrash,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  archive: string;
  report: string;
  snooze: string;
  markAsRead: string;
  addToCalendar: string;
  addToList: string;
  labelAs: string;
  personal: string;
  work: string;
  other: string;
  trash: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      archive: 'Archive',
      report: 'Report',
      snooze: 'Snooze',
      markAsRead: 'Mark as Read',
      addToCalendar: 'Add to Calendar',
      addToList: 'Add to List',
      labelAs: 'Label As...',
      personal: 'Personal',
      work: 'Work',
      other: 'Other',
      trash: 'Trash',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      archive: 'أرشفة',
      report: 'تقرير',
      snooze: 'تأجيل',
      markAsRead: 'وضع علامة كمقروء',
      addToCalendar: 'إضافة إلى التقويم',
      addToList: 'إضافة إلى القائمة',
      labelAs: 'تصنيف كـ...',
      personal: 'شخصي',
      work: 'عمل',
      other: 'آخر',
      trash: 'سلة المهملات',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      archive: 'ארכיון',
      report: 'דוח',
      snooze: 'דחה',
      markAsRead: 'סמן כנקרא',
      addToCalendar: 'הוסף ליומן',
      addToList: 'הוסף לרשימה',
      labelAs: 'תייג כ...',
      personal: 'אישי',
      work: 'עבודה',
      other: 'אחר',
      trash: 'פח',
    },
  },
};

@Component({
  selector: 'docs-button-group-rtl-demo',
  imports: [
    Button,
    ButtonGroup,
    LucideArchive,
    LucideArrowLeft,
    LucideCalendarPlus,
    LucideClock,
    LucideEllipsis,
    LucideListFilter,
    LucideMailCheck,
    LucideTag,
    LucideTrash,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div [attr.dir]="dir()">
      <div t0ButtonGroup>
        <div t0ButtonGroup class="hidden sm:flex">
          <button t0Button variant="outline" size="icon" aria-label="Go Back"><svg lucideArrowLeft class="rtl:rotate-180" /></button>
        </div>
        <div t0ButtonGroup>
          <button t0Button variant="outline">{{ t().archive }}</button>
          <button t0Button variant="outline">{{ t().report }}</button>
        </div>
        <div t0ButtonGroup>
          <button t0Button variant="outline">{{ t().snooze }}</button>
          <ng-container t0Menu>
            <button t0MenuTrigger variant="outline" size="icon" aria-label="More Options"><svg lucideEllipsis /></button>
            <div
              t0MenuContent
              [align]="dir() === 'rtl' ? 'start' : 'end'"
              [attr.data-lang]="dir() === 'rtl' ? language() : null"
              class="w-40"
            >
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="read"><svg lucideMailCheck /> {{ t().markAsRead }}</div>
                  <div t0MenuItem value="archive"><svg lucideArchive /> {{ t().archive }}</div>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="snooze"><svg lucideClock /> {{ t().snooze }}</div>
                  <div t0MenuItem value="calendar"><svg lucideCalendarPlus /> {{ t().addToCalendar }}</div>
                  <div t0MenuItem value="list"><svg lucideListFilter /> {{ t().addToList }}</div>
                  <ng-container t0MenuSub>
                    <div t0MenuSubTrigger><svg lucideTag /> {{ t().labelAs }}</div>
                    <div t0MenuSubContent [attr.data-lang]="dir() === 'rtl' ? language() : null">
                      <div t0MenuRadioGroup [value]="label()" (valueChange)="label.set($event)">
                        <div t0MenuRadioItem value="personal">{{ t().personal }}</div>
                        <div t0MenuRadioItem value="work">{{ t().work }}</div>
                        <div t0MenuRadioItem value="other">{{ t().other }}</div>
                      </div>
                    </div>
                  </ng-container>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="trash" variant="destructive" data-agent-confirm="Moves the conversation to the trash">
                    <svg lucideTrash /> {{ t().trash }}
                  </div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class ButtonGroupRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly label = signal('personal');
}
