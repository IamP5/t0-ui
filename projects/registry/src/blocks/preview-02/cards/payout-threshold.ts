import { Component, computed, signal } from '@angular/core';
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Slider } from '@/components/ui/slider/slider';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

const CURRENCIES = [
  { label: 'USD — United States Dollar', value: 'usd' },
  { label: 'EUR — Euro', value: 'eur' },
  { label: 'GBP — British Pound', value: 'gbp' },
  { label: 'JPY — Japanese Yen', value: 'jpy' },
];

@Component({
  selector: 't0-payout-threshold',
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
    LucideX,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Slider,
    Textarea,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Payout Threshold</div>
        <div t0CardDescription>Set the minimum balance required before a payout is triggered.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Close payout threshold">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Preferred Currency</label>
            <ng-container t0Select presentation="auto" [items]="currencies" defaultValue="usd">
              <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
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
              <label t0FieldLabel>Minimum Payout Amount</label>
              <span class="text-2xl font-semibold tabular-nums">{{ shownAmount() }}</span>
            </div>
            <div t0Slider [(value)]="amount" [min]="50" [max]="10000" [step]="50" thumbAlignment="edge"></div>
            <div class="flex items-center justify-between">
              <p t0FieldDescription>$50 (MIN)</p>
              <p t0FieldDescription>$10,000 (MAX)</p>
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel>Notes</label>
            <textarea
              t0Textarea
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
export class PayoutThreshold {
  protected readonly currencies = CURRENCIES;
  protected readonly amount = signal<number | number[]>([2500]);
  protected readonly shownAmount = computed(() => `$${[this.amount()].flat()[0]!.toFixed(2)}`);
}
