import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@ui-sdk/angular/button';

// Upstream's BlocksNav: "Featured", then one link for each category of blocks. This port ships two
// blocks and no category, so the page it is on is the only link, and nothing needs to scroll sideways.
@Component({
  selector: 'docs-blocks-nav',
  imports: [Button, RouterLink],
  host: { class: 'relative overflow-hidden' },
  template: `
    <div class="flex items-center">
      <a
        uiButton
        routerLink="/blocks"
        aria-current="page"
        data-active="true"
        class="flex h-7 items-center justify-center px-4 text-center text-base font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
        >Featured</a
      >
    </div>
  `,
})
export class BlocksNav {}
