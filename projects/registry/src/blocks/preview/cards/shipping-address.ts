import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-shipping-address',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Shipping Address</div>
        <div t0CardDescription>Where should we deliver?</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Street address</label>
            <input t0Input placeholder="123 Main Street" />
          </div>
          <div t0Field>
            <label t0FieldLabel>Apt / Suite</label>
            <input t0Input placeholder="Apt 4B" />
          </div>
          <div t0FieldGroup class="grid grid-cols-2">
            <div t0Field>
              <label t0FieldLabel>City</label>
              <input t0Input placeholder="San Francisco" />
            </div>
            <div t0Field>
              <label t0FieldLabel>State</label>
              <ng-container t0Select presentation="auto" [items]="states" defaultValue="CA">
                <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (state of states; track state.value) {
                        <div t0SelectItem [value]="state.value">{{ state.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </div>
          </div>
          <div t0FieldGroup class="grid grid-cols-2">
            <div t0Field>
              <label t0FieldLabel>ZIP Code</label>
              <input t0Input placeholder="94102" />
            </div>
            <div t0Field>
              <label t0FieldLabel>Country</label>
              <ng-container t0Select presentation="auto" [items]="countries" defaultValue="US">
                <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (country of countries; track country.value) {
                        <div t0SelectItem [value]="country.value">{{ country.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </div>
          </div>
          <div t0Field orientation="horizontal">
            <button t0Checkbox defaultChecked></button>
            <label t0FieldLabel class="font-normal">Save as default address</label>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button variant="outline" size="sm" aria-label="Cancel shipping address">Cancel</button>
        <button t0Button size="sm" class="ml-auto">Save Address</button>
      </div>
    </div>
  `,
})
export class ShippingAddress {
  protected readonly states = [
    { label: 'California', value: 'CA' },
    { label: 'New York', value: 'NY' },
    { label: 'Texas', value: 'TX' },
  ];

  protected readonly countries = [
    { label: 'United States', value: 'US' },
    { label: 'Canada', value: 'CA' },
    { label: 'United Kingdom', value: 'UK' },
  ];
}
