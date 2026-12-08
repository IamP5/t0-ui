import { Component } from '@angular/core';
import { LucideChevronDown, LucideDot } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

// A t0MenuTrigger with no variant takes no button classes, as upstream's plain <button> render.
@Component({
  selector: 'docs-breadcrumb-dropdown-demo',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    LucideChevronDown,
    LucideDot,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <nav t0Breadcrumb>
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/">Home</a>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <ng-container t0Menu>
            <button t0MenuTrigger class="flex items-center gap-1">
              Components
              <svg lucideChevronDown data-icon="inline-end" class="size-3.5" />
            </button>
            <div t0MenuContent align="start">
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="documentation">Documentation</div>
                  <div t0MenuItem value="themes">Themes</div>
                  <div t0MenuItem value="github">GitHub</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>Breadcrumb</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbDropdownDemo {}
