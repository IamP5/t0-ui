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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group/input-group';
import { Item, ItemContent } from '@/components/ui/item/item';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Separator } from '@/components/ui/separator/separator';
import { PopupLazy } from '@/lib/popup';

const FROM_ACCOUNTS = [
  { label: 'Main Checking (··8402) — $12,450.00', value: 'checking' },
  { label: 'Business (··7731) — $8,920.00', value: 'business' },
];

const TO_ACCOUNTS = [
  { label: 'High Yield Savings (··1192) — $42,100.00', value: 'savings' },
  { label: 'Investment (··3349) — $18,200.00', value: 'investment' },
];

const accountName = (accounts: typeof FROM_ACCOUNTS, value: string | null) =>
  accounts.find((account) => account.value === value)?.label.split(' — ')[0] ?? 'no account';

@Component({
  selector: 't0-transfer-funds',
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
    FieldGroup,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
    Item,
    ItemContent,
    LucideX,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Separator,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Transfer Funds</div>
        <div t0CardDescription>Move money between your connected accounts.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Close transfer funds">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Amount to Transfer</label>
            <div t0InputGroup>
              <div t0InputGroupAddon>
                <span t0InputGroupText>$</span>
              </div>
              <input t0InputGroupInput [(value)]="amount" />
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel>From Account</label>
            <ng-container t0Select presentation="auto" [items]="fromAccounts" [(value)]="from">
              <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
                  <div t0SelectGroup>
                    @for (item of fromAccounts; track item.value) {
                      <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <div t0Field>
            <label t0FieldLabel>To Account</label>
            <ng-container t0Select presentation="auto" [items]="toAccounts" [(value)]="to">
              <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
                  <div t0SelectGroup>
                    @for (item of toAccounts; track item.value) {
                      <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <div t0Item variant="muted" class="flex-col items-stretch">
            <div t0ItemContent class="gap-3">
              <div class="flex items-center justify-between">
                <span class="text-sm text-muted-foreground">Estimated arrival</span>
                <span class="text-sm font-medium">Today, Apr 14</span>
              </div>
              <div t0Separator></div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-muted-foreground">Transaction fee</span>
                <span class="text-sm font-medium tabular-nums">$0.00</span>
              </div>
              <div t0Separator></div>
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium">Total amount</span>
                <span class="text-sm font-semibold tabular-nums">$1,200.00</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full" [attr.data-agent-confirm]="confirm()">Confirm Transfer</button>
      </div>
    </div>
  `,
})
export class TransferFunds {
  protected readonly fromAccounts = FROM_ACCOUNTS;
  protected readonly toAccounts = TO_ACCOUNTS;
  protected readonly amount = signal('1,200.00');
  protected readonly from = signal<string | null>('checking');
  protected readonly to = signal<string | null>('savings');
  protected readonly confirm = computed(
    () =>
      `Transfers $${this.amount()} from ${accountName(FROM_ACCOUNTS, this.from())} to ${accountName(TO_ACCOUNTS, this.to())}`,
  );
}
