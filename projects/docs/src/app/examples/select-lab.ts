import { Component, signal } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-lab',
  imports: [
    Field,
    FieldError,
    FieldLabel,
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectHighlight,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div class="grid max-w-2xl gap-4 sm:grid-cols-2">
      <div t0Field>
        <label t0FieldLabel>Default size</label>
        <ng-container t0Select placeholder="Select a fruit">
          <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit) {
                <div t0SelectItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Small size</label>
        <ng-container t0Select placeholder="Select a fruit">
          <button t0SelectTrigger size="sm" class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit) {
                <div t0SelectItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Groups and a separator</label>
        <ng-container t0Select [(value)]="zone">
          <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              <div t0SelectGroupLabel>North America</div>
              <div t0SelectItem value="est">Eastern Time</div>
              <div t0SelectItem value="cst">Central Time</div>
              <div t0SelectItem value="pst" disabled>Pacific Time</div>
            </div>
            <div t0SelectSeparator></div>
            <div t0SelectGroup>
              <div t0SelectGroupLabel>Europe</div>
              <div t0SelectItem value="gmt">Greenwich Mean Time</div>
              <div t0SelectItem value="cet">Central European Time</div>
            </div>
          </div>
        </ng-container>
        <output class="text-sm text-muted-foreground">Value: {{ zone() }}</output>
      </div>

      <div t0Field>
        <label t0FieldLabel>Selected item over the trigger</label>
        <ng-container t0Select defaultValue="Blueberry">
          <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent alignItemWithTrigger>
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit) {
                <div t0SelectItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Multiple</label>
        <ng-container t0Select multiple [defaultValue]="['Apple', 'Grapes']">
          <button t0SelectTrigger class="w-full"><span t0SelectValue [maxLabels]="2"></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit) {
                <div t0SelectItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field>
        <label t0FieldLabel>Disabled</label>
        <ng-container t0Select disabled defaultValue="Apple">
          <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              <div t0SelectItem value="Apple">Apple</div>
            </div>
          </div>
        </ng-container>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Invalid</label>
        <ng-container t0Select placeholder="Select a fruit">
          <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit) {
                <div t0SelectItem [value]="fruit">{{ fruit }}</div>
              }
            </div>
          </div>
        </ng-container>
        <p t0FieldError>Choose a fruit.</p>
      </div>

      @for (look of looks; track look) {
        <div t0Field>
          <label t0FieldLabel>{{ look }}</label>
          <ng-container t0Select multiple [defaultValue]="['Banana']" [virtualFocus]="look === 'Highlight with virtualFocus'">
            <button
              t0SelectTrigger
              class="w-full"
              [class]="look === 'Highlight in another color' ? '[&>svg:last-child]:motion-morph data-open:[&>svg:last-child]:rotate-180' : ''"
            ><span t0SelectValue></span></button>
            <div t0SelectContent [class]="look === 'Highlight in another color' ? '[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]' : ''">
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (fruit of fruits; track fruit) {
                  <div t0SelectItem [value]="fruit">{{ fruit }}</div>
                }
              </div>
            </div>
          </ng-container>
        </div>
      }
    </div>
  `,
})
export class SelectLab {
  protected readonly fruits = ['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'];
  protected readonly looks = ['Highlight in the accent color', 'Highlight in another color', 'Highlight with virtualFocus'];
  protected readonly zone = signal<string | null>('cst');
}
