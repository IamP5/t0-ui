import { Component } from '@angular/core';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideCheck,
  LucideChevronDown,
  LucideChevronRight,
  LucideCircleExclamationPoint,
  LucideCopy,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideLoaderCircle,
  LucideMinus,
  LucidePlus,
  LucideSearch,
  LucideSettings,
  LucideShare,
  LucideShoppingBag,
  LucideTrash,
} from '@lucide/angular';
import { Card, CardContent } from '@/components/ui/card/card';

const PREVIEW_ICONS = [
  { lucide: 'CopyIcon', icon: LucideCopy },
  { lucide: 'CircleAlertIcon', icon: LucideCircleExclamationPoint },
  { lucide: 'TrashIcon', icon: LucideTrash },
  { lucide: 'ShareIcon', icon: LucideShare },
  { lucide: 'ShoppingBagIcon', icon: LucideShoppingBag },
  { lucide: 'MoreHorizontalIcon', icon: LucideEllipsis },
  { lucide: 'Loader2Icon', icon: LucideLoaderCircle },
  { lucide: 'PlusIcon', icon: LucidePlus },
  { lucide: 'MinusIcon', icon: LucideMinus },
  { lucide: 'ArrowLeftIcon', icon: LucideArrowLeft },
  { lucide: 'ArrowRightIcon', icon: LucideArrowRight },
  { lucide: 'CheckIcon', icon: LucideCheck },
  { lucide: 'ChevronDownIcon', icon: LucideChevronDown },
  { lucide: 'ChevronRightIcon', icon: LucideChevronRight },
  { lucide: 'SearchIcon', icon: LucideSearch },
  { lucide: 'SettingsIcon', icon: LucideSettings },
];

@Component({
  selector: 't0-icon-preview-grid',
  imports: [Card, CardContent, LucideDynamicIcon],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div class="grid grid-cols-8 place-items-center gap-4">
          @for (icon of icons; track icon.lucide) {
            <div class="flex size-8 items-center justify-center rounded-md ring ring-border *:[svg]:size-4">
              <svg [lucideIcon]="icon.icon" />
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class IconPreviewGrid {
  protected readonly icons = PREVIEW_ICONS;
}
