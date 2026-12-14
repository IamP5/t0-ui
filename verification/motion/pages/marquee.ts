import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Marquee, MarqueeContent, type MarqueeDirection } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'app-root',
  imports: [Marquee, MarqueeContent],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="before">Before</button>
      <div class="grid w-100">
        <div
          id="long"
          t0Marquee
          aria-label="Letters"
          gap="20px"
          [duration]="duration()"
          [direction]="direction()"
          [(paused)]="paused"
          (beforePausedChange)="changes.push($event.value + ' ' + $event.reason + ' ' + $event.source)"
          [class]="vertical() ? 'h-60' : ''"
        >
          <ng-template t0MarqueeContent>
            @for (letter of letters; track letter) {
              <a class="block h-10 w-24 shrink-0 bg-muted" href="#" (click)="press($event, letter)">{{ letter }}</a>
            }
          </ng-template>
        </div>
      </div>
      <button id="after">After</button>
      <div id="short" t0Marquee hideToggle aria-label="Short" gap="20px" class="w-100">
        <ng-template t0MarqueeContent><i class="h-5 w-10 bg-muted"></i><i class="h-5 w-10 bg-muted"></i></ng-template>
      </div>
    </div>
  `,
})
export class App {
  readonly letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  readonly direction = signal<MarqueeDirection>('start');
  readonly duration = signal('40s');
  readonly paused = signal(false);
  readonly pressed: string[] = [];
  readonly changes: string[] = [];

  protected vertical() {
    return this.direction() === 'up' || this.direction() === 'down';
  }

  protected press(event: Event, letter: string) {
    event.preventDefault();
    this.pressed.push(letter);
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
