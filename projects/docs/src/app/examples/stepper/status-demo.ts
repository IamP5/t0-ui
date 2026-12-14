import { Component } from '@angular/core';
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper/stepper';

@Component({
  selector: 'docs-stepper-status-demo',
  imports: [Stepper, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperSeparator, StepperTitle, StepperTrigger],
  template: `
    <div t0Stepper defaultValue="files" aria-label="Application" class="max-w-xl">
      <ol t0StepperList>
        @for (step of steps; track step.value) {
          <li t0StepperItem [value]="step.value" [complete]="step.complete" [invalid]="step.invalid" [disabled]="step.disabled">
            <button t0StepperTrigger>
              <span t0StepperIndicator></span>
              <span t0StepperTitle>{{ step.title }}</span>
              <span t0StepperDescription>{{ step.description }}</span>
            </button>
            <span t0StepperSeparator></span>
          </li>
        }
      </ol>
    </div>
  `,
})
export class StepperStatusDemo {
  protected readonly steps = [
    { value: 'person', title: 'Person', description: 'Saved', complete: true, invalid: false, disabled: false },
    { value: 'income', title: 'Income', description: 'Add a salary slip', complete: false, invalid: true, disabled: false },
    { value: 'files', title: 'Files', description: 'Two of three', complete: false, invalid: false, disabled: false },
    { value: 'terms', title: 'Terms', description: 'Accepted', complete: true, invalid: false, disabled: false },
    { value: 'result', title: 'Result', description: 'From the bank', complete: false, invalid: false, disabled: true },
  ];
}
