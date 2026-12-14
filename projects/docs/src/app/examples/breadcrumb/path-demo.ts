import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Button } from '@/components/ui/button/button';
import { Presence, presenceList } from '@/lib/presence';

const FOLDERS: Readonly<Record<string, readonly string[]>> = {
  Home: ['Projects', 'Invoices'],
  Projects: ['Website', 'Mobile app'],
  Website: ['Images', 'Fonts'],
};

@Component({
  selector: 'docs-breadcrumb-path-demo',
  imports: [Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, Presence],
  template: `
    <div class="grid w-full max-w-md content-start gap-4">
      <nav t0Breadcrumb aria-label="Folder">
        <ol t0BreadcrumbList>
          @for (row of rows(); track row.item; let first = $first) {
            @if (!first) {
              <li
                t0BreadcrumbSeparator
                class="motion-presence motion-fade motion-slide motion-slide-from-start [--motion-slide-distance:var(--motion-distance-sm)]"
                [t0Presence]="row.present"
                [presenceEnter]="row.added"
              ></li>
            }
            <li
              t0BreadcrumbItem
              class="motion-presence motion-fade motion-slide motion-slide-from-start [--motion-slide-distance:var(--motion-distance-sm)]"
              [t0Presence]="row.present"
              [presenceEnter]="row.added"
              (exited)="row.done()"
            >
              @if (row.item === current()) {
                <span t0BreadcrumbPage>{{ row.item }}</span>
              } @else {
                <a t0BreadcrumbLink href="#" (click)="$event.preventDefault(); goTo(row.item)">{{ row.item }}</a>
              }
            </li>
          }
        </ol>
      </nav>
      <p #place tabindex="-1" class="text-sm outline-none">{{ folders().length || 'No' }} folders in {{ current() }}</p>
      <div class="flex min-h-9 flex-wrap items-start gap-2">
        @for (folder of folders(); track folder) {
          <button t0Button variant="outline" size="sm" (action)="open(folder)">{{ folder }}</button>
        }
      </div>
    </div>
  `,
})
export class BreadcrumbPathDemo {
  private readonly injector = inject(Injector);
  private readonly place = viewChild.required<ElementRef<HTMLElement>>('place');

  protected readonly path = signal<readonly string[]>(['Home', 'Projects']);
  protected readonly rows = presenceList(this.path, (name) => name);
  protected readonly current = computed(() => this.path().at(-1)!);
  protected readonly folders = computed(() => FOLDERS[this.current()] ?? []);

  protected open(folder: string) {
    this.#show([...this.path(), folder]);
  }

  protected goTo(folder: string) {
    this.#show(this.path().slice(0, this.path().indexOf(folder) + 1));
  }

  #show(path: readonly string[]) {
    // A step that is still leaving goes at once, so the new one does not appear behind it.
    for (const row of this.rows()) if (!row.present) row.done();
    this.path.set(path);
    // The pressed link or button leaves the page with the old path. Focus moves once the new path is
    // there, so a screen reader reads the new text.
    afterNextRender({ write: () => this.place().nativeElement.focus({ preventScroll: true }) }, { injector: this.injector });
  }
}
