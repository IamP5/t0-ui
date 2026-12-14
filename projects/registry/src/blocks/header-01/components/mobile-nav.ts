import { Component, ElementRef, computed, input, signal, viewChild } from '@angular/core';
import { type LucideIconInput, LucideMenu } from '@lucide/angular';
import { Sheet, SheetBackdrop, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet/sheet';

export interface NavLink {
  readonly title: string;
  readonly href: string;
  readonly description: string;
  readonly icon?: LucideIconInput;
}

export interface NavItem {
  readonly title: string;
  readonly href: string;
  readonly links: readonly NavLink[];
}

@Component({
  selector: 't0-mobile-nav',
  imports: [LucideMenu, Sheet, SheetBackdrop, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger],
  host: { class: 'block', '(window:resize)': 'closeWithoutTrigger()' },
  template: `
    <ng-container t0Sheet [(open)]="open">
      <button t0SheetTrigger variant="ghost" size="icon" aria-label="Open menu"><svg lucideMenu /></button>
      <div t0SheetBackdrop></div>
      <div t0SheetContent closeLabel="Close menu">
        <div t0SheetHeader class="px-6">
          <h2 t0SheetTitle>Menu</h2>
        </div>
        <nav aria-label="Menu" class="flex flex-1 flex-col gap-6 overflow-y-auto px-6">
          @for (item of sections(); track item.title) {
            <div class="flex flex-col">
              <h3 class="text-sm text-muted-foreground">{{ item.title }}</h3>
              @for (link of item.links; track link.title) {
                <a t0SheetClose [href]="link.href" class="py-2 text-base">{{ link.title }}</a>
              }
            </div>
          }
          <div class="flex flex-col">
            @for (item of links(); track item.title) {
              <a t0SheetClose [href]="item.href" class="py-2 text-base">{{ item.title }}</a>
            }
          </div>
        </nav>
        <div t0SheetFooter class="px-6">
          <a t0SheetClose variant="outline" href="#">Log in</a>
          <a t0SheetClose variant="default" href="#">Start for free</a>
        </div>
      </div>
    </ng-container>
  `,
})
export class MobileNav {
  readonly items = input.required<readonly NavItem[]>();

  protected readonly sections = computed(() => this.items().filter((item) => item.links.length));
  protected readonly links = computed(() => this.items().filter((item) => !item.links.length));
  protected readonly open = signal(false);
  private readonly trigger = viewChild.required(SheetTrigger, { read: ElementRef });

  /** The site header hides the menu button on a wide window, and the sheet goes with it. */
  protected closeWithoutTrigger(): void {
    if (!this.trigger().nativeElement.checkVisibility()) this.open.set(false);
  }
}
