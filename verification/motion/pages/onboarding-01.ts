import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Onboarding01 } from '@/blocks/onboarding-01/index';

@Component({ selector: 'app-root', imports: [Onboarding01], template: `<t0-onboarding-01 />` })
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
