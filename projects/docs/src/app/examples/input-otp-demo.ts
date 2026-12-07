import { Component } from '@angular/core';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-demo',
  imports: [OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div t0OTPInput aria-label="Verification code" [maxLength]="6" defaultValue="123456">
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
  `,
})
export class InputOtpDemo {}
