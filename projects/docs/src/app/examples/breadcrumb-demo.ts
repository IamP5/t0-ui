import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-breadcrumb-demo',
  imports: [
    Breadcrumb,
    BreadcrumbEllipsis,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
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
          <a t0BreadcrumbLink href="#">Home</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <ng-container t0Menu>
            <button t0MenuTrigger variant="ghost" size="icon-sm">
              <span t0BreadcrumbEllipsis></span>
              <span class="sr-only">Toggle menu</span>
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
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="#">Components</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>Breadcrumb</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbDemo {}
