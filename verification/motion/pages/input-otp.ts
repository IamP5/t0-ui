import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';

@Component({
  selector: 'app-root',
  imports: [OTPInput, OTPInputGroup, OTPInputSlot],
  template: `
    <div class="p-10">
      <div id="code" t0OTPInput aria-label="Code" [maxLength]="4" defaultValue="12" [shake]="shake()">
        <ng-template>
          <div t0OTPInputGroup>
            @for (index of [0, 1, 2, 3]; track index) {
              <div [id]="'slot-' + index" t0OTPInputSlot [index]="index"></div>
            }
          </div>
        </ng-template>
      </div>
    </div>
  `,
})
export class App {
  readonly shake = signal(0);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
