import { Component, computed, input } from '@angular/core';
import { LucideArrowRight, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

type Language = 'en' | 'ar' | 'he';

const translations = {
  en: { dir: 'ltr', values: { button: 'Button', submit: 'Submit', delete: 'Delete', loading: 'Loading' } },
  ar: { dir: 'rtl', values: { button: 'زر', submit: 'إرسال', delete: 'حذف', loading: 'جاري التحميل' } },
  he: { dir: 'rtl', values: { button: 'כפתור', submit: 'שלח', delete: 'מחק', loading: 'טוען' } },
} as const;

@Component({
  selector: 'docs-button-rtl-demo',
  imports: [Button, LucideArrowRight, LucidePlus, Spinner],
  template: `
    <div class="flex flex-wrap items-center gap-2 md:flex-row" [attr.dir]="dir()">
      <button t0Button variant="outline">{{ t().button }}</button>
      <button t0Button variant="destructive">{{ t().delete }}</button>
      <button t0Button variant="outline">
        {{ t().submit }}
        <svg lucideArrowRight class="rtl:rotate-180" data-icon="inline-end" />
      </button>
      <button t0Button variant="outline" size="icon" aria-label="Add">
        <svg lucidePlus />
      </button>
      <button t0Button variant="secondary" disabled><svg t0Spinner data-icon="inline-start" /> {{ t().loading }}</button>
    </div>
  `,
})
export class ButtonRtlDemo {
  /** Upstream's preview frame picks this with its language selector, Arabic first. */
  readonly language = input<Language>('ar');

  protected readonly dir = computed(() => translations[this.language()].dir);
  protected readonly t = computed(() => translations[this.language()].values);
}
