import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'app-root',
  imports: [CopyButton],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="text" t0CopyButton [value]="value()" (copySuccess)="copies.push($event)" (copyError)="errors.push($event)">Copy the install command</button>
      <button id="stable" t0CopyButton stable value="stable">Copy the install command</button>
      <button id="icon" t0CopyButton size="icon" value="icon"></button>
      <button id="rtl" t0CopyButton dir="rtl" value="rtl">Copy the install command</button>
    </div>
  `,
})
export class App {
  readonly value = signal('pnpm dlx t0');
  readonly copies: string[] = [];
  readonly errors: unknown[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
