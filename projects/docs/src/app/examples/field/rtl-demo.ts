import { Component, computed } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea/textarea';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'] as const;
const YEARS = ['2024', '2025', '2026', '2027', '2028', '2029'] as const;
const ARABIC_MONTHS = ['٠١', '٠٢', '٠٣', '٠٤', '٠٥', '٠٦', '٠٧', '٠٨', '٠٩', '١٠', '١١', '١٢'];

type Strings = {
  paymentMethod: string;
  secureTransactions: string;
  nameOnCard: string;
  cardNumber: string;
  cardNumberDescription: string;
  month: string;
  year: string;
  cvv: string;
  monthPlaceholder: string;
  billingAddress: string;
  billingAddressDescription: string;
  sameAsShipping: string;
  comments: string;
  commentsPlaceholder: string;
  submit: string;
  cancel: string;
};

const translations: Translations<Strings> = {
  en: {
    dir: 'ltr',
    values: {
      paymentMethod: 'Payment Method',
      secureTransactions: 'All transactions are secure and encrypted',
      nameOnCard: 'Name on Card',
      cardNumber: 'Card Number',
      cardNumberDescription: 'Enter your 16-digit card number',
      month: 'Month',
      year: 'Year',
      cvv: 'CVV',
      monthPlaceholder: 'MM',
      billingAddress: 'Billing Address',
      billingAddressDescription: 'The billing address associated with your payment method',
      sameAsShipping: 'Same as shipping address',
      comments: 'Comments',
      commentsPlaceholder: 'Add any additional comments',
      submit: 'Submit',
      cancel: 'Cancel',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      paymentMethod: 'طريقة الدفع',
      secureTransactions: 'جميع المعاملات آمنة ومشفرة',
      nameOnCard: 'الاسم على البطاقة',
      cardNumber: 'رقم البطاقة',
      cardNumberDescription: 'أدخل رقم البطاقة المكون من 16 رقمًا',
      month: 'الشهر',
      year: 'السنة',
      cvv: 'CVV',
      monthPlaceholder: 'ش.ش',
      billingAddress: 'عنوان الفوترة',
      billingAddressDescription: 'عنوان الفوترة المرتبط بطريقة الدفع الخاصة بك',
      sameAsShipping: 'نفس عنوان الشحن',
      comments: 'تعليقات',
      commentsPlaceholder: 'أضف أي تعليقات إضافية',
      submit: 'إرسال',
      cancel: 'إلغاء',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      paymentMethod: 'אמצעי תשלום',
      secureTransactions: 'כל העסקאות מאובטחות ומוצפנות',
      nameOnCard: 'שם על הכרטיס',
      cardNumber: 'מספר כרטיס',
      cardNumberDescription: 'הזן את מספר הכרטיס בן 16 הספרות שלך',
      month: 'חודש',
      year: 'שנה',
      cvv: 'CVV',
      monthPlaceholder: 'MM',
      billingAddress: 'כתובת חיוב',
      billingAddressDescription: 'כתובת החיוב המשויכת לאמצעי התשלום שלך',
      sameAsShipping: 'זהה לכתובת המשלוח',
      comments: 'הערות',
      commentsPlaceholder: 'הוסף הערות נוספות',
      submit: 'שלח',
      cancel: 'בטל',
    },
  },
};

@Component({
  selector: 'docs-field-rtl-demo',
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
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  template: `
    <div class="w-full max-w-md py-6" [attr.dir]="dir()">
      <form (submit)="$event.preventDefault()">
        <div t0FieldGroup>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>{{ t().paymentMethod }}</legend>
            <p t0FieldDescription>{{ t().secureTransactions }}</p>
            <div t0FieldGroup>
              <div t0Field>
                <label t0FieldLabel>{{ t().nameOnCard }}</label>
                <input t0Input placeholder="Evil Rabbit" required />
              </div>
              <div t0Field>
                <label t0FieldLabel>{{ t().cardNumber }}</label>
                <input t0Input placeholder="1234 5678 9012 3456" required />
                <p t0FieldDescription>{{ t().cardNumberDescription }}</p>
              </div>
              <div class="grid grid-cols-3 gap-4">
                <div t0Field>
                  <label t0FieldLabel>{{ t().month }}</label>
                  <ng-container t0Select>
                    <button t0SelectTrigger><span t0SelectValue [placeholder]="t().monthPlaceholder"></span></button>
                    <div t0SelectContent [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
                      <div t0SelectGroup>
                        @for (month of months(); track month.value) {
                          <div t0SelectItem [value]="month.value" [label]="month.label">{{ month.label }}</div>
                        }
                      </div>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel>{{ t().year }}</label>
                  <ng-container t0Select>
                    <button t0SelectTrigger><span t0SelectValue placeholder="YYYY"></span></button>
                    <div t0SelectContent [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
                      <div t0SelectGroup>
                        @for (year of years; track year) {
                          <div t0SelectItem [value]="year">{{ year }}</div>
                        }
                      </div>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel>{{ t().cvv }}</label>
                  <input t0Input placeholder="123" required />
                </div>
              </div>
            </div>
          </fieldset>
          <div t0FieldSeparator></div>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>{{ t().billingAddress }}</legend>
            <p t0FieldDescription>{{ t().billingAddressDescription }}</p>
            <div t0FieldGroup>
              <div t0Field orientation="horizontal">
                <button t0Checkbox defaultChecked></button>
                <label t0FieldLabel class="font-normal">{{ t().sameAsShipping }}</label>
              </div>
            </div>
          </fieldset>
          <fieldset t0FieldSet>
            <div t0FieldGroup>
              <div t0Field>
                <label t0FieldLabel>{{ t().comments }}</label>
                <textarea t0Textarea [placeholder]="t().commentsPlaceholder" class="resize-none"></textarea>
              </div>
            </div>
          </fieldset>
          <div t0Field orientation="horizontal">
            <button t0Button type="submit" data-agent-confirm="Submits the payment details">
              {{ t().submit }}
            </button>
            <button t0Button variant="outline" type="button">{{ t().cancel }}</button>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class FieldRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly years = YEARS;
  protected readonly months = computed(() =>
    MONTHS.map((value, index) => ({
      value,
      label: this.language() === 'ar' ? ARABIC_MONTHS[index] : value,
    })),
  );
}
