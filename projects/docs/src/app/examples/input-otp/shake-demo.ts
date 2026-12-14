import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-shake-demo',
  imports: [Field, FieldDescription, FieldError, FieldLabel, OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div t0Field class="w-fit" [invalid]="refused()">
      <label t0FieldLabel>Device code</label>
      <div
        t0OTPInput
        [maxLength]="4"
        [shake]="refusals()"
        (valueChange)="refused.set(false)"
        (valueCommit)="check($event.value)"
      >
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div t0OTPInputSlot [index]="index" [attr.aria-invalid]="refused() || null"></div>
            }
          </div>
        </ng-template>
      </div>
      <p t0FieldDescription>Only 2468 is accepted.</p>
      <p t0FieldError>That code is wrong. Try again.</p>
    </div>
  `,
})
export class InputOtpShakeDemo {
  protected readonly refused = signal(false);
  protected readonly refusals = signal(0);

  protected check(code: string): void {
    if (code === '2468') return;
    this.refused.set(true);
    this.refusals.update((count) => count + 1);
  }
}
