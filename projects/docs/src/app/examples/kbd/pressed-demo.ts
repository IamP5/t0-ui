import { Component, signal } from '@angular/core';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-kbd-pressed-demo',
  imports: [Kbd, KbdGroup],
  host: {
    '(document:keydown)': 'hold($event.key, true)',
    '(document:keyup)': 'hold($event.key, false)',
    '(window:blur)': 'held.set([])',
  },
  template: `
    <div class="flex flex-col items-center gap-4">
      <kbd t0KbdGroup>
        <kbd t0Kbd [pressed]="held().includes('shift')">Shift</kbd>
        <span>+</span>
        <kbd t0Kbd [pressed]="held().includes('k')">K</kbd>
      </kbd>
      <p class="text-sm text-muted-foreground">Hold these keys on your keyboard.</p>
    </div>
  `,
})
export class KbdPressedDemo {
  protected readonly held = signal<readonly string[]>([]);

  protected hold(key: string, down: boolean): void {
    const name = key.toLowerCase();
    this.held.update((held) => [...held.filter((other) => other !== name), ...(down ? [name] : [])]);
  }
}
