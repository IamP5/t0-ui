import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-pattern-demo',
  imports: [Field, FieldLabel, OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div t0Field class="w-fit">
      <label t0FieldLabel>Digits Only</label>
      <div t0OTPInput [maxLength]="6" pattern="digits">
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
export class InputOtpPatternDemo {}
