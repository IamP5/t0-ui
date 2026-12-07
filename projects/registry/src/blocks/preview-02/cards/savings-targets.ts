import { Component, computed, signal } from '@angular/core';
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
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group/input-group';
import { Item, ItemContent, ItemDescription, ItemFooter, ItemGroup } from '@/components/ui/item/item';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { Progress } from '@/components/ui/progress/progress';

const TARGETS = [
  { name: 'Retirement', goal: '$420,000', value: 65, saved: '$273,000' },
  { name: 'Real Estate', goal: '$85,000', value: 32, saved: '$27,200' },
];

const ORDER_TYPES = [
  { value: 'market', label: 'Market Order' },
  { value: 'limit', label: 'Limit Order' },
  { value: 'stop', label: 'Stop Order' },
];

@Component({
  selector: 't0-savings-targets',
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
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
    Item,
    ItemContent,
    ItemDescription,
    ItemFooter,
    ItemGroup,
    NativeSelect,
    NativeSelectOption,
    NativeSelectWrapper,
    Progress,
  ],
  template: `
    <div class="grid grid-cols-2 gap-(--gap)">
      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Savings Targets</div>
          <div t0CardDescription>Active milestones for 2024</div>
          <div t0CardAction>
            <button t0Button variant="outline" size="sm">New Goal</button>
          </div>
        </div>
        <div t0CardContent>
          <div t0ItemGroup class="gap-3">
            @for (target of targets; track target.name) {
              <div t0Item variant="muted" role="listitem" class="flex-col items-stretch">
                <div t0ItemContent class="gap-3">
                  <p t0ItemDescription class="font-heading text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    {{ target.name }}
                  </p>
                  <span class="text-3xl font-semibold tabular-nums">{{ target.goal }}</span>
                  <div t0Progress [value]="target.value" [attr.aria-label]="target.name"></div>
                </div>
                <div t0ItemFooter>
                  <span class="text-sm text-muted-foreground">{{ target.value }}% achieved</span>
                  <span class="text-sm font-medium tabular-nums">{{ target.saved }}</span>
                </div>
              </div>
            }
          </div>
        </div>
        <div t0CardFooter>
          <div t0CardDescription class="text-center">You have not met your targets for this year.</div>
        </div>
      </div>
      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Buy Investment</div>
        </div>
        <div t0CardContent class="flex flex-1 flex-col gap-3">
          <div t0FieldGroup class="flex-1">
            <div t0Field>
              <label t0FieldLabel for="invest-amount">Amount to Invest</label>
              <div t0InputGroup>
                <div t0InputGroupAddon>
                  <span t0InputGroupText>$</span>
                </div>
                <input t0InputGroupInput id="invest-amount" defaultValue="1,000.00" (valueChange)="amount.set($event)" />
              </div>
            </div>
            <div t0Field>
              <label t0FieldLabel for="invest-type">Order Type</label>
              <div t0NativeSelectWrapper>
                <select t0NativeSelect id="invest-type" defaultValue="market" (valueChange)="orderType.set($event)">
                  @for (type of orderTypes; track type.value) {
                    <option t0NativeSelectOption [value]="type.value">{{ type.label }}</option>
                  }
                </select>
              </div>
              <p t0FieldDescription>Market orders execute at the current price.</p>
            </div>
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-sm text-muted-foreground">Estimated Shares</span>
                <span class="text-sm font-semibold tabular-nums">1.95</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-muted-foreground">Buying Power</span>
                <span class="text-sm font-semibold tabular-nums">$12,450.00</span>
              </div>
            </div>
          </div>
        </div>
        <div t0CardFooter class="flex-col gap-3">
          <button t0Button class="w-full" [attr.data-agent-confirm]="confirm()">Review Order</button>
          <div t0CardDescription class="text-center">
            Trades are typically executed within minutes during market hours.
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SavingsTargets {
  protected readonly targets = TARGETS;
  protected readonly orderTypes = ORDER_TYPES;
  protected readonly amount = signal('1,000.00');
  protected readonly orderType = signal('market');
  protected readonly confirm = computed(() => {
    const type = ORDER_TYPES.find((option) => option.value === this.orderType())?.label ?? 'Market Order';
    return `Places a ${type.toLowerCase()} to buy $${this.amount()} of the investment`;
  });
}
