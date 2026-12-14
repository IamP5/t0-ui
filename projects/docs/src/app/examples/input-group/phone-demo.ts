import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import type { InputValueChange } from '@ui-sdk/angular/input';
import { SelectTrigger } from '@ui-sdk/angular/select';
import { buttonVariants } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { Select, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select/select';
import { cn } from '@/lib/utils';

// Each `#` of a format is a digit. Add the countries your form takes.
const COUNTRIES = [
  { code: 'US', name: 'United States', dial: '+1', format: '(###) ###-####', example: '(201) 555-0123' },
  { code: 'GB', name: 'United Kingdom', dial: '+44', format: '#### ######', example: '7400 123456' },
  { code: 'FR', name: 'France', dial: '+33', format: '# ## ## ## ##', example: '6 12 34 56 78' },
  { code: 'ES', name: 'Spain', dial: '+34', format: '### ## ## ##', example: '612 34 56 78' },
  { code: 'IN', name: 'India', dial: '+91', format: '##### #####', example: '81234 56789' },
] as const;

const digitsOf = (text: string) => text.replace(/\D/g, '');

/** Writes the digits into the format, and stops at the last one, so the text never ends in a separator. */
function write(digits: string, format: string): string {
  let text = '';
  let at = 0;
  for (const char of format) {
    if (at === digits.length) break;
    text += char === '#' ? digits[at++] : char;
  }
  return text;
}

// The trigger is the ui-sdk part with the classes of an input group button, because `t0SelectTrigger`
// draws a field of its own.
@Component({
  selector: 'docs-input-group-phone-demo',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideChevronDown,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
  ],
  template: `
    <div t0Field class="w-full max-w-sm">
      <label t0FieldLabel>Phone number</label>
      <div t0InputGroup>
        <input
          t0InputGroupInput
          #field
          type="tel"
          autocomplete="tel-national"
          [placeholder]="country().example"
          [value]="text()"
          (beforeValueChange)="type($event, field)"
        />
        <div t0InputGroupAddon>
          <ng-container t0Select [(value)]="code">
            <button uiSelectTrigger [class]="trigger" aria-label="Country">
              {{ country().code }} {{ country().dial }} <svg lucideChevronDown />
            </button>
            <div t0SelectContent [alignItemWithTrigger]="false" align="start" [sideOffset]="8" class="w-56">
              <div t0SelectGroup>
                @for (item of countries; track item.code) {
                  <div t0SelectItem [value]="item.code" [label]="item.name">
                    {{ item.name }} <span class="text-muted-foreground">{{ item.dial }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-container>
        </div>
      </div>
      <p t0FieldDescription>{{ digits() ? 'Saved as ' + country().dial + digits() : 'We only call about your order.' }}</p>
    </div>
  `,
})
export class InputGroupPhoneDemo {
  protected readonly countries = COUNTRIES;
  protected readonly trigger = cn(buttonVariants({ variant: 'ghost' }), inputGroupButtonVariants({ size: 'xs' }));

  protected readonly code = signal<string | null>('US');
  protected readonly typed = signal('');
  protected readonly country = computed(() => COUNTRIES.find(({ code }) => code === this.code()) ?? COUNTRIES[0]);
  protected readonly room = computed(() => this.country().format.split('#').length - 1);
  protected readonly digits = computed(() => this.typed().slice(0, this.room()));
  protected readonly text = computed(() => write(this.digits(), this.country().format));

  protected type({ value, event }: InputValueChange, field: HTMLInputElement) {
    // A pasted number can bring its country with it.
    const full = value.trim().startsWith('+') ? '+' + digitsOf(value) : '';
    const pasted = COUNTRIES.find(({ dial }) => full.startsWith(dial));
    if (pasted) this.code.set(pasted.code);

    // None of these numbers starts with 0. People write one in front of them inside the country.
    const skip = pasted ? pasted.dial.length - 1 : 0;
    const national = (text: string) => digitsOf(text).slice(skip).replace(/^0+/, '');
    const at = field.selectionStart ?? value.length;
    const before = national(value.slice(0, at)).length;
    this.typed.set(national(value).slice(0, this.room()));

    // Written here and not after the next render: a new text moves the caret to its end, and the caret
    // belongs behind the digit it was behind.
    const text = this.text();
    field.value = text;
    if (!field.matches(':focus')) return;
    let caret = at === value.length ? text.length : 0;
    for (let left = before; left > 0 && caret < text.length; caret++) if (/\d/.test(text[caret]!)) left--;
    // Delete stops at a separator. Behind it, the next press takes the digit.
    const forward = (event as InputEvent | undefined)?.inputType === 'deleteContentForward';
    while (forward && caret < text.length && /\D/.test(text[caret]!)) caret++;
    field.setSelectionRange(caret, caret);
  }
}
