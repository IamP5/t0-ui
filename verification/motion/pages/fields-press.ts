import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Button } from '@/components/ui/button/button';
import { Stepper, StepperContent, StepperContents, StepperItem, StepperList, StepperTrigger } from '@/components/ui/stepper/stepper';
import { TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef } from '@/components/ui/tag-input/tag-input';
import type { Token, TokenInputValue } from '@ui-sdk/angular/token-input';

// A button under a field that grows when the focus leaves it, and a button at the end of a step whose
// content grows by a line while the button is pressed, as when a field shows its error. Each press has
// to reach its button.
@Component({
  selector: 'app-root',
  imports: [Button, Stepper, StepperContent, StepperContents, StepperItem, StepperList, StepperTrigger, TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef],
  template: `
    <div class="flex flex-col items-start gap-4 p-10">
      <div t0TokenInput id="field" class="w-60" [createToken]="tag" [(value)]="value">
        <div t0TokenInputEditor id="editor" aria-label="Topics"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken class="px-4">{{ token.label }}</span>
      </div>
      <button t0Button id="save" (click)="saved.set(labels())">Save</button>

      <div t0Stepper class="w-80" value="a" aria-label="Flow">
        <ol t0StepperList>
          <li t0StepperItem value="a"><button t0StepperTrigger>Step a</button></li>
        </ol>
        <div id="contents" t0StepperContents>
          <div t0StepperContent value="a">
            @if (more()) {
              <p id="more" class="h-5">An error that takes a line.</p>
            }
            <button t0Button id="next" (mousedown)="more.set(true)" (click)="pressed.set(pressed() + 1)">Next</button>
          </div>
        </div>
        <p id="below">Below</p>
      </div>
    </div>
  `,
})
export class App {
  protected readonly tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });
  readonly value = signal<TokenInputValue>([this.tag('Angular'), this.tag('Signals')]);
  /** What the click on Save found in the field. */
  readonly saved = signal<string[] | undefined>(undefined);
  readonly more = signal(false);
  readonly pressed = signal(0);

  labels(): string[] {
    return this.value().map((part) => (typeof part === 'string' ? `"${part}"` : part.label));
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
