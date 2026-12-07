import { Component, input } from '@angular/core';
import { PageHeader, PageHeaderDescription, PageHeaderHeading } from '../site/page-header';

// What a routed page shows until its own unit builds it: the hero every upstream section page opens with.
@Component({
  selector: 'docs-page-frame',
  imports: [PageHeader, PageHeaderDescription, PageHeaderHeading],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <section sitePageHeader>
      <h1 sitePageHeaderHeading>{{ heading() }}</h1>
      <p sitePageHeaderDescription>{{ description() }}</p>
      <ng-content />
    </section>
  `,
})
export class PageFrame {
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
}
