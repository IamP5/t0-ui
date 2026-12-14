import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper/stepper';

// The browser checks each form before it lets `submit` through, so a step is done before the next shows.
@Component({
  selector: 'docs-stepper-linear-demo',
  imports: [
    Button,
    Field,
    FieldDescription,
    FieldLabel,
    Input,
    Stepper,
    StepperContent,
    StepperContents,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
  ],
  template: `
    <div t0Stepper linear [(value)]="step" aria-label="New project" class="max-w-md">
      <ol t0StepperList>
        @for (item of steps; track item.value) {
          <li t0StepperItem [value]="item.value">
            <button t0StepperTrigger>
              <span t0StepperIndicator></span>
              <span t0StepperTitle>{{ item.title }}</span>
            </button>
            <span t0StepperSeparator></span>
          </li>
        }
      </ol>
      <div t0StepperContents>
        <form t0StepperContent value="details" class="flex flex-col gap-4" (submit)="show('link', $event)">
          <div t0Field>
            <label t0FieldLabel>Project name</label>
            <input t0Input required autocomplete="off" [value]="name()" (valueChange)="name.set($event)" />
          </div>
          <div class="flex justify-end">
            <button t0Button type="submit">Continue</button>
          </div>
        </form>
        <form t0StepperContent value="link" class="flex flex-col gap-4" (submit)="show('invite', $event)">
          <div t0Field>
            <label t0FieldLabel>Web address</label>
            <input t0Input required autocomplete="off" pattern="[a-z0-9\\-]+" />
            <p t0FieldDescription>Small letters, digits and dashes. People open the project at this address.</p>
          </div>
          <div class="flex justify-between">
            <button t0Button type="button" variant="outline" (click)="show('details')">Change the name</button>
            <button t0Button type="submit">Invite people</button>
          </div>
        </form>
        <form t0StepperContent value="invite" class="flex flex-col gap-4" (submit)="show('done', $event)">
          <div t0Field>
            <label t0FieldLabel>Email of a teammate</label>
            <input t0Input type="email" autocomplete="off" />
            <p t0FieldDescription>You can leave this empty and invite people later.</p>
          </div>
          <div class="flex justify-between">
            <button t0Button type="button" variant="outline" (click)="show('link')">Change the address</button>
            <button t0Button type="submit">Create project</button>
          </div>
        </form>
        <div t0StepperContent value="done" aria-label="Project created" class="flex flex-col items-center gap-4 py-2 text-center">
          <p class="wrap-anywhere">{{ name() }} is ready.</p>
          <button t0Button variant="outline" (click)="show('details')">Start again</button>
        </div>
      </div>
    </div>
  `,
})
export class StepperLinearDemo {
  protected readonly steps = [
    { value: 'details', title: 'Details' },
    { value: 'link', title: 'Link' },
    { value: 'invite', title: 'Team' },
  ];
  protected readonly step = signal('details');
  protected readonly name = signal('Analytics');

  protected show(step: string, event?: Event) {
    event?.preventDefault();
    this.step.set(step);
  }
}
