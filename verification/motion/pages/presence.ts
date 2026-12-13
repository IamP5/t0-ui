import { Component, linkedSignal, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Presence, presenceList } from '@/lib/presence';

const ROW =
  'motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr]';

@Component({
  selector: 'app-root',
  imports: [Presence],
  template: `
    @if (shown()) {
      <p id="note" class="motion-presence motion-fade motion-zoom h-10 w-40" [t0Presence]="open()" (exited)="exits = exits + 1; shown.set(false)">Saved</p>
    }
    <ul id="list">
      @for (row of rows(); track row.item.id) {
        <li [id]="row.item.id" [class]="rowClass" [t0Presence]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
          <div class="min-h-0 overflow-hidden"><button class="h-10" [id]="'remove-' + row.item.id">Remove</button></div>
        </li>
      }
    </ul>
  `,
})
export class App {
  protected readonly rowClass = ROW;
  exits = 0;
  readonly open = signal(false);
  readonly shown = linkedSignal<boolean, boolean>({ source: this.open, computation: (open, previous) => open || (previous?.value ?? false) });
  readonly tasks = signal(['a', 'b', 'c'].map((id) => ({ id })));
  readonly rows = presenceList(this.tasks, (task) => task.id);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
