import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'app-root',
  imports: [Toaster],
  template: `<button id="before">Before</button><div t0Toaster [toaster]="queue"></div>`,
})
export class App {
  readonly queue = createToaster();

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  /** Shows a toast that stays until it is dismissed. */
  show(title: string): void {
    this.queue(title, { id: title, description: 'It stays until you close it.', duration: Infinity });
  }

  /** The toast with this title, or nothing once it is gone. */
  find(title: string): HTMLElement | undefined {
    return [...document.querySelectorAll<HTMLElement>('[data-slot="toast"]')].find((toast) => toast.textContent!.includes(title));
  }

  /** Where it is, and how much of it shows. */
  look(title: string): { x: number; y: number; height: number; opacity: number } | undefined {
    const toast = this.find(title);
    if (!toast) return undefined;
    const { x, y, height } = toast.getBoundingClientRect();
    return { x: Math.round(x), y: Math.round(y), height: Math.round(height), opacity: Number(getComputedStyle(toast).opacity) };
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
