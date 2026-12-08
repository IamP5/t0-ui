import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
import { injectTranslation, type Translations } from '../../docs/preview/language';

type Words = Readonly<Record<'label' | 'question1' | 'answer1' | 'question2' | 'answer2' | 'question3' | 'answer3', string>>;

const translations: Translations<Words> = {
  en: {
    dir: 'ltr',
    values: {
      label: 'Account questions',
      question1: 'How do I reset my password?',
      answer1:
        "Click on 'Forgot Password' on the login page, enter your email address, and we'll send you a link to reset your password.",
      question2: 'Can I change my subscription plan?',
      answer2:
        'Yes, you can upgrade or downgrade your plan at any time from your account settings. Changes will be reflected in your next billing cycle.',
      question3: 'What payment methods do you accept?',
      answer3:
        'We accept all major credit cards, PayPal, and bank transfers. All payments are processed securely through our payment partners.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      label: 'أسئلة الحساب',
      question1: 'كيف يمكنني إعادة تعيين كلمة المرور؟',
      answer1:
        "انقر على 'نسيت كلمة المرور' في صفحة تسجيل الدخول، أدخل عنوان بريدك الإلكتروني، وسنرسل لك رابطًا لإعادة تعيين كلمة المرور. سينتهي صلاحية الرابط خلال 24 ساعة.",
      question2: 'هل يمكنني تغيير خطة الاشتراك الخاصة بي؟',
      answer2: 'نعم، يمكنك ترقية أو تخفيض خطتك في أي وقت من إعدادات حسابك. ستظهر التغييرات في دورة الفوترة التالية.',
      question3: 'ما هي طرق الدفع التي تقبلونها؟',
      answer3:
        'نقبل جميع بطاقات الائتمان الرئيسية و PayPal والتحويلات المصرفية. تتم معالجة جميع المدفوعات بأمان من خلال شركاء الدفع لدينا.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      label: 'שאלות על החשבון',
      question1: 'איך אני מאפס את הסיסמה שלי?',
      answer1:
        "לחץ על 'שכחתי סיסמה' בעמוד ההתחברות, הזן את כתובת האימייל שלך, ונשלח לך קישור לאיפוס הסיסמה. הקישור יפוג תוך 24 שעות.",
      question2: 'האם אני יכול לשנות את תוכנית המנוי שלי?',
      answer2:
        'כן, אתה יכול לשדרג או להוריד את התוכנית שלך בכל עת מההגדרות של החשבון שלך. השינויים יבואו לידי ביטוי במחזור החיוב הבא.',
      question3: 'אילו אמצעי תשלום אתם מקבלים?',
      answer3: 'אנו מקבלים כרטיסי אשראי, PayPal והעברות בנקאיות.',
    },
  },
};

const items = [
  { value: 'item-1', question: 'question1', answer: 'answer1' },
  { value: 'item-2', question: 'question2', answer: 'answer2' },
  { value: 'item-3', question: 'question3', answer: 'answer3' },
] as const;

@Component({
  selector: 'docs-accordion-rtl-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion [attr.aria-label]="t().label" [attr.dir]="dir()" [defaultValue]="['item-1']" class="max-w-md">
      @for (item of items; track item.value) {
        <div t0AccordionItem [value]="item.value">
          <h3 t0AccordionHeader>
            <button t0AccordionTrigger>{{ t()[item.question] }}</button>
          </h3>
          <div t0AccordionPanel>{{ t()[item.answer] }}</div>
        </div>
      }
    </div>
  `,
})
export class AccordionRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly items = items;
}
