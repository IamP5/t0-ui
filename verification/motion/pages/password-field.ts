import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from '@/components/ui/password-field/password-field';

@Component({
  selector: 'app-root',
  imports: [PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div class="flex w-80 flex-col items-start gap-6 p-10">
      <div id="box" t0PasswordInput defaultValue="made-up-value" [(visible)]="visible">
        <input id="control" t0PasswordInputControl aria-label="Password" />
        <button id="toggle" t0PasswordInputToggle></button>
      </div>
    </div>
  `,
})
export class App {
  readonly visible = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
