import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'docs-home-page',
  imports: [RouterLink],
  template: `
    <div class="grid gap-12">
      <section class="motion-enter grid max-w-2xl gap-4">
        <h1 class="text-4xl font-semibold tracking-tight text-balance">t0-ui</h1>
        <p class="text-lg text-muted-foreground text-pretty">
          Angular components in the shadcn style. Behavior and accessibility come from ui-sdk. You
          copy each component into your app and own the code from then on.
        </p>
        <p class="text-muted-foreground text-pretty">
          Three foundations sit underneath: a theme engine that turns a few choices into shadcn
          color tokens, typesets for long-form text, and a motion system you tune with a handful of
          CSS variables.
        </p>
      </section>

      <section aria-labelledby="start-heading" class="grid gap-4">
        <h2 id="start-heading" class="text-sm font-medium text-muted-foreground">Pages</h2>
        <ul class="motion-stagger grid gap-3 sm:grid-cols-2">
          @for (page of pages; track page.path) {
            <li class="motion-enter">
              <a
                [routerLink]="page.path"
                class="motion-effects group grid h-full gap-1 rounded-xl border bg-card p-5 text-card-foreground outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span class="font-medium">{{ page.title }}</span>
                <span class="text-sm text-muted-foreground">{{ page.text }}</span>
              </a>
            </li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class HomePage {
  protected readonly pages = [
    {
      path: '/create',
      title: 'Create a theme',
      text: 'Choose colors, radius, fonts, shadows and motion. Share the result as a link or copy the CSS.',
    },
    {
      path: '/motion',
      title: 'Motion',
      text: 'Change the motion level, speed and intensity for this whole site, replay each utility, and edit springs.',
    },
    {
      path: '/typeset',
      title: 'Typeset',
      text: 'Style rendered markdown and long text. Tune size, leading and flow.',
    },
    {
      path: '/components',
      title: 'Components',
      text: 'The components built so far, on their test pages.',
    },
  ];
}
