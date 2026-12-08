import { DOCUMENT } from '@angular/common';
import { Component, type WritableSignal, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { LucideCornerDownLeft } from '@lucide/angular';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command/command';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog/dialog';
import { Separator } from '@/components/ui/separator/separator';
import { SiteIcon, tablerArrowRight } from '../icons';
import { MENU, MENU_ITEMS, matches } from './menu';

const HINTS = { page: 'Go to Page', component: 'Go to Page', color: 'Copy OKLCH' } as const;

@Component({
  selector: 'site-command-menu-dialog',
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    LucideCornerDownLeft,
    Separator,
    SiteIcon,
  ],
  host: { class: 'contents', '(document:keydown)': 'copyHighlighted($event)' },
  // The command clears a typed search on Escape and keeps the dialog open; upstream's cmdk closes on that Escape, so the
  // search's own escape-key change closes the dialog too.
  template: `
    <ng-container t0Dialog [open]="open()()" (openChange)="open().set($event)">
      <div
        t0DialogContent
        [showCloseButton]="false"
        [finalFocus]="returnFocus()"
        [container]="body"
        class="fixed top-[15%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-0 gap-4 border bg-background duration-200 outline-none sm:max-w-lg rounded-xl border-none bg-clip-padding p-2 pb-11 shadow-[0_25px_50px_-12px_rgb(0_0_0/0.25)] ring-4 ring-neutral-200/80 dark:bg-neutral-900 dark:ring-neutral-800"
      >
        <div t0DialogHeader class="sr-only">
          <h2 t0DialogTitle>Command menu</h2>
          <p t0DialogDescription>Search for a command to run...</p>
        </div>
        @if (open()()) {
          <div
            t0Command
            [filter]="matches"
            [defaultValue]="first"
            (valueChange)="highlighted.set($event)"
            (beforeQueryChange)="$event.reason === 'escape-key' && open().set(false)"
            (action)="run($event.value)"
            class="rounded-none! bg-transparent p-0 **:data-[slot=command-input]:h-9! **:data-[slot=command-input]:py-0 **:data-[slot=command-input-wrapper]:mb-0 **:data-[slot=command-input-wrapper]:h-9! **:data-[slot=command-input-wrapper]:rounded-md **:data-[slot=command-input-wrapper]:border **:data-[slot=command-input-wrapper]:border-input **:data-[slot=command-input-wrapper]:bg-input/50 **:data-[slot=command-input-wrapper]:p-0 **:data-[slot=input-group]:h-full! **:data-[slot=input-group]:border-0 **:data-[slot=input-group]:bg-transparent! **:data-[slot=input-group]:ring-0! **:data-[slot=input-group-addon]:pl-3! **:data-[slot=command-input]:pl-2!"
          >
            <div t0CommandInput placeholder="Search documentation..." aria-label="Find a page, component or color"></div>
            <div class="relative">
              <div t0CommandList class="no-scrollbar min-h-80 scroll-pt-2 scroll-pb-1.5">
                @for (group of menu; track group.heading) {
                  <div t0CommandGroup [heading]="group.heading" [class]="group.colors ? colorGroupClass : groupClass">
                    @for (item of group.items; track item.value) {
                      <div t0CommandItem [value]="item.value" [keywords]="item.keywords" [class]="itemClass">
                        @switch (item.kind) {
                          @case ('component') {
                            <div class="aspect-square size-4 rounded-full border border-dashed border-muted-foreground"></div>
                          }
                          @case ('color') {
                            <div class="border-ghost aspect-square size-4 rounded-sm bg-(--color) after:rounded-sm" [style.--color]="item.oklch"></div>
                          }
                          @default {
                            <svg [siteIcon]="arrow"></svg>
                          }
                        }
                        {{ item.label }}
                        @if (item.kind === 'color') {
                          <!-- The slot hides the item's check mark, whose ml-auto would split the free space with this one. -->
                          <span data-slot="command-shortcut" class="ml-auto font-mono text-xs font-normal text-muted-foreground tabular-nums">{{ item.oklch }}</span>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
              <div t0CommandEmpty class="absolute inset-x-0 top-0 data-empty:py-12 text-center text-sm text-muted-foreground">No results found.</div>
            </div>
          </div>
        }
        <div
          class="absolute inset-x-0 bottom-0 z-20 flex h-10 items-center gap-2 rounded-b-xl border-t border-t-neutral-100 bg-neutral-50 px-4 text-xs font-medium text-muted-foreground dark:border-t-neutral-700 dark:bg-neutral-800"
        >
          <div class="flex items-center gap-2">
            <kbd [class]="kbdClass"><svg lucideCornerDownLeft></svg></kbd>
            {{ hint() }}
          </div>
          @if (highlightedItem()?.copy; as copy) {
            <div t0Separator orientation="vertical" class="h-4! data-[orientation=vertical]:self-center"></div>
            <div class="flex items-center gap-1">
              <kbd [class]="kbdClass">⌘</kbd>
              <kbd [class]="kbdClass">C</kbd>
              {{ copy }}
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class CommandMenuDialog {
  /** The search button's state, so the button opens the menu before this file has loaded. */
  readonly open = input.required<WritableSignal<boolean>>();
  /** The search button: focus goes back to it on close, as Radix returns it to upstream's trigger. */
  readonly returnFocus = input<HTMLElement>();

  private readonly router = inject(Router);
  // In place the dialog would sit in the header's search slot, which upstream hides below 768px.
  protected readonly body = inject(DOCUMENT).body;

  protected readonly menu = MENU;
  protected readonly matches = matches;
  protected readonly arrow = tablerArrowRight;
  // Uncontrolled, so the command still highlights the best match as the reader types.
  protected readonly first = MENU[0].items[0].value;
  protected readonly highlighted = signal<string | null>(this.first);

  constructor() {
    effect(() => {
      if (this.open()()) untracked(() => this.highlighted.set(this.first));
    });
  }
  protected readonly highlightedItem = computed(() => MENU_ITEMS.get(this.highlighted() ?? ''));
  protected readonly hint = computed(() => {
    const item = this.highlightedItem();
    return item ? HINTS[item.kind] : '';
  });

  protected readonly groupClass =
    'p-0! **:[[cmdk-group-heading]]:scroll-mt-16 **:[[cmdk-group-heading]]:p-3! **:[[cmdk-group-heading]]:pb-1!';
  protected readonly colorGroupClass = 'p-0! **:[[cmdk-group-heading]]:p-3!';
  protected readonly itemClass =
    'h-9 rounded-md! border border-transparent px-3! font-medium data-highlighted:border-input data-highlighted:bg-input/50 [&_svg:not([class*=\'text-\'])]:text-muted-foreground data-highlighted:*:[svg]:text-muted-foreground';
  protected readonly kbdClass =
    "pointer-events-none flex h-5 items-center justify-center gap-1 rounded border bg-background px-1 font-sans text-[0.7rem] font-medium text-muted-foreground select-none [&_svg:not([class*='size-'])]:size-3";

  protected run(value: string): void {
    const item = MENU_ITEMS.get(value);
    if (!item) return;
    this.open().set(false);
    if (item.kind === 'color') void navigator.clipboard?.writeText(item.oklch);
    else void this.router.navigateByUrl(item.href);
  }

  // Upstream copies the highlighted command's install line or class name on Cmd+C. Here only while the menu is open.
  protected copyHighlighted(event: KeyboardEvent): void {
    const copy = this.highlightedItem()?.copy;
    if (!this.open()() || !copy || event.key !== 'c' || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    this.open().set(false);
    void navigator.clipboard?.writeText(copy);
  }
}
