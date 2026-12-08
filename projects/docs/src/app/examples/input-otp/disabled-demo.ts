import { Component } from '@angular/core';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-disabled-demo',
  imports: [OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot],
  template: `
    <div t0OTPInput aria-label="Disabled code" [maxLength]="6" disabled value="123456">
      <ng-template>
        <div t0OTPInputGroup>
          <div t0OTPInputSlot [index]="0"></div>
          <div t0OTPInputSlot [index]="1"></div>
          <div t0OTPInputSlot [index]="2"></div>
        </div>
        <div t0OTPInputSeparator></div>
        <div t0OTPInputGroup>
          <div t0OTPInputSlot [index]="3"></div>
          <div t0OTPInputSlot [index]="4"></div>
          <div t0OTPInputSlot [index]="5"></div>
        </div>
      </ng-template>
    </div>
  `,
})
export class InputOtpDisabledDemo {}
