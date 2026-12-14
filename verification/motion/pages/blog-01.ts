import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Blog01 } from '@/blocks/blog-01/index';

@Component({
  selector: 'app-root',
  imports: [Blog01],
  template: `
    <t0-blog-01 />
    <div style="height: 900px"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
