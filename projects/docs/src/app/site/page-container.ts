import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Pages written before the site chrome expect a padded column. A page that draws its own
// sections is routed outside this.
@Component({
  selector: 'site-page-container',
  imports: [RouterOutlet],
  host: { class: 'container-wrapper flex-1' },
  template: `
    <div class="container py-8 sm:py-12">
      <router-outlet />
    </div>
  `,
})
export class PageContainer {}
