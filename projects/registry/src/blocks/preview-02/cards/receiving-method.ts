import { Component } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 't0-receiving-method',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
    FieldTitle,
    Input,
    LucideX,
    Radio,
    RadioGroup,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardDescription>Payout Preferences</div>
        <div t0CardTitle>Receiving Method</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Close receiving method">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Account Holder Name</label>
            <input t0Input defaultValue="Synthetic Horizons Music LLC" />
          </div>
          <fieldset t0FieldSet>
            <legend t0FieldLegend variant="label">Receiving Method</legend>
            <div
              t0RadioGroup
              defaultValue="bank"
              class="grid grid-cols-1 items-start gap-3 md:grid-cols-2"
            >
              <label t0FieldLabel>
                <div t0Field orientation="horizontal" class="pb-2.5">
                  <button t0Radio value="bank"></button>
                  <div t0FieldContent>
                    <div t0FieldTitle>Bank Transfer</div>
                    <p t0FieldDescription>SWIFT / IBAN</p>
                  </div>
                </div>
              </label>
              <label t0FieldLabel>
                <div t0Field orientation="horizontal" class="pb-2.5">
                  <button t0Radio value="paypal"></button>
                  <div t0FieldContent>
                    <div t0FieldTitle>PayPal</div>
                    <p t0FieldDescription class="line-clamp-1">Instant Payout</p>
                  </div>
                </div>
              </label>
            </div>
          </fieldset>
          <div t0Field>
            <label t0FieldLabel>IBAN / Account Number</label>
            <input t0Input placeholder="DE89 3704 0044 ...." />
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full" disabled>Save Payout Settings</button>
      </div>
    </div>
  `,
})
export class ReceivingMethod {}
