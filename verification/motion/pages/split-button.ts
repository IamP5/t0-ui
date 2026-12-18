import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActionButton } from '@/components/ui/action-button/action-button';
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';

@Component({
  selector: 'app-root',
  imports: [ActionButton, Menu, MenuContent, MenuRadioGroup, MenuRadioItem, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <div id="split" t0SplitButton aria-label="Merge">
        <button id="main" t0SplitButtonAction [label]="method()" (action)="presses = presses + 1"></button>
        <ng-container t0Menu [presentation]="presentation()">
          <button id="more" t0SplitButtonTrigger aria-label="Merge options"></button>
          <div id="menu" t0MenuContent align="end" class="w-60">
            <div t0MenuRadioGroup [(value)]="method">
              @for (choice of choices; track choice) {
                <div t0MenuRadioItem [id]="choice.split(' ')[0]" [value]="choice" closeOnSelect>{{ choice }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>
      <button id="send" t0ActionButton arrow>Send invite</button>
    </div>
  `,
})
export class App {
  readonly choices = ['Squash and merge', 'Merge', 'Rebase and merge, then delete the branch'];
  readonly method = signal(this.choices[0]!);
  readonly presentation = signal<'popover' | 'sheet'>('popover');
  presses = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
