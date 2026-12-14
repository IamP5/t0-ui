import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';
import { Radio, RadioGroup, RadioGroupIndicator } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-lab',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Label, Radio, RadioGroup, RadioGroupIndicator],
  template: `
    <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      <div t0Field>
        <label t0FieldLabel>Nothing chosen</label>
        <div t0RadioGroup>
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Default value</label>
        <div t0RadioGroup defaultValue="sms">
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Whole group disabled</label>
        <div t0RadioGroup defaultValue="email" disabled>
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>One radio locked</label>
        <div t0RadioGroup defaultValue="daily">
          <label t0Label><button t0Radio value="hourly" disabled></button> Hourly</label>
          <label t0Label><button t0Radio value="daily"></button> Daily</label>
          <label t0Label><button t0Radio value="weekly"></button> Weekly</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Read-only</label>
        <div t0RadioGroup defaultValue="pro" readOnly>
          <label t0Label><button t0Radio value="free"></button> Free</label>
          <label t0Label><button t0Radio value="pro"></button> Pro</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Required</label>
        <div t0RadioGroup required name="updates">
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Stops at the ends</label>
        <div t0RadioGroup defaultValue="low" [loop]="false">
          <label t0Label><button t0Radio value="low"></button> Low</label>
          <label t0Label><button t0Radio value="medium"></button> Medium</label>
          <label t0Label><button t0Radio value="high"></button> High</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Custom classes</label>
        <div t0RadioGroup defaultValue="left" class="flex w-fit gap-4">
          <label t0Label><button t0Radio value="left" class="size-5"></button> Left</label>
          <label t0Label><button t0Radio value="right" class="size-5"></button> Right</label>
        </div>
      </div>
      <div t0RadioGroup aria-label="Radios with an error" defaultValue="yearly">
        <div t0Field [invalid]="true" orientation="horizontal">
          <button t0Radio value="monthly"></button>
          <label t0FieldLabel>Monthly</label>
        </div>
        <div t0Field [invalid]="true" orientation="horizontal">
          <button t0Radio value="yearly"></button>
          <label t0FieldLabel>Yearly</label>
        </div>
      </div>
      <div t0RadioGroup aria-label="Choice cards" defaultValue="team" class="sm:col-span-2">
        <label t0FieldLabel>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Hobby</div>
              <p t0FieldDescription>Free for personal projects.</p>
            </div>
            <button t0Radio value="hobby"></button>
          </div>
        </label>
        <label t0FieldLabel>
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Team</div>
              <p t0FieldDescription>For teams that ship together.</p>
            </div>
            <button t0Radio value="team"></button>
          </div>
        </label>
      </div>
      <div t0RadioGroup aria-label="Cards in two columns" defaultValue="lisbon" class="sm:col-span-2 sm:grid-cols-2">
        <span t0RadioGroupIndicator></span>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Lisbon</div>
              <p t0FieldDescription>Close to most of your readers.</p>
            </div>
            <button t0Radio value="lisbon"></button>
          </div>
        </label>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Dublin</div>
              <p t0FieldDescription>The lowest price.</p>
            </div>
            <button t0Radio value="dublin"></button>
          </div>
        </label>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Frankfurt</div>
              <p t0FieldDescription>Two zones, with a copy in each, for data that must not be lost.</p>
            </div>
            <button t0Radio value="frankfurt"></button>
          </div>
        </label>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal" disabled>
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Madrid</div>
              <p t0FieldDescription>No room left.</p>
            </div>
            <button t0Radio value="madrid"></button>
          </div>
        </label>
      </div>
      <div t0RadioGroup aria-label="Cards to choose from" class="content-start">
        <span t0RadioGroupIndicator></span>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Weekdays</div>
              <p t0FieldDescription>From Monday to Friday.</p>
            </div>
            <button t0Radio value="weekdays"></button>
          </div>
        </label>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Every day</div>
              <p t0FieldDescription>On Saturday and Sunday too.</p>
            </div>
            <button t0Radio value="daily"></button>
          </div>
        </label>
      </div>
      <div t0RadioGroup aria-label="Cards that are disabled" defaultValue="owner" disabled class="content-start">
        <span t0RadioGroupIndicator></span>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Owner</div>
              <p t0FieldDescription>Can change everything.</p>
            </div>
            <button t0Radio value="owner"></button>
          </div>
        </label>
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div class="text-sm leading-snug font-medium">Viewer</div>
              <p t0FieldDescription>Can read and nothing else.</p>
            </div>
            <button t0Radio value="viewer"></button>
          </div>
        </label>
      </div>
    </div>
  `,
})
export class RadioGroupLab {}
