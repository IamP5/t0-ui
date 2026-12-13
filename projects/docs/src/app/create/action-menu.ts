import { Component, input, model, output } from '@angular/core';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command/command';
import { PopupLazy } from '@/lib/popup';
import { EXPLORER_GROUPS, type ItemName } from './items';

// Upstream's hooks/use-action-menu.ts: an item is found by its title and by the words of its kind.
const KEYWORDS: Record<string, string[]> = {
  Blocks: ['block', 'blocks', 'component', 'components'],
  Examples: ['item', 'items', 'component', 'components'],
  Theme: ['theme'],
};

const ITEMS = EXPLORER_GROUPS.flatMap((group) => group.items.map((item) => ({ ...item, keywords: KEYWORDS[group.label] ?? [] })));

// Upstream's components/action-menu.tsx: Navigate... of the menu, a search of everything the
// preview can draw. It lists the items of the Preview picker, in its order.
@Component({
  selector: 'docs-create-action-menu',
  imports: [Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, PopupLazy],
  host: { class: 'contents' },
  template: `
    <div t0CommandDialog [open]="open()" (openChange)="open.set($event)" class="animate-none!">
      <ng-container *t0PopupLazy>
        <div t0Command loop (action)="choose($event.value)">
          <div t0CommandInput placeholder="Search"></div>
          <div t0CommandList>
            <div t0CommandEmpty>No items found.</div>
            <div t0CommandGroup>
              @for (item of items; track item.value) {
                <div
                  t0CommandItem
                  [value]="item.value"
                  [keywords]="item.keywords"
                  [attr.data-checked]="item.value === active()"
                  class="px-2"
                >
                  {{ item.label }}
                </div>
              }
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class ActionMenu {
  readonly open = model(false);
  /** The item the preview draws, which the list marks. */
  readonly active = input.required<ItemName>();
  readonly chosen = output<ItemName>();

  protected readonly items = ITEMS;

  protected choose(value: string): void {
    this.chosen.emit(value as ItemName);
    this.open.set(false);
  }
}
