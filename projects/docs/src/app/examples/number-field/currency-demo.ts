import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { NumberInput, NumberInputControl, NumberInputGroup } from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-currency-demo',
  imports: [Button, Field, FieldDescription, FieldLabel, NumberInput, NumberInputControl, NumberInputGroup],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Amount</label>
      <div t0NumberInput [(value)]="amount" [min]="0" [max]="max" [format]="dollars" locale="en-US">
        <div t0NumberInputGroup>
          <input t0NumberInputControl placeholder="$0.00" />
        </div>
      </div>
      <div class="flex gap-2">
        @for (more of [10, 50, 100]; track more) {
          <button t0Button variant="outline" size="sm" class="flex-1" [disabled]="(amount() ?? 0) + more > max" (action)="add(more)">
            {{ '+$' + more }}
          </button>
        }
      </div>
      <p t0FieldDescription>Up to $1,000 in one transfer.</p>
    </div>
  `,
})
export class NumberFieldCurrencyDemo {
  protected readonly max = 1000;
  protected readonly dollars = { style: 'currency', currency: 'USD' } as const;
  protected readonly amount = signal<number | null>(25);

  protected add(more: number) {
    this.amount.update((amount) => (amount ?? 0) + more);
  }
}
