import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '../../../create/generated/ui/field/field';
import { Progress } from '../../../create/generated/ui/progress/progress';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../../../create/generated/ui/select/select';
import { Textarea } from '../../../create/generated/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import { LandingIcon } from './icons';

const CURRENCIES = [
  { label: 'USD — United States Dollar', value: 'usd' },
  { label: 'EUR — Euro', value: 'eur' },
  { label: 'GBP — British Pound', value: 'gbp' },
  { label: 'JPY — Japanese Yen', value: 'jpy' },
];

// Upstream's app/(app)/(root)/cards/payout-threshold.tsx: the amount is a progress bar, not a slider.
@Component({
  selector: 'docs-landing-payout-threshold',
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
    FieldDescription,
    FieldGroup,
    FieldLabel,
    LandingIcon,
    PopupLazy,
    Progress,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Payout Threshold</div>
        <div t0CardDescription>Set the minimum balance required before a payout is triggered.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Dismiss payout threshold">
            <svg landingIcon="cancel-01" />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel for="preferred-currency">Preferred Currency</label>
            <ng-container t0Select [items]="currencies" defaultValue="usd">
              <button t0SelectTrigger id="preferred-currency" class="w-full"><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <div t0SelectGroup>
                    @for (item of currencies; track item.value) {
                      <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <div t0Field>
            <div class="flex items-baseline justify-between">
              <label t0FieldLabel id="min-payout-label">Minimum Payout Amount</label>
              <span class="text-2xl font-semibold tabular-nums">$2500.00</span>
            </div>
            <div t0Progress [value]="25" aria-labelledby="min-payout-label" aria-valuetext="$2,500 of $10,000"></div>
            <div class="flex items-center justify-between">
              <p t0FieldDescription>$50 (MIN)</p>
              <p t0FieldDescription>$10,000 (MAX)</p>
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel for="payout-notes">Notes</label>
            <textarea
              t0Textarea
              id="payout-notes"
              placeholder="Add any notes for this payout configuration..."
              class="min-h-[100px]"
            ></textarea>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">Save Threshold</button>
      </div>
    </div>
  `,
})
export class LandingPayoutThreshold {
  protected readonly currencies = CURRENCIES;
}
