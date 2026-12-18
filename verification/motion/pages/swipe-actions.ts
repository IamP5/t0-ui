import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle } from '@/components/ui/alert-dialog/alert-dialog';
import { SwipeActionsExitDemo } from '../../../projects/docs/src/app/examples/swipe-actions/exit-demo';
import { SwipeActionsRevealDemo } from '../../../projects/docs/src/app/examples/swipe-actions/reveal-demo';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SwipeAction,
  SwipeActions,
  SwipeActionsContent,
  SwipeActionsGroup,
  type SwipeActionsOpenChange,
  type SwipeActionsSide,
} from '@/components/ui/swipe-actions/swipe-actions';

@Component({
  selector: 'app-root',
  imports: [
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsExitDemo,
    SwipeActionsGroup,
    SwipeActionsRevealDemo,
  ],
  template: `
    <div class="flex w-100 flex-col gap-6 p-10">
      <button id="before">Before</button>
      <ul class="flex flex-col gap-6">
        @for (name of names(); track name) {
          <li [inert]="leaving() === name">
            <div t0SwipeActions haptics #row="t0SwipeActions" [id]="name" [attr.aria-label]="name" (beforeOpenChange)="changed($event)">
              <div t0SwipeActionsGroup side="start" [id]="name + '-start'">
                <button t0SwipeAction [id]="name + '-pin'" (action)="log('pin ' + name)">Pin</button>
              </div>
              <div t0SwipeActionsContent [id]="name + '-content'">
                <div class="flex h-16 items-center gap-2">
                  <button [id]="name + '-inside'" (click)="log('inside ' + name)">Inside</button>
                  <a href="#nowhere" [id]="name + '-link'" (click)="log('link ' + name)">A link</a>
                  <button class="ms-auto" [id]="name + '-more'" (click)="row.show('end', { focus: true })">More</button>
                  <input [id]="name + '-input'" class="w-20" value="some text" aria-label="Text" />
                </div>
              </div>
              <div t0SwipeActionsGroup side="end" [id]="name + '-end'">
                <button t0SwipeAction [id]="name + '-keep'" (action)="log('keep ' + name)">{{ label() }}</button>
                <button t0SwipeAction variant="destructive" fullSwipe [disabled]="locked()" [id]="name + '-delete'" (action)="remove(name)">Delete</button>
              </div>
            </div>
          </li>
        }
      </ul>
      <div t0SwipeActions id="open" aria-label="Open" defaultOpen="start">
        <div t0SwipeActionsGroup side="start" id="open-start"><button t0SwipeAction>{{ label() }}</button></div>
        <div t0SwipeActionsContent id="open-content"><div class="h-16">Open at first</div></div>
      </div>
      <div t0SwipeActions id="bound" aria-label="Bound" [open]="side()">
        <div t0SwipeActionsContent id="bound-content"><div class="h-16">Bound</div></div>
        <div t0SwipeActionsGroup side="end" id="bound-end"><button t0SwipeAction>Bound</button></div>
      </div>
      <div t0SwipeActions id="menu" aria-label="With a menu">
        <div t0SwipeActionsContent id="menu-content">
          <div class="flex h-16 items-center justify-end">
            <ng-container t0Menu (openChange)="menu.push($event)">
              <button t0MenuTrigger id="menu-trigger">Menu</button>
              <div t0MenuContent id="menu-popup"><div t0MenuItem value="rename">Rename</div></div>
            </ng-container>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end" id="menu-end"><button t0SwipeAction>Keep</button></div>
      </div>
      <button id="after">After</button>
      <ng-container t0AlertDialog [(open)]="asking">
        <div t0AlertDialogContent>
          <h2 t0AlertDialogTitle>Delete the row?</h2>
          <button t0AlertDialogClose id="cancel">Cancel</button>
        </div>
      </ng-container>
      <docs-swipe-actions-exit-demo id="exit" />
      <docs-swipe-actions-reveal-demo id="reveal" />
    </div>
  `,
})
export class App {
  readonly names = signal(['one', 'two', 'three']);
  readonly label = signal('Keep');
  readonly locked = signal(false);
  readonly leaving = signal<string | null>(null);
  /** Delete asks first. */
  readonly asks = signal(false);
  readonly asking = signal(false);
  readonly stays = signal(false);
  readonly side = signal<SwipeActionsSide | null>(null);
  readonly logged: string[] = [];
  readonly changes: string[] = [];
  /** What the menu of the last row said. */
  readonly menu: boolean[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  changed({ open, reason, source }: SwipeActionsOpenChange): void {
    this.changes.push(`${open}:${reason}:${source}`);
  }

  log(what: string): void {
    this.logged.push(what);
  }

  remove(name: string): void {
    this.log(`delete ${name}`);
    if (this.asks()) this.asking.set(true);
    else if (!this.stays()) this.names.update((all) => all.filter((other) => other !== name));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
