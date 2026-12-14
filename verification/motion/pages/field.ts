import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Select, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'app-root',
  imports: [Field, FieldError, FieldLabel, Input, Select, SelectTrigger, SelectValue],
  template: `
    <div class="flex w-80 flex-col gap-6 p-10">
      <div id="field" t0Field [invalid]="invalid()" [shake]="shake()">
        <label id="label" t0FieldLabel>Name</label>
        <input id="input" t0Input />
        <p id="error" t0FieldError>Taken</p>
      </div>
      <div t0Field [shake]="shake()">
        <div id="row" class="flex justify-between"><label t0FieldLabel>Password</label><a href="#forgot">Forgot?</a></div>
        <input id="password" t0Input />
      </div>
      <div t0Field [shake]="shake()">
        <label t0FieldLabel>City</label>
        <div id="select" t0Select><button t0SelectTrigger><span t0SelectValue placeholder="Pick one"></span></button></div>
      </div>
      <div t0Field [invalid]="true">
        <label t0FieldLabel>Email</label>
        <input t0Input />
        <p id="first" t0FieldError>Wrong from the start</p>
      </div>
    </div>
  `,
})
export class App {
  readonly invalid = signal(false);
  readonly shake = signal(0);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
