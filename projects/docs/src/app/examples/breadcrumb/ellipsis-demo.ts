import { Component } from '@angular/core';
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
  selector: 'docs-breadcrumb-ellipsis-demo',
  imports: [Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator],
  template: `
    <nav t0Breadcrumb>
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/">Home</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbEllipsis></span>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/docs/components">Components</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>Breadcrumb</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbEllipsisDemo {}
