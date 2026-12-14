import { Component, viewChild, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Notifications01 } from '../../../projects/registry/src/blocks/notifications-01/index';

@Component({ selector: 'app-root', imports: [Notifications01], template: '<t0-notifications-01 />' })
export class App {
  private readonly block = viewChild.required(Notifications01);

  /** Gives the first notification another sender. */
  rename(from: string): void {
    this.block()['all'].update((all) => all.map((row, index) => (index ? row : { ...row, from })));
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
