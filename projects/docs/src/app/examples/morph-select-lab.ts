import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-morph-select-lab',
  imports: [Field, FieldError, FieldLabel, MorphSelectContent, Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue],
  template: `
    <div class="grid max-w-2xl gap-4 sm:grid-cols-2">
      @for (look of looks; track look.name) {
        <div t0Field [invalid]="look.invalid ?? false">
          <label t0FieldLabel>{{ look.name }}</label>
          <ng-container
            t0Select
            placeholder="Select a fruit"
            [defaultValue]="look.value ?? null"
            [disabled]="look.disabled ?? false"
            [multiple]="look.multiple ?? false"
            [virtualFocus]="look.virtual ?? false"
            [presentation]="look.sheet ? 'auto' : 'popover'"
          >
            <button t0SelectTrigger [size]="look.small ? 'sm' : 'default'" [class]="look.pill ? 'w-40 rounded-full' : look.wide ? 'w-32' : 'w-full'"><span t0SelectValue></span></button>
            <div t0MorphSelectContent [align]="look.align ?? 'start'" [class]="look.wide ? 'w-64' : ''">
              <div t0SelectGroup>
                <div t0SelectGroupLabel>Fruits</div>
                @for (fruit of look.long ? many : fruits; track fruit) {
                  <div t0SelectItem [value]="fruit" [disabled]="fruit === 'Banana'">{{ fruit }}</div>
                }
              </div>
            </div>
          </ng-container>
          @if (look.invalid) {
            <p t0FieldError>Choose a fruit.</p>
          }
        </div>
      }
    </div>
  `,
})
export class MorphSelectLab {
  protected readonly fruits = ['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'];
  protected readonly many = Array.from({ length: 40 }, (_, at) => `Fruit ${at + 1}`);
  protected readonly looks: readonly {
    name: string;
    value?: string | string[];
    align?: 'start' | 'center' | 'end';
    wide?: boolean;
    pill?: boolean;
    small?: boolean;
    long?: boolean;
    sheet?: boolean;
    virtual?: boolean;
    multiple?: boolean;
    disabled?: boolean;
    invalid?: boolean;
  }[] = [
    { name: 'As wide as its trigger' },
    { name: 'Small size', small: true, value: 'Apple' },
    { name: 'Wider, from the start', wide: true, value: 'Apple' },
    { name: 'Wider, from the center', wide: true, value: 'Apple', align: 'center' },
    { name: 'Wider, from the end', wide: true, value: 'Apple', align: 'end' },
    { name: 'A pill', pill: true, value: 'Grapes' },
    { name: 'A long list', long: true, value: 'Fruit 30' },
    { name: 'Multiple', multiple: true, value: ['Apple', 'Grapes'] },
    { name: 'A sheet on a small touch screen', sheet: true },
    { name: 'With virtualFocus', virtual: true },
    { name: 'Disabled', disabled: true, value: 'Apple' },
    { name: 'Invalid', invalid: true },
  ];
}
