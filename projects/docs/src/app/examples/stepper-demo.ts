import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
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
  selector: 'docs-stepper-demo',
  imports: [
    Button,
    Card,
    CardContent,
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
    <div t0Stepper #stepper="t0Stepper" defaultValue="delivery" aria-label="Checkout" class="max-w-xl">
      <ol t0StepperList>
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
          <div t0StepperContent [value]="step.value">
            <div t0Card>
              <ul t0CardContent class="flex flex-col gap-2">
                @for (line of step.lines; track line) {
                  <li>{{ line }}</li>
                }
              </ul>
            </div>
          </div>
        }
      </div>
      <div class="flex justify-between">
        <button t0Button variant="outline" [disabled]="stepper.state().first" focusableWhenDisabled (click)="stepper.previous()">Back</button>
        <button t0Button [disabled]="stepper.state().last" focusableWhenDisabled (click)="stepper.next()">Next</button>
      </div>
    </div>
  `,
})
export class StepperDemo {
  protected readonly steps = [
    { value: 'cart', title: 'Cart', description: 'Two items', lines: ['Linen shirt, size M.', 'Wool scarf, dark green.'] },
    {
      value: 'delivery',
      title: 'Delivery',
      description: 'Home address',
      lines: ['Ada Lovelace, 12 St James Square, London.', 'Standard delivery arrives on Thursday.', 'Left with a neighbor when nobody is home.'],
    },
    { value: 'payment', title: 'Payment', description: 'Card or bank', lines: ['The card that ends in 4242.'] },
    { value: 'review', title: 'Review', description: 'Check and order', lines: ['Two items for $148.', 'Free returns for 30 days.'] },
  ];
}
