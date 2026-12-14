import { Component, computed, linkedSignal, signal } from '@angular/core';
import { LucideArchive, LucideTrash2, LucideX } from '@lucide/angular';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { Label } from '@/components/ui/label/label';

const FILES = ['Contract.pdf', 'Floor plan.png', 'Invoice May.pdf', 'Invoice June.pdf'];

@Component({
  selector: 'docs-floating-button-group-demo',
  imports: [
    Checkbox,
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    Label,
    LucideArchive,
    LucideTrash2,
    LucideX,
  ],
  template: `
    <section aria-label="Files" class="relative w-full max-w-sm pb-14 outline-none" (keydown.escape)="selected.set([])">
      <ul class="flex flex-col">
        @for (file of files(); track file) {
          <li class="flex items-center gap-3 border-b py-2.5">
            <button t0Checkbox [id]="file" [checked]="selected().includes(file)" (checkedChange)="select(file, $event === true)"></button>
            <label t0Label [for]="file" class="flex-1 font-normal">{{ file }}</label>
          </li>
        }
      </ul>
      <p aria-live="polite" class="sr-only">{{ selected().length }} selected</p>
      <div
        t0FloatingButtonGroup
        [open]="selected().length > 0"
        [presenceEnter]="false"
        aria-label="Selected files"
        class="absolute inset-x-0 bottom-0 mx-auto"
      >
        <span class="px-2 text-muted-foreground tabular-nums">{{ shownCount() }} selected</span>
        <div t0FloatingButtonGroupSeparator></div>
        <button t0FloatingButtonGroupItem (click)="remove()"><svg lucideArchive data-icon="inline-start" /> Archive</button>
        <button t0FloatingButtonGroupItem (click)="remove()"><svg lucideTrash2 data-icon="inline-start" /> Delete</button>
        <div t0FloatingButtonGroupSeparator></div>
        <button t0FloatingButtonGroupItem size="icon-sm" aria-label="Clear the selection" (click)="selected.set([])">
          <svg lucideX />
        </button>
      </div>
    </section>
  `,
})
export class FloatingButtonGroupDemo {
  protected readonly files = signal(FILES);
  protected readonly selected = signal([FILES[1]!]);
  protected readonly count = computed(() => this.selected().length);
  // The bar is still on its way out when nothing is selected, so it keeps the last count.
  protected readonly shownCount = linkedSignal<number, number>({
    source: this.count,
    computation: (count, previous) => count || (previous?.value ?? 0),
  });

  protected select(file: string, on: boolean) {
    this.selected.update((selected) => (on ? [...selected, file] : selected.filter((other) => other !== file)));
  }

  protected remove() {
    const left = this.files().filter((file) => !this.selected().includes(file));
    this.files.set(left.length ? left : FILES);
    this.selected.set([]);
  }
}
