import { Component } from '@angular/core';
import { LucideSlash } from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';

@Component({
  selector: 'docs-breadcrumb-lab',
  imports: [
    Breadcrumb,
    BreadcrumbEllipsis,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    LucideSlash,
  ],
  template: `
    <div class="flex flex-col gap-6">
      <nav t0Breadcrumb aria-label="Default separator">
        <ol t0BreadcrumbList>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/">Home</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/components">Components</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><span t0BreadcrumbPage>Breadcrumb</span></li>
        </ol>
      </nav>

      <nav t0Breadcrumb aria-label="Custom separator">
        <ol t0BreadcrumbList>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/">Start</a></li>
          <li t0BreadcrumbSeparator><svg lucideSlash /></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/components">Library</a></li>
          <li t0BreadcrumbSeparator><svg lucideSlash /></li>
          <li t0BreadcrumbItem><span t0BreadcrumbPage>Slash</span></li>
        </ol>
      </nav>

      <nav t0Breadcrumb aria-label="Collapsed path">
        <ol t0BreadcrumbList>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/">Root</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><span t0BreadcrumbEllipsis></span></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/components">Parent</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><span t0BreadcrumbPage>Collapsed</span></li>
        </ol>
      </nav>

      <nav t0Breadcrumb aria-label="Disabled link">
        <ol t0BreadcrumbList>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/">Workspace</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink disabled href="/components">Archived</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><span t0BreadcrumbPage>Report</span></li>
        </ol>
      </nav>

      <nav t0Breadcrumb aria-label="Long path" class="max-w-xs">
        <ol t0BreadcrumbList>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/">Organization</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/components">Projects</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><a t0BreadcrumbLink href="/components/breadcrumb">Settings</a></li>
          <li t0BreadcrumbSeparator></li>
          <li t0BreadcrumbItem><span t0BreadcrumbPage>Deployment protection</span></li>
        </ol>
      </nav>
    </div>
  `,
})
export class BreadcrumbLab {}
