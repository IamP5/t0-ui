import { Component, signal } from '@angular/core';
import { LucideChevronDown, LucideZoomIn, LucideZoomOut } from '@lucide/angular';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Toolbar, ToolbarButton, ToolbarItem, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-toolbar-menus-demo',
  imports: [
    LucideChevronDown,
    LucideZoomIn,
    LucideZoomOut,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Toolbar,
    ToolbarButton,
    ToolbarItem,
    ToolbarSeparator,
  ],
  template: `
    <div t0Toolbar aria-label="Document">
      <ng-container t0Menu>
        <button t0MenuTrigger t0ToolbarItem variant="ghost" size="sm">
          Share <svg lucideChevronDown data-icon="inline-end" />
        </button>
        <div t0MenuContent align="start">
          <ng-container *t0PopupLazy>
            <div t0MenuItem value="email">Send by email</div>
            <div t0MenuItem value="link">Copy link</div>
          </ng-container>
        </div>
      </ng-container>
      <div t0ToolbarSeparator></div>
      <button t0ToolbarButton size="icon-sm" aria-label="Smaller" [disabled]="zoom() === zooms[0]" (click)="step(-1)">
        <svg lucideZoomOut />
      </button>
      <ng-container t0Select [(value)]="zoom">
        <button t0SelectTrigger t0ToolbarItem size="sm" aria-label="Zoom"><span t0SelectValue></span></button>
        <div t0SelectContent>
          <ng-container *t0PopupLazy>
            @for (zoom of zooms; track zoom) {
              <div t0SelectItem [value]="zoom">{{ zoom }}</div>
            }
          </ng-container>
        </div>
      </ng-container>
      <button t0ToolbarButton size="icon-sm" aria-label="Larger" [disabled]="zoom() === zooms.at(-1)" (click)="step(1)">
        <svg lucideZoomIn />
      </button>
    </div>
  `,
})
export class ToolbarMenusDemo {
  protected readonly zooms = ['50%', '75%', '100%', '150%', '200%'];
  protected readonly zoom = signal<string | null>('100%');

  protected step(by: 1 | -1) {
    this.zoom.update((zoom) => this.zooms[this.zooms.indexOf(zoom ?? '100%') + by] ?? zoom);
  }
}
