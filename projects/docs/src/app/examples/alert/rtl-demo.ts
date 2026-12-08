import { Component } from '@angular/core';
import { LucideCircleCheck, LucideInfo } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  paymentTitle: string;
  paymentDescription: string;
  featureTitle: string;
  featureDescription: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      paymentTitle: 'Payment successful',
      paymentDescription: 'Your payment of $29.99 has been processed. A receipt has been sent to your email address.',
      featureTitle: 'New feature available',
      featureDescription: "We've added dark mode support. You can enable it in your account settings.",
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      paymentTitle: 'تم الدفع بنجاح',
      paymentDescription: 'تمت معالجة دفعتك البالغة 29.99 دولارًا. تم إرسال إيصال إلى عنوان بريدك الإلكتروني.',
      featureTitle: 'ميزة جديدة متاحة',
      featureDescription: 'لقد أضفنا دعم الوضع الداكن. يمكنك تفعيله في إعدادات حسابك.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      paymentTitle: 'התשלום בוצע בהצלחה',
      paymentDescription: 'התשלום שלך בסך 29.99 דולר עובד. קבלה נשלחה לכתובת האימייל שלך.',
      featureTitle: 'תכונה חדשה זמינה',
      featureDescription: 'הוספנו תמיכה במצב כהה. אתה יכול להפעיל אותו בהגדרות החשבון שלך.',
    },
  },
};

@Component({
  selector: 'docs-alert-rtl-demo',
  imports: [Alert, AlertDescription, AlertTitle, LucideCircleCheck, LucideInfo],
  template: `
    <div class="grid w-full max-w-md items-start gap-4" [attr.dir]="dir()">
      <div t0Alert>
        <svg lucideCircleCheck />
        <div t0AlertTitle>{{ t().paymentTitle }}</div>
        <div t0AlertDescription>{{ t().paymentDescription }}</div>
      </div>
      <div t0Alert>
        <svg lucideInfo />
        <div t0AlertTitle>{{ t().featureTitle }}</div>
        <div t0AlertDescription>{{ t().featureDescription }}</div>
      </div>
    </div>
  `,
})
export class AlertRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
