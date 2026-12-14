import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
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
  selector: 'app-root',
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
    <div class="w-[40rem] p-10">
      <div t0Stepper #s="t0Stepper" [(value)]="value" [orientation]="orientation()" aria-label="Flow">
        <ol t0StepperList>
          @for (step of ['a', 'b', 'c']; track step) {
            <li t0StepperItem [id]="'item-' + step" [value]="step" [invalid]="step === wrong()">
              <button t0StepperTrigger [id]="step">
                <span t0StepperIndicator [id]="'mark-' + step"></span>
                <span t0StepperTitle>Step {{ step }}</span>
                <span t0StepperDescription [id]="'about-' + step">About {{ step }}</span>
              </button>
              <span t0StepperSeparator [id]="'line-' + step"></span>
            </li>
          }
        </ol>
        <div id="contents" t0StepperContents>
          <div id="content-a" t0StepperContent value="a">
            <button id="inside" t0Button (click)="s.next()">Inside</button>
          </div>
          <div id="content-b" t0StepperContent value="b">
            <input id="field" class="h-9 w-full border" />
            <p class="h-40">A content that is taller than the others.</p>
          </div>
          <div id="content-c" t0StepperContent value="c">The last one</div>
        </div>
        <p id="below">Below</p>
      </div>
    </div>
  `,
})
export class App {
  readonly value = signal('a');
  readonly wrong = signal('');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
