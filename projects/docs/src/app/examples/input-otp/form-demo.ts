import { Component } from '@angular/core';
import { LucideRefreshCw } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'docs-input-otp-form-demo',
  imports: [
    Button,
    ButtonPrimitive,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldDescription,
    FieldLabel,
    LucideRefreshCw,
    OTPInput,
    OTPInputGroup,
    OTPInputSeparator,
    OTPInputSlot,
  ],
  template: `
    <div t0Card class="mx-auto max-w-md">
      <div t0CardHeader>
        <div t0CardTitle>Verify your login</div>
        <div t0CardDescription>
          Enter the verification code we sent to your email address:
          <span class="font-medium">m&#64;example.com</span>.
        </div>
      </div>
      <div t0CardContent>
        <div t0Field>
          <div class="flex items-center justify-between">
            <label t0FieldLabel>Verification code</label>
            <button t0Button variant="outline" size="xs" type="button">
              <svg lucideRefreshCw />
              Resend Code
            </button>
          </div>
          <div t0OTPInput [maxLength]="6" required>
            <ng-template>
              <div
                t0OTPInputGroup
                class="*:data-[slot=otp-input-slot]:h-12 *:data-[slot=otp-input-slot]:w-11 *:data-[slot=otp-input-slot]:text-xl"
              >
                <div t0OTPInputSlot [index]="0"></div>
                <div t0OTPInputSlot [index]="1"></div>
                <div t0OTPInputSlot [index]="2"></div>
              </div>
              <div t0OTPInputSeparator class="mx-2"></div>
              <div
                t0OTPInputGroup
                class="*:data-[slot=otp-input-slot]:h-12 *:data-[slot=otp-input-slot]:w-11 *:data-[slot=otp-input-slot]:text-xl"
              >
                <div t0OTPInputSlot [index]="3"></div>
                <div t0OTPInputSlot [index]="4"></div>
                <div t0OTPInputSlot [index]="5"></div>
              </div>
            </ng-template>
          </div>
          <p t0FieldDescription>
            <a uiButton href="#">I no longer have access to this email address.</a>
          </p>
        </div>
      </div>
      <div t0CardFooter>
        <div t0Field>
          <button t0Button type="submit" class="w-full">Verify</button>
          <div class="text-sm text-muted-foreground">
            Having trouble signing in?
            <a uiButton href="#" class="underline underline-offset-4 transition-colors hover:text-primary">Contact support</a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class InputOtpFormDemo {}
