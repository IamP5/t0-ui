import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ verificationCode: string }> = {
  en: { dir: 'ltr', values: { verificationCode: 'Verification code' } },
  ar: { dir: 'rtl', values: { verificationCode: 'رمز التحقق' } },
  he: { dir: 'rtl', values: { verificationCode: 'קוד אימות' } },
};

@Component({
  selector: 'docs-input-otp-rtl-demo',
  imports: [Field, FieldLabel, OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div t0Field class="mx-auto max-w-xs" [attr.dir]="dir()">
      <label t0FieldLabel>{{ t().verificationCode }}</label>
      <div t0OTPInput [maxLength]="6" defaultValue="123456">
        <ng-template>
          <div t0OTPInputGroup>
            <div t0OTPInputSlot [index]="0"></div>
            <div t0OTPInputSlot [index]="1"></div>
            <div t0OTPInputSlot [index]="2"></div>
            <div t0OTPInputSlot [index]="3"></div>
            <div t0OTPInputSlot [index]="4"></div>
            <div t0OTPInputSlot [index]="5"></div>
          </div>
        </ng-template>
      </div>
    </div>
  `,
})
export class InputOtpRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
