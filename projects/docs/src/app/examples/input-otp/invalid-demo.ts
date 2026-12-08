import { Component, signal } from '@angular/core';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-invalid-demo',
  imports: [OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot],
  template: `
    <div t0OTPInput aria-label="Rejected code" [maxLength]="6" [(value)]="value">
      <ng-template>
        <div t0OTPInputGroup>
          <div t0OTPInputSlot [index]="0" aria-invalid="true"></div>
          <div t0OTPInputSlot [index]="1" aria-invalid="true"></div>
        </div>
        <div t0OTPInputSeparator></div>
        <div t0OTPInputGroup>
          <div t0OTPInputSlot [index]="2" aria-invalid="true"></div>
          <div t0OTPInputSlot [index]="3" aria-invalid="true"></div>
        </div>
        <div t0OTPInputSeparator></div>
        <div t0OTPInputGroup>
          <div t0OTPInputSlot [index]="4" aria-invalid="true"></div>
          <div t0OTPInputSlot [index]="5" aria-invalid="true"></div>
        </div>
      </ng-template>
    </div>
  `,
})
export class InputOtpInvalidDemo {
  protected readonly value = signal('000000');
}
