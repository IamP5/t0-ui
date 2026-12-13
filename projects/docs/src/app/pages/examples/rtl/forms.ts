import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Card, CardContent } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Slider } from '@/components/ui/slider/slider';
import { Switch } from '@/components/ui/switch/switch';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import { SiteIcon } from '../../../site/icons';
import { tablerMinus, tablerPlus } from './icons';
import { formatNumber, injectRtl } from './language';

const fieldDemoText = {
  ar: {
    locale: 'ar-SA',
    paymentMethod: 'طريقة الدفع',
    secureEncrypted: 'جميع المعاملات آمنة ومشفرة',
    nameOnCard: 'الاسم على البطاقة',
    namePlaceholder: 'أحمد محمد',
    cardNumber: 'رقم البطاقة',
    cardDescription: 'أدخل رقمك المكون من 16 رقمًا.',
    cvv: 'رمز الأمان',
    month: 'الشهر',
    year: 'السنة',
    billingAddress: 'عنوان الفواتير',
    billingDescription: 'عنوان الفواتير المرتبط بطريقة الدفع الخاصة بك',
    sameAsShipping: 'نفس عنوان الشحن',
    comments: 'تعليقات',
    commentsPlaceholder: 'أضف أي تعليقات إضافية',
    submit: 'إرسال',
    cancel: 'إلغاء',
  },
  he: {
    locale: 'he-IL',
    paymentMethod: 'אמצעי תשלום',
    secureEncrypted: 'כל העסקאות מאובטחות ומוצפנות',
    nameOnCard: 'שם על הכרטיס',
    namePlaceholder: 'ישראל ישראלי',
    cardNumber: 'מספר כרטיס',
    cardDescription: 'הזן את המספר בן 16 הספרות שלך.',
    cvv: 'קוד אבטחה',
    month: 'חודש',
    year: 'שנה',
    billingAddress: 'כתובת לחיוב',
    billingDescription: 'כתובת החיוב המשויכת לאמצעי התשלום שלך',
    sameAsShipping: 'זהה לכתובת המשלוח',
    comments: 'הערות',
    commentsPlaceholder: 'הוסף הערות נוספות',
    submit: 'שלח',
    cancel: 'ביטול',
  },
};

