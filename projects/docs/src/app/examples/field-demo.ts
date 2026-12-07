import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-field-demo',
  imports: [
    Button,
    Checkbox,
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
    FormField,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  template: `
    <div class="w-full max-w-md">
      <form (submit)="$event.preventDefault()">
        <div t0FieldGroup>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>Payment Method</legend>
            <p t0FieldDescription>All transactions are secure and encrypted</p>
            <div t0FieldGroup>
              <div t0Field [invalid]="payment.name().touched() && payment.name().invalid()">
                <label t0FieldLabel>Name on Card</label>
                <input t0Input placeholder="Evil Rabbit" [formField]="payment.name" />
                <p t0FieldError>{{ payment.name().errors()[0]?.message }}</p>
              </div>
              <div t0Field>
                <label t0FieldLabel>Card Number</label>
                <input t0Input placeholder="1234 5678 9012 3456" required />
                <p t0FieldDescription>Enter your 16-digit card number</p>
              </div>
              <div class="grid grid-cols-3 gap-4">
                <div t0Field>
                  <label t0FieldLabel>Month</label>
                  <ng-container t0Select [items]="months" placeholder="MM">
                    <button t0SelectTrigger><span t0SelectValue></span></button>
                    <div t0SelectContent>
                      <ng-container *t0PopupLazy>
                        <div t0SelectGroup>
                          @for (month of months; track month) {
                            <div t0SelectItem [value]="month">{{ month }}</div>
                          }
                        </div>
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel>Year</label>
                  <ng-container t0Select [items]="years" placeholder="YYYY">
                    <button t0SelectTrigger><span t0SelectValue></span></button>
                    <div t0SelectContent>
                      <ng-container *t0PopupLazy>
                        <div t0SelectGroup>
                          @for (year of years; track year) {
                            <div t0SelectItem [value]="year">{{ year }}</div>
                          }
                        </div>
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel>CVV</label>
                  <input t0Input placeholder="123" required />
                </div>
              </div>
            </div>
          </fieldset>
          <div t0FieldSeparator></div>
          <fieldset t0FieldSet>
            <legend t0FieldLegend>Billing Address</legend>
            <p t0FieldDescription>The billing address associated with your payment method</p>
            <div t0FieldGroup>
              <div t0Field orientation="horizontal">
                <button t0Checkbox [defaultChecked]="true"></button>
                <label t0FieldLabel class="font-normal">Same as shipping address</label>
              </div>
            </div>
          </fieldset>
          <fieldset t0FieldSet>
            <div t0FieldGroup>
              <div t0Field>
                <label t0FieldLabel>Comments</label>
                <textarea t0Textarea placeholder="Add any additional comments" class="resize-none"></textarea>
              </div>
            </div>
          </fieldset>
          <div t0Field orientation="horizontal">
            <button t0Button type="submit" data-agent-confirm="Submits the payment details">Submit</button>
            <button t0Button variant="outline" type="button">Cancel</button>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class FieldDemo {
  protected readonly months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  protected readonly years = ['2024', '2025', '2026', '2027', '2028', '2029'];
  protected readonly model = signal({ name: '' });
  protected readonly payment = form(this.model, (path) => {
    required(path.name, { message: 'Enter the name on the card.' });
  });
}
