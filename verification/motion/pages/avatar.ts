import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { AvatarGroupSpreadDemo } from '../../../projects/docs/src/app/examples/avatar/group-spread-demo';

@Component({
  selector: 'app-root',
  imports: [Avatar, AvatarFallback, AvatarGroupSpreadDemo, AvatarImage],
  template: `
    <div class="p-20">
      <button id="before">Before</button>
      <docs-avatar-group-spread-demo id="spread" class="block w-fit" />
      <span t0Avatar>
        <img id="image" t0AvatarImage [src]="src()" alt="Ada" />
        <span id="initials" t0AvatarFallback>AL</span>
      </span>
      @if (again()) {
        <span t0Avatar>
          <img id="cached" t0AvatarImage [src]="src()" alt="Ada again" />
          <span id="cached-initials" t0AvatarFallback>AL</span>
        </span>
      }
    </div>
  `,
})
export class App {
  readonly src = signal('');
  readonly again = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
