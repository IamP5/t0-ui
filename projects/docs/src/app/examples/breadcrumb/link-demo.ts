import { Component } from '@angular/core';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';

// Upstream passes Next's Link through the render prop. The breadcrumb link is the <a> itself, so a
// router directive such as RouterLink goes on the same element. The demo keeps upstream's plain href,
// because the example specs render every demo with no router provided.
@Component({
  selector: 'docs-breadcrumb-link-demo',
  imports: [Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator],
  template: `
    <nav t0Breadcrumb>
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="#link-component">Home</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="#link-component">Components</a>
        </li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>Breadcrumb</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbLinkDemo {}
