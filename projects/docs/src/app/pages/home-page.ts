import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { siteConfig } from '../site/config';
import { PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading } from '../site/page-header';

@Component({
  selector: 'docs-home-page',
  imports: [Button, PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading, RouterLink],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <section sitePageHeader class="md:**:[.container]:pb-8 lg:**:[.container]:pb-12">
      <h1 sitePageHeaderHeading class="max-w-4xl">The Foundation for your Design System</h1>
      <p sitePageHeaderDescription>{{ description }}</p>
      <div sitePageActions>
        <a t0Button routerLink="/docs/installation" class="h-[35px]">Get Started</a>
        <a t0Button variant="secondary" routerLink="/docs/components">View Components</a>
      </div>
    </section>
  `,
})
export class HomePage {
  protected readonly description = siteConfig.description;
}
