import { Component, signal } from '@angular/core';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-controlled-demo',
  imports: [OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div class="space-y-2">
      <div t0OTPInput aria-label="One-time password" [maxLength]="6" [(value)]="value">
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
      <div class="text-center text-sm">
        @if (value() === '') {
          Enter your one-time password.
        } @else {
          You entered: {{ value() }}
        }
      </div>
    </div>
  `,
})
export class InputOtpControlledDemo {
  protected readonly value = signal('');
}
