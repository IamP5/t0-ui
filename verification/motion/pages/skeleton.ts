import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'app-root',
  imports: [Skeleton],
  template: `
    <div id="pulse" t0Skeleton class="h-10 w-[200px]"></div>
    <div id="still" t0Skeleton class="h-10 w-[200px] animate-none"></div>
    <div id="shimmer" t0Skeleton variant="shimmer" class="h-10 w-[200px]"></div>
    <div id="own" t0Skeleton variant="shimmer" class="h-10 w-[200px] [--shimmer-color:var(--border)] [--shimmer-duration:1s]"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