// Upstream's examples/rtl/components/field-demo.tsx.
@Component({
  selector: 'docs-rtl-field-demo',
  imports: [
    Button,
    Checkbox,
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl" class="w-full max-w-md rounded-lg border p-6">
      <form (submit)="$event.preventDefault()">
        <div t0FieldGroup>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>{{ t().paymentMethod }}</legend>
            <p t0FieldDescription>{{ t().secureEncrypted }}</p>
            <div t0FieldGroup>
              <div t0Field>
                <label t0FieldLabel for="rtl-card-name">{{ t().nameOnCard }}</label>
                <input t0Input id="rtl-card-name" [placeholder]="t().namePlaceholder" required />
              </div>
              <div class="grid grid-cols-3 gap-4">
                <div t0Field class="col-span-2">
                  <label t0FieldLabel for="rtl-card-number">{{ t().cardNumber }}</label>
                  <input t0Input id="rtl-card-number" [placeholder]="cardPlaceholder()" required />
                  <p t0FieldDescription>{{ t().cardDescription }}</p>
                </div>
                <div t0Field class="col-span-1">
                  <label t0FieldLabel for="rtl-cvv">{{ t().cvv }}</label>
                  <input t0Input id="rtl-cvv" [placeholder]="cvvPlaceholder()" required />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div t0Field>
                  <label t0FieldLabel>{{ t().month }}</label>
                  <ng-container t0Select>
                    <button t0SelectTrigger id="rtl-exp-month"><span t0SelectValue placeholder="MM"></span></button>
                    <div t0SelectContent dir="rtl" [attr.data-lang]="lang()">
                      <ng-container *t0PopupLazy>
                        <div t0SelectGroup>
                          @for (item of months(); track item.value) {
                            <div t0SelectItem [value]="item.value" [label]="item.label">{{ item.label }}</div>
                          }
                        </div>
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel>{{ t().year }}</label>
                  <ng-container t0Select>
                    <button t0SelectTrigger id="rtl-exp-year"><span t0SelectValue placeholder="YYYY"></span></button>
                    <div t0SelectContent dir="rtl" [attr.data-lang]="lang()">
                      <ng-container *t0PopupLazy>
                        <div t0SelectGroup>
                          @for (item of years(); track item.value) {
                            <div t0SelectItem [value]="item.value" [label]="item.label">{{ item.label }}</div>
                          }
                        </div>
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
              </div>
            </div>
          </fieldset>
          <div t0FieldSeparator></div>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>{{ t().billingAddress }}</legend>
            <p t0FieldDescription>{{ t().billingDescription }}</p>
            <div t0FieldGroup>
              <div t0Field orientation="horizontal">
                <button t0Checkbox id="rtl-same-as-shipping" defaultChecked></button>
                <label t0FieldLabel for="rtl-same-as-shipping" class="font-normal">{{ t().sameAsShipping }}</label>
              </div>
            </div>
          </fieldset>
          <div t0FieldSeparator></div>
          <fieldset t0FieldSet>
            <div t0FieldGroup>
              <div t0Field>
                <label t0FieldLabel for="rtl-comments">{{ t().comments }}</label>
                <textarea t0Textarea id="rtl-comments" [placeholder]="t().commentsPlaceholder" class="resize-none"></textarea>
              </div>
            </div>
          </fieldset>
          <div t0Field orientation="horizontal">
            <button t0Button type="submit">{{ t().submit }}</button>
            <button t0Button variant="outline" type="button">{{ t().cancel }}</button>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class RtlFieldDemo {
  readonly #rtl = injectRtl(fieldDemoText);
  protected readonly lang = this.#rtl.lang;
  protected readonly t = this.#rtl.t;

  protected readonly cardPlaceholder = computed(() => {
    const format = (n: number) => formatNumber(n, this.t().locale, { useGrouping: false });
    return `${format(1234)} ${format(5678)} ${format(9012)} ${format(3456)}`;
  });
  protected readonly cvvPlaceholder = computed(() => formatNumber(123, this.t().locale, { useGrouping: false }));
  protected readonly months = computed(() =>
    Array.from({ length: 12 }, (_, i) => ({
      value: String(i + 1).padStart(2, '0'),
      label: formatNumber(i + 1, this.t().locale, { minimumIntegerDigits: 2, useGrouping: false }),
    })),
  );
  protected readonly years = computed(() =>
    Array.from({ length: 6 }, (_, i) => ({
      value: String(2024 + i),
      label: formatNumber(2024 + i, this.t().locale, { useGrouping: false }),
    })),
  );
}

const sliderText = {
  ar: { locale: 'ar-SA', title: 'نطاق السعر', description: 'حدد نطاق ميزانيتك', ariaLabel: 'نطاق السعر', currency: '﷼' },
  he: { locale: 'he-IL', title: 'טווח מחירים', description: 'הגדר את טווח התקציב שלך', ariaLabel: 'טווח מחירים', currency: '₪' },
};

// Upstream's examples/rtl/components/field-slider.tsx.
@Component({
  selector: 'docs-rtl-field-slider',
  imports: [Field, FieldDescription, FieldTitle, Slider],
  host: { class: 'contents' },
  template: `
    <div t0Field dir="rtl">
      <div t0FieldTitle>{{ t().title }}</div>
      <p t0FieldDescription>
        {{ t().description }} ({{ t().currency }}<span class="font-medium tabular-nums">{{ low() }}</span> -
        <span class="font-medium tabular-nums">{{ high() }}</span>).
      </p>
      <!-- The slider puts a hidden input after itself. This box keeps it out of the field's own
      children, so the description stays second to last and the field's rule pulls it up 4px. -->
      <div class="contents">
        <div
          t0Slider
          [value]="value()"
          (valueChange)="setValue($event)"
          [max]="1000"
          [min]="0"
          [step]="10"
          class="mt-2 w-full"
          [aria-label]="t().ariaLabel"
        ></div>
      </div>
    </div>
  `,
})
export class RtlFieldSlider {
  protected readonly t = injectRtl(sliderText).t;
  protected readonly value = signal<readonly number[]>([200, 800]);
  protected readonly low = computed(() => formatNumber(this.value()[0], this.t().locale));
  protected readonly high = computed(() => formatNumber(this.value()[1], this.t().locale));

  protected setValue(value: number | readonly number[]): void {
    if (Array.isArray(value)) this.value.set(value);
  }
}

const checkboxText = { ar: { terms: 'أوافق على الشروط والأحكام' }, he: { terms: 'אני מסכים לתנאים וההגבלות' } };

// Upstream's examples/rtl/components/field-checkbox.tsx.
@Component({
  selector: 'docs-rtl-field-checkbox',
  imports: [Checkbox, Field, FieldLabel],
  host: { class: 'contents' },
  template: `
    <div dir="rtl">
      <label t0FieldLabel for="checkbox-demo-rtl">
        <div t0Field orientation="horizontal">
          <button t0Checkbox id="checkbox-demo-rtl" defaultChecked></button>
          <label t0FieldLabel for="checkbox-demo-rtl" class="line-clamp-1">{{ t().terms }}</label>
        </div>
      </label>
    </div>
  `,
})
export class RtlFieldCheckbox {
  protected readonly t = injectRtl(checkboxText).t;
}

const hearText = {
  ar: {
    legend: 'كيف سمعت عنا؟',
    description: 'اختر الخيار الذي يصف أفضل طريقة سمعت عنا من خلالها.',
    socialMedia: 'التواصل الاجتماعي',
    searchEngine: 'البحث',
    referral: 'إحالة',
    other: 'أخرى',
  },
  he: {
    legend: 'איך שמעת עלינו?',
    description: 'בחר את האפשרות שמתארת בצורה הטובה ביותר כיצד שמעת עלינו.',
    socialMedia: 'חברתיות',
    searchEngine: 'חיפוש',
    referral: 'הפניה',
    other: 'אחר',
  },
};

// Upstream's examples/rtl/components/field-hear.tsx.
@Component({
  selector: 'docs-rtl-field-hear',
  imports: [Card, CardContent, Checkbox, Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle],
  host: { class: 'contents' },
  template: `
    <div dir="rtl">
      <div t0Card class="border-0 py-4 shadow-none">
        <div t0CardContent class="px-4">
          <form (submit)="$event.preventDefault()">
            <div t0FieldGroup>
              <fieldset t0FieldSet class="gap-4">
                <legend t0FieldLegend>{{ t().legend }}</legend>
                <p t0FieldDescription class="line-clamp-1">{{ t().description }}</p>
                <div t0FieldGroup class="flex flex-row flex-wrap gap-2 [--radius:9999rem]">
                  @for (option of options(); track option.value) {
                    <label t0FieldLabel [attr.for]="'rtl-' + option.value" class="w-fit!">
                      <div
                        t0Field
                        orientation="horizontal"
                        class="gap-1.5 overflow-hidden px-3! py-1.5! transition-all duration-100 ease-linear group-has-data-[state=checked]/field-label:px-2!"
                      >
                        <button
                          t0Checkbox
                          [value]="option.value"
                          [id]="'rtl-' + option.value"
                          [defaultChecked]="option.value === 'social-media'"
                          class="-ms-6 translate-x-1 rounded-full transition-all duration-100 ease-linear data-checked:ms-0 data-checked:translate-x-0"
                        ></button>
                        <div t0FieldTitle>{{ option.label }}</div>
                      </div>
                    </label>
                  }
                </div>
              </fieldset>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class RtlFieldHear {
  protected readonly t = injectRtl(hearText).t;
  protected readonly options = computed(() => {
    const t = this.t();
    return [
      { label: t.socialMedia, value: 'social-media' },
      { label: t.searchEngine, value: 'search-engine' },
      { label: t.referral, value: 'referral' },
      { label: t.other, value: 'other' },
    ];
  });
}

const appearanceText = {
  ar: {
    computeEnvironment: 'بيئة الحوسبة',
    computeDescription: 'اختر بيئة الحوسبة لمجموعتك.',
    kubernetes: 'كوبرنيتس',
    kubernetesDescription: 'تشغيل أحمال عمل GPU على مجموعة مُهيأة بـ K8s. هذا هو الافتراضي.',
    virtualMachine: 'جهاز افتراضي',
    vmDescription: 'الوصول إلى مجموعة VM مُهيأة لتشغيل أحمال العمل. (قريبًا)',
    numberOfGpus: 'عدد وحدات GPU',
    gpuDescription: 'يمكنك إضافة المزيد لاحقًا.',
    decrement: 'إنقاص',
    increment: 'زيادة',
    wallpaperTinting: 'تلوين الخلفية',
    wallpaperDescription: 'السماح بتلوين الخلفية.',
  },
  he: {
    computeEnvironment: 'סביבת מחשוב',
    computeDescription: 'בחר את סביבת המחשוב לאשכול שלך.',
    kubernetes: 'קוברנטיס',
    kubernetesDescription: 'הפעל עומסי עבודה של GPU באשכול מוגדר K8s. זו ברירת המחדל.',
    virtualMachine: 'מכונה וירטואלית',
    vmDescription: 'גש לאשכול VM מוגדר להפעלת עומסי עבודה. (בקרוב)',
    numberOfGpus: 'מספר GPUs',
    gpuDescription: 'תוכל להוסיף עוד מאוחר יותר.',
    decrement: 'הפחת',
    increment: 'הגדל',
    wallpaperTinting: 'צביעת טפט',
    wallpaperDescription: 'אפשר לטפט להיצבע.',
  },
};

// Upstream's examples/rtl/components/appearance-settings.tsx.
@Component({
  selector: 'docs-rtl-appearance-settings',
  imports: [
    Button,
    ButtonGroup,
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
    FieldTitle,
    Input,
    Radio,
    RadioGroup,
    SiteIcon,
    Switch,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl">
      <fieldset t0FieldSet>
        <div t0FieldGroup>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>{{ t().computeEnvironment }}</legend>
            <p t0FieldDescription>{{ t().computeDescription }}</p>
            <div t0RadioGroup defaultValue="kubernetes" [attr.aria-label]="t().computeEnvironment">
              <label t0FieldLabel for="rtl-kubernetes">
                <div t0Field orientation="horizontal">
                  <div t0FieldContent>
                    <div t0FieldTitle>{{ t().kubernetes }}</div>
                    <p t0FieldDescription>{{ t().kubernetesDescription }}</p>
                  </div>
                  <button t0Radio value="kubernetes" id="rtl-kubernetes" [attr.aria-label]="t().kubernetes"></button>
                </div>
              </label>
              <label t0FieldLabel for="rtl-vm">
                <div t0Field orientation="horizontal">
                  <div t0FieldContent>
                    <div t0FieldTitle>{{ t().virtualMachine }}</div>
                    <p t0FieldDescription>{{ t().vmDescription }}</p>
                  </div>
                  <button t0Radio value="vm" id="rtl-vm" [attr.aria-label]="t().virtualMachine"></button>
                </div>
              </label>
            </div>
          </fieldset>
          <div t0FieldSeparator></div>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <label t0FieldLabel for="rtl-gpu-count">{{ t().numberOfGpus }}</label>
              <p t0FieldDescription>{{ t().gpuDescription }}</p>
            </div>
            <div t0ButtonGroup>
              <input
                t0Input
                id="rtl-gpu-count"
                [value]="gpuCountText()"
                (valueChange)="setGpuCount($event)"
                size="3"
                class="h-7 w-14! font-mono"
                maxlength="3"
              />
              <button
                t0Button
                variant="outline"
                size="icon-sm"
                type="button"
                [attr.aria-label]="t().decrement"
                (action)="adjust(-1)"
                [disabled]="gpuCount() <= 1"
              >
                <svg [siteIcon]="minus"></svg>
              </button>
              <button
                t0Button
                variant="outline"
                size="icon-sm"
                type="button"
                [attr.aria-label]="t().increment"
                (action)="adjust(1)"
                [disabled]="gpuCount() >= 99"
              >
                <svg [siteIcon]="plus"></svg>
              </button>
            </div>
          </div>
          <div t0FieldSeparator></div>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <label t0FieldLabel for="rtl-tinting">{{ t().wallpaperTinting }}</label>
              <p t0FieldDescription>{{ t().wallpaperDescription }}</p>
            </div>
            <button t0Switch id="rtl-tinting" defaultChecked></button>
          </div>
        </div>
      </fieldset>
    </div>
  `,
})
export class RtlAppearanceSettings {
  protected readonly t = injectRtl(appearanceText).t;
  protected readonly minus = tablerMinus;
  protected readonly plus = tablerPlus;
  protected readonly gpuCount = signal(8);
  protected readonly gpuCountText = computed(() => String(this.gpuCount()));

  protected adjust(adjustment: number): void {
    this.gpuCount.update((count) => Math.max(1, Math.min(99, count + adjustment)));
  }

  protected setGpuCount(text: string): void {
    const value = parseInt(text, 10);
    if (!isNaN(value) && value >= 1 && value <= 99) this.gpuCount.set(value);
  }
}
