import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { UserMenu01 } from '@/blocks/user-menu-01/index';

@Component({ selector: 'app-root', imports: [UserMenu01], template: `<t0-user-menu-01 />` })
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
