import { Component, signal } from '@angular/core';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
} from '@/components/ui/combobox/combobox';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-combobox-lab',
  imports: [
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxGroup,
    ComboboxGroupLabel,
    ComboboxHighlight,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    ComboboxSeparator,
    ComboboxTrigger,
    ComboboxValue,
    Field,
    FieldError,
    FieldLabel,
  ],
  template: `
    <div class="grid max-w-2xl gap-4 sm:grid-cols-2">
      <div t0Field>
        <label t0FieldLabel>With a clear button</label>
        <ng-container t0Combobox defaultValue="Blueberry">
          <div t0ComboboxInputGroup showClear class="w-full">
            <input t0ComboboxInput placeholder="Select a fruit" />
          </div>
          <div t0ComboboxContent>
            <div t0ComboboxEmpty>No fruits found.</div>
            <div t0ComboboxList>
              @for (fruit of fruits; track fruit) {
                <div t0ComboboxItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>No trigger button</label>
        <ng-container t0Combobox>
          <div t0ComboboxInputGroup [showTrigger]="false" class="w-full">
            <input t0ComboboxInput placeholder="Type to search" />
          </div>
          <div t0ComboboxContent>
            <div t0ComboboxEmpty>No fruits found.</div>
            <div t0ComboboxList>
              @for (fruit of fruits; track fruit) {
                <div t0ComboboxItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Groups and a separator</label>
        <ng-container t0Combobox [(value)]="zone">
          <div t0ComboboxInputGroup class="w-full">
            <input t0ComboboxInput placeholder="Select a time zone" />
          </div>
          <div t0ComboboxContent>
            <div t0ComboboxEmpty>No time zones found.</div>
            <div t0ComboboxList>
              <div t0ComboboxGroup>
                <div t0ComboboxGroupLabel>North America</div>
                <div t0ComboboxItem value="est">Eastern Time</div>
                <div t0ComboboxItem value="cst">Central Time</div>
                <div t0ComboboxItem value="pst" disabled>Pacific Time</div>
              </div>
              <div t0ComboboxSeparator></div>
              <div t0ComboboxGroup>
                <div t0ComboboxGroupLabel>Europe</div>
                <div t0ComboboxItem value="gmt">Greenwich Mean Time</div>
                <div t0ComboboxItem value="cet">Central European Time</div>
              </div>
            </div>
          </div>
        </ng-container>
        <output class="text-sm text-muted-foreground">Value: {{ zone() }}</output>
      </div>

      <div t0Field>
        <label t0FieldLabel>Multiple, as chips</label>
        <ng-container t0Combobox multiple [(value)]="toppings">
          <div t0ComboboxChips #chips class="w-full">
            @for (topping of toppings(); track topping) {
              <span t0ComboboxChip [value]="topping">{{ topping }}</span>
            }
            <input t0ComboboxChipsInput />
          </div>
          <div t0ComboboxContent [anchor]="chips">
            <div t0ComboboxEmpty>No toppings found.</div>
            <div t0ComboboxList>
              @for (fruit of fruits; track fruit) {
                <div t0ComboboxItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div class="grid gap-2">
        <span class="text-sm font-medium">Opened by a button</span>
        <ng-container
          t0Combobox
          defaultValue="Japan"
          [(query)]="countryQuery"
          (beforeOpenChange)="$event.value && countryQuery.set('')"
          (openChangeComplete)="!$event && country.element.focus()"
        >
          <button
            t0ComboboxTrigger
            variant="outline"
            aria-label="Country"
            class="w-full justify-between font-normal"
            #country="t0ComboboxTrigger"
          >
            <span t0ComboboxValue></span>
          </button>
          <div t0ComboboxContent [anchor]="country.element">
            <div t0ComboboxInputGroup [showTrigger]="false">
              <input t0ComboboxInput aria-label="Search countries" placeholder="Search" />
            </div>
            <div t0ComboboxEmpty>No countries found.</div>
            <div t0ComboboxList>
              @for (name of countries; track name) {
                <div t0ComboboxItem [value]="name">{{ name }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Disabled</label>
        <ng-container t0Combobox disabled defaultValue="Apple">
          <div t0ComboboxInputGroup class="w-full"><input t0ComboboxInput /></div>
          <div t0ComboboxContent>
            <div t0ComboboxList>
              <div t0ComboboxItem value="Apple">Apple</div>
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Invalid</label>
        <ng-container t0Combobox>
          <div t0ComboboxInputGroup class="w-full">
            <input t0ComboboxInput placeholder="Select a fruit" />
          </div>
          <div t0ComboboxContent>
            <div t0ComboboxEmpty>No fruits found.</div>
            <div t0ComboboxList>
              @for (fruit of fruits; track fruit) {
                <div t0ComboboxItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
        <p t0FieldError>Choose a fruit.</p>
      </div>

      @for (look of looks; track look) {
        <div t0Field>
          <label t0FieldLabel>{{ look }}</label>
          <ng-container t0Combobox multiple [defaultValue]="['Banana']" [autoHighlight]="true">
            <div t0ComboboxInputGroup class="w-full">
              <input t0ComboboxInput placeholder="Select fruits" />
            </div>
            <div t0ComboboxContent>
              <div t0ComboboxEmpty>No fruits found.</div>
              <div t0ComboboxList [class]="look === 'Highlight in another color' ? '[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]' : ''">
                <span t0ComboboxHighlight></span>
                @for (fruit of fruits; track fruit) {
                  <div t0ComboboxItem [value]="fruit">{{ fruit }}</div>
                }
              </div>
            </div>
          </ng-container>
        </div>
      }
    </div>
  `,
})
export class ComboboxLab {
  protected readonly fruits = ['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'];
  protected readonly looks = ['Highlight in the accent color', 'Highlight in another color'];
  protected readonly countries = ['Argentina', 'Brazil', 'Canada', 'Japan', 'Spain', 'Sweden'];
  protected readonly zone = signal<string | null>('cst');
  protected readonly toppings = signal<string[]>(['Apple', 'Grapes']);
  protected readonly countryQuery = signal('');
}
