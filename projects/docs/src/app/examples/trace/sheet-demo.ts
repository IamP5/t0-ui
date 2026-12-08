import { Component } from '@angular/core';
import { LucideChevronRight, LucideFolderSearch } from '@lucide/angular';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-trace-sheet-demo',
  imports: [
    LucideChevronRight,
    LucideFolderSearch,
    PopupLazy,
    Sheet,
    SheetBackdrop,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    Trace,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <ng-container t0Sheet>
        <button t0SheetTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideFolderSearch /></span>
            <span t0TraceTitle>Explored 4 files</span>
            <span t0TraceIcon><svg lucideChevronRight /></span>
          </span>
        </button>
        <div t0SheetBackdrop></div>
        <div t0SheetContent>
          <ng-container *t0PopupLazy>
            <div t0SheetHeader>
              <h2 t0SheetTitle>Explored 4 files</h2>
              <p t0SheetDescription>Files read while preparing the response.</p>
            </div>
            <ul class="flex flex-col gap-2 px-6 font-mono text-xs">
              @for (file of files; track file) {
                <li>{{ file }}</li>
              }
            </ul>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class TraceSheetDemo {
  protected readonly files = ['apps/v4/lib/docs.ts', 'apps/v4/lib/components.ts', 'apps/v4/next.config.mjs', 'apps/v4/package.json'];
}
