import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Pages written before the site chrome expect a padded column. A page that draws its own
// sections is routed outside this. /create is routed inside and fills the page as upstream's
// designer does, so both boxes stand back when a designer is drawn in them.
@Component({
  selector: 'site-page-container',
  imports: [RouterOutlet],
  host: { class: 'container-wrapper flex-1 has-data-[slot=designer]:contents' },
  template: `
    <div class="container py-8 has-data-[slot=designer]:contents sm:py-12">
      <router-outlet />
    </div>
  `,
})
export class PageContainer {}
