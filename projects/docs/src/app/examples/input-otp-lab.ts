import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-lab',
  imports: [Button, Field, FieldDescription, FieldError, FieldLabel, OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot],
  template: `
    <div class="flex flex-col items-start gap-8">
      <div t0OTPInput aria-label="Sign-in passcode" [maxLength]="6">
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

      <div t0OTPInput aria-label="Door PIN" [maxLength]="4" textAlign="center">
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div t0OTPInputSlot [index]="index"></div>
            }
          </div>
        </ng-template>
      </div>

      <div t0OTPInput aria-label="Recovery key" [maxLength]="8" pattern="alphanumeric" defaultValue="ab12">
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div t0OTPInputSlot [index]="index" class="uppercase"></div>
            }
          </div>
          <div t0OTPInputSeparator class="text-muted-foreground">to</div>
          <div t0OTPInputGroup>
            @for (index of [4, 5, 6, 7]; track index) {
              <div t0OTPInputSlot [index]="index" class="uppercase"></div>
            }
          </div>
        </ng-template>
      </div>

      <div t0OTPInput aria-label="Spaced invite number" [maxLength]="4" defaultValue="20" class="gap-3">
        <ng-template>
          @for (index of [0, 1, 2, 3]; track index) {
            <div t0OTPInputGroup>
              <div t0OTPInputSlot [index]="index" class="size-10 text-base"></div>
            </div>
          }
        </ng-template>
      </div>

      <div t0OTPInput aria-label="Expired voucher" [maxLength]="4" defaultValue="4821" disabled>
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div t0OTPInputSlot [index]="index"></div>
            }
          </div>
        </ng-template>
      </div>

      <div t0OTPInput aria-label="Locked serial" [maxLength]="4" defaultValue="7310" readOnly>
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div t0OTPInputSlot [index]="index"></div>
            }
          </div>
        </ng-template>
      </div>

      <div class="flex flex-col gap-2">
        <div t0OTPInput aria-label="Team access token" [maxLength]="4" [(value)]="token">
          <ng-template>
            <div t0OTPInputGroup>
              @for (index of [0, 1, 2, 3]; track index) {
                <div t0OTPInputSlot [index]="index"></div>
              }
            </div>
          </ng-template>
        </div>
        <p class="text-sm text-muted-foreground">{{ token().length }} of 4 digits entered.</p>
      </div>

      <div t0Field>
        <label t0FieldLabel>Bank transfer approval</label>
        <div t0OTPInput name="approval" [maxLength]="6" required>
          <ng-template>
            <div t0OTPInputGroup>
              @for (index of [0, 1, 2, 3, 4, 5]; track index) {
                <div t0OTPInputSlot [index]="index"></div>
              }
            </div>
          </ng-template>
        </div>
        <p t0FieldDescription>Enter the six digits we sent to your phone.</p>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Rejected coupon</label>
        <div t0OTPInput [maxLength]="4" defaultValue="9054">
          <ng-template>
            <div t0OTPInputGroup>
              @for (index of [0, 1, 2, 3]; track index) {
                <div t0OTPInputSlot [index]="index" aria-invalid="true"></div>
              }
            </div>
          </ng-template>
        </div>
        <p t0FieldError>That coupon has run out. Ask for a new one.</p>
      </div>

      <div class="flex items-center gap-4">
        <div t0OTPInput aria-label="Refused pairing digits" [maxLength]="4" defaultValue="1357" [shake]="refusals()">
          <ng-template>
            <div t0OTPInputGroup>
              @for (index of [0, 1, 2, 3]; track index) {
                <div t0OTPInputSlot [index]="index" [attr.aria-invalid]="refusals() > 0 || null"></div>
              }
            </div>
          </ng-template>
        </div>
        <button t0Button variant="outline" (click)="refusals.set(refusals() + 1)">Shake the slots</button>
      </div>
    </div>
  `,
})
export class InputOtpLab {
  protected readonly token = signal('');
  protected readonly refusals = signal(0);
}
