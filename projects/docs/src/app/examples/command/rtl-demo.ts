import { Component } from '@angular/core';
import {
  LucideCalculator,
  LucideCalendar,
  LucideCreditCard,
  LucideFaceSlightlySmiling,
  LucideSettings,
  LucideUser,
} from '@lucide/angular';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command/command';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  placeholder: string;
  empty: string;
  suggestions: string;
  calendar: string;
  searchEmoji: string;
  calculator: string;
  settings: string;
  profile: string;
  billing: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      placeholder: 'Type a command or search...',
      empty: 'No results found.',
      suggestions: 'Suggestions',
      calendar: 'Calendar',
      searchEmoji: 'Search Emoji',
      calculator: 'Calculator',
      settings: 'Settings',
      profile: 'Profile',
      billing: 'Billing',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      placeholder: 'اكتب أمرًا أو ابحث...',
      empty: 'لم يتم العثور على نتائج.',
      suggestions: 'اقتراحات',
      calendar: 'التقويم',
      searchEmoji: 'البحث عن الرموز التعبيرية',
      calculator: 'الآلة الحاسبة',
      settings: 'الإعدادات',
      profile: 'الملف الشخصي',
      billing: 'الفوترة',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      placeholder: 'הקלד פקודה או חפש...',
      empty: 'לא נמצאו תוצאות.',
      suggestions: 'הצעות',
      calendar: 'לוח שנה',
      searchEmoji: "חפש אמוג'י",
      calculator: 'מחשבון',
      settings: 'הגדרות',
      profile: 'פרופיל',
      billing: 'חיוב',
    },
  },
};

@Component({
  selector: 'docs-command-rtl-demo',
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
    LucideCalculator,
    LucideCalendar,
    LucideCreditCard,
    LucideFaceSlightlySmiling,
    LucideSettings,
    LucideUser,
  ],
  template: `
    <div t0Command class="max-w-sm rounded-lg border" [attr.dir]="dir()">
      <div t0CommandInput [placeholder]="t().placeholder"></div>
      <div t0CommandEmpty>{{ t().empty }}</div>
      <div t0CommandList>
        <div t0CommandGroup [heading]="t().suggestions">
          <div t0CommandItem value="calendar">
            <svg lucideCalendar />
            <span>{{ t().calendar }}</span>
          </div>
          <div t0CommandItem value="emoji">
            <svg lucideFaceSlightlySmiling />
            <span>{{ t().searchEmoji }}</span>
          </div>
          <div t0CommandItem value="calculator" disabled>
            <svg lucideCalculator />
            <span>{{ t().calculator }}</span>
          </div>
        </div>
        <div t0CommandSeparator></div>
        <div t0CommandGroup [heading]="t().settings">
          <div t0CommandItem value="profile">
            <svg lucideUser />
            <span>{{ t().profile }}</span>
            <span t0CommandShortcut>⌘P</span>
          </div>
          <div t0CommandItem value="billing">
            <svg lucideCreditCard />
            <span>{{ t().billing }}</span>
            <span t0CommandShortcut>⌘B</span>
          </div>
          <div t0CommandItem value="settings">
            <svg lucideSettings />
            <span>{{ t().settings }}</span>
            <span t0CommandShortcut>⌘S</span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CommandRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
