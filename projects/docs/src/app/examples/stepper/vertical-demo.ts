import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper/stepper';

@Component({
  selector: 'docs-stepper-vertical-demo',
  imports: [
    Button,
    Stepper,
    StepperContent,
    StepperContents,
    StepperDescription,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
  ],
  template: `
    <div t0Stepper #stepper="t0Stepper" orientation="vertical" defaultValue="domain" aria-label="Set up your site" class="max-w-xl flex-col sm:flex-row sm:gap-10">
      <ol t0StepperList class="sm:w-52">
        @for (step of steps; track step.value) {
          <li t0StepperItem [value]="step.value">
            <button t0StepperTrigger>
              <span t0StepperIndicator></span>
              <span t0StepperTitle>{{ step.title }}</span>
              <span t0StepperDescription>{{ step.description }}</span>
            </button>
            <span t0StepperSeparator></span>
          </li>
        }
      </ol>
      <div t0StepperContents>
        @for (step of steps; track step.value) {
          <div t0StepperContent [value]="step.value" class="flex flex-col items-start gap-4">
            <p class="text-muted-foreground">{{ step.text }}</p>
            <button t0Button (click)="stepper.goTo(step.next)">{{ step.action }}</button>
          </div>
        }
        <div t0StepperContent value="live" aria-label="Your site is live" class="flex flex-col items-start gap-4">
          <p class="text-muted-foreground">Your site is live. Every step is done, and you can still go back to one.</p>
          <button t0Button variant="outline" (click)="stepper.goTo('import')">Start again</button>
        </div>
      </div>
    </div>
  `,
})
export class StepperVerticalDemo {
  protected readonly steps = [
    { value: 'import', next: 'domain', title: 'Import', description: 'From a Git repository', text: 'Choose the repository that holds your site. Each push to its main branch deploys a new version.', action: 'Import repository' },
    { value: 'domain', next: 'launch', title: 'Domain', description: 'Where people find it', text: 'Use an address you own, or keep the one we made for you. You can add more addresses later.', action: 'Save domain' },
    { value: 'launch', next: 'live', title: 'Launch', description: 'Open it to everyone', text: 'The site is checked one more time and then opens.', action: 'Launch site' },
  ];
}
