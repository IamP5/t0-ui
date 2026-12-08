import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-input-form-demo',
  imports: [
    Button,
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <form class="w-full max-w-sm" (submit)="$event.preventDefault()">
      <div t0FieldGroup>
        <div t0Field>
          <label t0FieldLabel>Name</label>
          <input t0Input type="text" placeholder="Evil Rabbit" required />
        </div>
        <div t0Field>
          <label t0FieldLabel>Email</label>
          <input t0Input type="email" placeholder="john@example.com" />
          <p t0FieldDescription>We'll never share your email with anyone.</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div t0Field>
            <label t0FieldLabel>Phone</label>
            <input t0Input type="tel" placeholder="+1 (555) 123-4567" />
          </div>
          <div t0Field>
            <label t0FieldLabel>Country</label>
            <ng-container t0Select [items]="countries" defaultValue="us">
              <button t0SelectTrigger><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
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
        <div t0Field>
          <label t0FieldLabel>Address</label>
          <input t0Input type="text" placeholder="123 Main St" />
        </div>
        <div t0Field orientation="horizontal">
          <button t0Button type="button" variant="outline">Cancel</button>
          <button t0Button type="submit">Submit</button>
        </div>
      </div>
    </form>
  `,
})
export class InputFormDemo {
  protected readonly countries = [
    { label: 'United States', value: 'us' },
    { label: 'United Kingdom', value: 'uk' },
    { label: 'Canada', value: 'ca' },
  ];
}
