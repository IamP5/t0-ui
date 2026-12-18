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
  FieldSeparator,
} from '@/components/ui/field/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Switch } from '@/components/ui/switch/switch';
import { PopupLazy } from '@/lib/popup';

const CURRENCIES = [
  { label: 'USD — United States Dollar', value: 'usd' },
  { label: 'EUR — Euro', value: 'eur' },
  { label: 'GBP — British Pound', value: 'gbp' },
  { label: 'JPY — Japanese Yen', value: 'jpy' },
];

@Component({
  selector: 't0-preferences',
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
    FieldSeparator,
    LucideX,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Switch,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Preferences</div>
        <div t0CardDescription>Manage your account settings and notifications.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Close preferences">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel for="default-currency">Default Currency</label>
            <ng-container t0Select presentation="auto" [items]="currencies" defaultValue="usd">
              <button t0SelectTrigger id="default-currency" class="w-full"><span t0SelectValue></span></button>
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
          <div t0FieldSeparator class="-my-4"></div>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <label t0FieldLabel for="public-statistics">Public Statistics</label>
              <p t0FieldDescription>Allow others to see your total stream count and listening activity</p>
            </div>
            <button t0Switch id="public-statistics" defaultChecked></button>
          </div>
          <div t0FieldSeparator class="-my-4"></div>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <label t0FieldLabel for="email-notifications">Email Notifications</label>
              <p t0FieldDescription>Monthly royalty reports and distribution updates</p>
            </div>
            <button t0Switch id="email-notifications" defaultChecked></button>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button variant="outline">Reset</button>
        <button t0Button class="ml-auto" aria-label="Save Preferences for account">Save Preferences</button>
      </div>
    </div>
  `,
})
export class Preferences {
  protected readonly currencies = CURRENCIES;
}
