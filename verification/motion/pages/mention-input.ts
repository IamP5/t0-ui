import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Input } from '@/components/ui/input/input';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import { MentionInputCommandsDemo } from '../../../projects/docs/src/app/examples/mention-input/commands-demo';
import { MentionInputLoadingDemo } from '../../../projects/docs/src/app/examples/mention-input/loading-demo';

// A list with a highlight and its twin without one, `plain-<id>`, whose rows have to look the same. Their
// fields are so high that nothing else is behind a list. Then a list that is made when it opens, in another
// color, a field at the bottom edge, and two demos of the docs page.
@Component({
  selector: 'app-root',
  imports: [
    Input,
    MentionInputCommandsDemo,
    MentionInputLoadingDemo,
    PopupLazy,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuList,
  ],
  template: `
    <div class="grid h-svh grid-cols-[260px_260px_260px] content-start items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <ng-container t0TriggerMenu [triggers]="[{ char: '@' }]">
          <textarea t0Textarea t0TriggerMenuInput class="h-96" [id]="p + 'field'" [attr.aria-label]="p + 'comment'"></textarea>
          <div t0TriggerMenuContent [id]="p + 'popup'">
            @if (!p) {
              <span t0TriggerMenuHighlight id="fill"></span>
            }
            <div t0TriggerMenuEmpty [id]="p + 'empty'">No fruit found</div>
            <div t0TriggerMenuList>
              @for (fruit of fruits; track fruit) {
                <div t0TriggerMenuItem [value]="fruit" [label]="fruit" [id]="p + fruit">{{ fruit }} <small class="text-muted-foreground">fresh</small></div>
              }
            </div>
          </div>
        </ng-container>
      }
      <ng-container t0TriggerMenu [triggers]="[{ char: '@' }]">
        <textarea t0Textarea t0TriggerMenuInput id="brand-field" aria-label="Numbers"></textarea>
        <div t0TriggerMenuContent id="brand-popup" class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
          <span t0TriggerMenuHighlight id="brand-fill"></span>
          <ng-container *t0PopupLazy>
            <div t0TriggerMenuList>
              <div t0TriggerMenuItem value="one" id="one">One</div>
              <div t0TriggerMenuItem value="two" id="two">Two</div>
              <div t0TriggerMenuItem value="three" id="three">Three</div>
            </div>
          </ng-container>
        </div>
      </ng-container>
      <docs-mention-input-commands-demo id="commands" />
      <docs-mention-input-loading-demo id="loading" />
      <ng-container t0TriggerMenu [triggers]="[{ char: '@', items: fruits }]">
        <input t0Input t0TriggerMenuInput id="edge-field" aria-label="Edge" class="fixed end-2 bottom-2 w-60" />
        <div t0TriggerMenuContent id="edge-popup"><div t0TriggerMenuList></div></div>
      </ng-container>
    </div>
  `,
})
export class App {
  protected readonly fruits = ['apple', 'banana', 'cherry', 'fig', 'grape', 'kiwi', 'lemon', 'lime', 'mango', 'orange', 'papaya', 'peach', 'pear', 'plum'];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
