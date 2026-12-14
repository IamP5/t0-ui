import { Component, signal } from '@angular/core';
import { LucideCreditCard, LucidePackage, LucideTruck } from '@lucide/angular';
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
  selector: 'docs-stepper-lab',
  imports: [
    Button,
    LucideCreditCard,
    LucidePackage,
    LucideTruck,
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
    <div class="flex w-full max-w-2xl flex-col gap-10">
      <div t0Stepper #free="t0Stepper" defaultValue="two" aria-label="Free order">
        <ol t0StepperList>
          @for (step of ['one', 'two', 'three', 'four']; track step) {
            <li t0StepperItem [value]="step">
              <button t0StepperTrigger>
                <span t0StepperIndicator></span>
                <span t0StepperTitle>Free {{ step }}</span>
                <span t0StepperDescription>Any step, at any time</span>
              </button>
              <span t0StepperSeparator></span>
            </li>
          }
        </ol>
        <div t0StepperContents>
          @for (step of ['one', 'two', 'three', 'four']; track step) {
            <div t0StepperContent [value]="step">Content of free {{ step }}</div>
          }
        </div>
        <div class="flex flex-wrap gap-2">
          <button t0Button size="sm" variant="outline" (click)="free.previous()">Back in the free order</button>
          <button t0Button size="sm" (click)="free.next()">Next in the free order</button>
          <span class="text-sm text-muted-foreground">Step {{ free.state().current }} of {{ free.state().total }}</span>
        </div>
      </div>

      <div t0Stepper linear [(value)]="linear" aria-label="Fixed order">
        <ol t0StepperList>
          @for (step of ['account', 'plan', 'team']; track step) {
            <li t0StepperItem [value]="step">
              <button t0StepperTrigger>
                <span t0StepperIndicator></span>
                <span t0StepperTitle>Linear {{ step }}</span>
              </button>
              <span t0StepperSeparator></span>
            </li>
          }
        </ol>
        <button t0Button size="sm" class="self-start" (click)="linear.set('end')">End the fixed order</button>
      </div>

      <div t0Stepper defaultValue="wrong" aria-label="Every state">
        <ol t0StepperList>
          <li t0StepperItem value="done" complete>
            <button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>Done step</span><span t0StepperDescription>Saved</span></button>
            <span t0StepperSeparator></span>
          </li>
          <li t0StepperItem value="wrong" invalid>
            <button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>Wrong step</span><span t0StepperDescription>The date is in the past</span></button>
            <span t0StepperSeparator></span>
          </li>
          <li t0StepperItem value="next">
            <button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>Upcoming step</span><span t0StepperDescription>Nothing here yet</span></button>
            <span t0StepperSeparator></span>
          </li>
          <li t0StepperItem value="off" disabled>
            <button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>Disabled step</span><span t0StepperDescription>Not for this order</span></button>
            <span t0StepperSeparator></span>
          </li>
        </ol>
      </div>

      <div t0Stepper defaultValue="ship" aria-label="With icons" class="[--stepper-marker:--spacing(10)]">
        <ol t0StepperList>
          <li t0StepperItem value="pack">
            <button t0StepperTrigger><span t0StepperIndicator><svg lucidePackage /></span><span t0StepperTitle>Packed box</span></button>
            <span t0StepperSeparator></span>
          </li>
          <li t0StepperItem value="ship">
            <button t0StepperTrigger><span t0StepperIndicator><svg lucideTruck /></span><span t0StepperTitle>Shipped box</span></button>
            <span t0StepperSeparator></span>
          </li>
          <li t0StepperItem value="pay">
            <button t0StepperTrigger><span t0StepperIndicator><svg lucideCreditCard /></span><span t0StepperTitle>Paid box</span></button>
            <span t0StepperSeparator></span>
          </li>
        </ol>
      </div>

      <div t0Stepper orientation="vertical" defaultValue="middle" aria-label="Vertical order">
        <ol t0StepperList class="w-60">
          @for (step of ['top', 'middle', 'bottom']; track step) {
            <li t0StepperItem [value]="step">
              <button t0StepperTrigger>
                <span t0StepperIndicator></span>
                <span t0StepperTitle>Vertical {{ step }}</span>
                <span t0StepperDescription>A description that is long enough to wrap</span>
              </button>
              <span t0StepperSeparator></span>
            </li>
          }
        </ol>
        <div t0StepperContents>
          @for (step of ['top', 'middle', 'bottom']; track step) {
            <div t0StepperContent [value]="step">Content of vertical {{ step }}</div>
          }
        </div>
      </div>

      <div t0Stepper defaultValue="b" aria-label="Markers alone" class="max-w-xs">
        <ol t0StepperList>
          @for (step of ['a', 'b', 'c']; track step) {
            <li t0StepperItem [value]="step">
              <button t0StepperTrigger [attr.aria-label]="'Marker ' + step"><span t0StepperIndicator></span></button>
              <span t0StepperSeparator></span>
            </li>
          }
        </ol>
      </div>
    </div>
  `,
})
export class StepperLab {
  protected readonly linear = signal('plan');
}
