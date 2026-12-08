import { Component } from '@angular/core';
import { LucideDot } from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';

@Component({
  selector: 'docs-breadcrumb-separator-demo',
  imports: [Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, LucideDot],
  template: `
    <nav t0Breadcrumb>
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/">Home</a>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/components">Components</a>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>Breadcrumb</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbSeparatorDemo {}
