import { NgComponentOutlet } from '@angular/common';
import { Component, input, resource } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { CodeBlockCopyButton } from '@/components/ui/code-block/code-block';
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { Separator } from '@/components/ui/separator/separator';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';
import { cn } from '@/lib/utils';
import { lazy } from '../../shell/lazy';
import { ChartCode } from './chart-code';
import type { ChartCard, ChartGroup } from './charts';

const VIEW_CODE =
  'h-6 rounded-[6px] border bg-transparent px-2 text-xs text-foreground shadow-none hover:bg-muted dark:text-foreground';

// Upstream draws each chart in an iframe of its new-york-v4 style, and the registry card is nova. Inside the box
// of a chart the card takes new-york-v4's measures: 24px of spacing where nova has 16px, a header gap of 8px,
// a semibold title one line high, and a footer with no rule, no fill and the card's padding under it.
const NEW_YORK_V4_CARD = cn(
  '**:data-[slot=card]:[--card-spacing:--spacing(6)] **:data-[slot=card]:pb-(--card-spacing)! **:data-[slot=card-header]:gap-2 **:data-[slot=card-title]:leading-none **:data-[slot=card-title]:font-semibold **:data-[slot=card-footer]:border-t-0 **:data-[slot=card-footer]:bg-transparent **:data-[slot=card-footer]:py-0',
);

// Upstream's ChartDisplay with its ChartToolbar: the type of the chart, a copy button and the code view over the card.
// Upstream draws the card in an iframe 460px tall, which scrolls a taller card and keeps its row at that height:
// at 1024 a radar card is 465px, or 481px when its title wraps. Here the card draws in the page, in a box of the
// same height that scrolls the same way.
// The registry card draws its outline as a ring outside its box, which the box's overflow-hidden cuts at full width.
// Upstream's card in the iframe has a border inside its box, so the box gives its card that border in place of the ring.
@Component({
  selector: 'docs-chart-display',
  imports: [
    ChartCode,
    CodeBlockCopyButton,
    Drawer,
    DrawerBackdrop,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    LucideDynamicIcon,
    NgComponentOutlet,
    PopupLazy,
    Separator,
    Sheet,
    SheetBackdrop,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  host: {
    class: 'group relative flex flex-col overflow-hidden rounded-xl transition-all duration-200 ease-in-out hover:z-30',
    '[attr.data-chart-name]': 'card().name',
  },
  template: `
    <div class="relative z-20 flex items-center justify-end gap-2 px-3 py-2.5">
      <div class="flex items-center gap-1.5 pl-1 text-[13px] text-muted-foreground [&>svg]:h-[0.9rem] [&>svg]:w-[0.9rem]">
        <svg [lucideIcon]="group().icon" aria-hidden="true" />
        {{ group().title }}
      </div>
      <div class="ml-auto flex items-center gap-2">
        <ng-container t0Tooltip>
          <button
            t0CodeBlockCopyButton
            t0TooltipTrigger
            size="icon"
            [value]="source.value() ?? ''"
            [aria-label]="'Copy the code of ' + card().name"
            class="size-6 rounded-[6px] bg-transparent text-foreground shadow-none hover:bg-muted dark:text-foreground"
          ></button>
          <div t0TooltipContent class="bg-black text-white">Copy code</div>
        </ng-container>
        <div t0Separator orientation="vertical" class="mx-0 hidden h-4! md:flex"></div>
        @if (isMobile()) {
          <ng-container t0Drawer side="bottom" showSwipeHandle>
            <button t0DrawerTrigger variant="outline" size="sm" [class]="viewCode" [attr.aria-label]="'View the code of ' + card().name">View Code</button>
            <div t0DrawerBackdrop></div>
            <div t0DrawerContent class="flex max-h-[80vh] flex-col sm:max-h-[90vh]">
              <ng-container *t0PopupLazy>
                <div t0DrawerHeader class="sr-only">
                  <h2 t0DrawerTitle>Code</h2>
                  <p t0DrawerDescription>View the code for the chart.</p>
                </div>
                <div class="flex h-full min-h-0 flex-col overflow-auto">
                  <docs-chart-code [name]="card().name" [source]="source.value() ?? ''" />
                </div>
              </ng-container>
            </div>
          </ng-container>
        } @else {
          <ng-container t0Sheet>
            <button t0SheetTrigger variant="outline" size="sm" [class]="viewCode" [attr.aria-label]="'View the code of ' + card().name">View Code</button>
            <div t0SheetBackdrop></div>
            <div t0SheetContent side="right" class="flex flex-col gap-0 border-l-0 p-0 data-[side=right]:sm:max-w-sm data-[side=right]:md:w-[700px] data-[side=right]:md:max-w-[700px] dark:border-l">
              <ng-container *t0PopupLazy>
                <div t0SheetHeader class="sr-only">
                  <h2 t0SheetTitle>Code</h2>
                  <p t0SheetDescription>View the code for the chart.</p>
                </div>
                <docs-chart-code [name]="card().name" [source]="source.value() ?? ''" />
              </ng-container>
            </div>
          </ng-container>
        }
      </div>
    </div>
    <div [class]="frame">
      @if (component.value(); as type) {
        <ng-container *ngComponentOutlet="type" />
      } @else if (component.error()) {
        <p role="alert" class="p-6 text-center text-sm text-muted-foreground">This chart did not load. Reload the page to try again.</p>
      }
    </div>
  `,
})
export class ChartDisplay {
  readonly group = input.required<ChartGroup>();
  readonly card = input.required<ChartCard>();

  protected readonly viewCode = VIEW_CODE;
  protected readonly frame = cn(
    'relative z-10 h-[460px] overflow-x-hidden overflow-y-auto rounded-xl bg-background **:data-[slot=card]:has-[[data-slot=chart]]:border **:data-[slot=card]:has-[[data-slot=chart]]:shadow-none **:data-[slot=card]:has-[[data-slot=chart]]:ring-0',
    NEW_YORK_V4_CARD,
  );
  protected readonly isMobile = injectIsMobile();
  protected readonly component = resource({ params: () => this.card(), loader: ({ params }) => lazy(() => params.load()) });
  protected readonly source = resource({ params: () => this.card(), loader: ({ params }) => lazy(() => params.source()) });
}
