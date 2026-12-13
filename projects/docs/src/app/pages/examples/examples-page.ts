import { NgComponentOutlet } from '@angular/common';
import { Component, computed, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { lazy } from '../../shell/lazy';
import { PageNav } from '../../site/page-nav';
import { PageFrame } from '../page-frame';
import { ViewOutlet } from '../preview/view';
import { StyleNewYorkV4 } from '../style-new-york-v4';
import { exampleNames } from '../preview/views';
import { findExampleApp } from './apps';
import { COMPONENT_EXAMPLES, ExamplesNav } from './examples-nav';
import { ThemeSelector } from './theme-selector';

const label = (name: string) =>
  name
    .replace(/-example$/, '')
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

const COMPONENT_LINKS = exampleNames.map((name) => ({ name, label: label(name) }));

// Upstream's app/(app)/examples/layout.tsx. A name in EXAMPLE_APPS draws that app in the frame. Any
// other name draws one of the six component examples, the first of them for a name nobody ships,
// under a row of links that upstream does not have. An app is a port of a new-york-v4 app of
// upstream's and is drawn in that style, except one marked `nova`, and a component example stays
// in the registry's own.
@Component({
  selector: 'docs-examples-page',
  imports: [ExamplesNav, NgComponentOutlet, PageFrame, PageNav, RouterLink, StyleNewYorkV4, ThemeSelector, ViewOutlet],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <docs-page-frame
      class="grow-0"
      heading="The Foundation for your Design System"
      description="A set of beautifully designed components that you can customize, extend, and build on. Start here then make it your own. Open Source. Open Code."
    />
    <div sitePageNav id="examples" class="hidden md:flex">
      <docs-examples-nav class="flex-1 overflow-hidden" [active]="app() ? name() : componentExamples" />
      <docs-theme-selector class="mr-4 hidden md:flex" />
    </div>
    <div class="container-wrapper flex flex-1 flex-col section-soft pb-6">
      <div class="container flex flex-1 scroll-mt-20 flex-col theme-container">
        <div
          class="flex flex-col overflow-hidden rounded-lg border bg-background bg-clip-padding has-[[data-slot=rtl-components]]:overflow-visible has-[[data-slot=rtl-components]]:border-0 has-[[data-slot=rtl-components]]:bg-transparent md:flex-1 xl:rounded-xl"
        >
          @if (app()) {
            @if (component.error()) {
              <p role="alert" class="p-6 text-center text-sm font-medium text-muted-foreground">
                "{{ name() }}" did not load. Reload the page to try again.
              </p>
            } @else if (component.value(); as type) {
              @if (app()?.nova) {
                <ng-container *ngComponentOutlet="type" />
              } @else {
                <div docsStyleNewYorkV4 class="contents"><ng-container *ngComponentOutlet="type" /></div>
              }
            }
          } @else {
            <nav aria-label="Component examples" class="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2">
              @for (link of componentLinks; track link.name) {
                <a
                  [routerLink]="['/examples', link.name]"
                  [attr.data-active]="link.name === shown()"
                  [attr.aria-current]="link.name === shown() ? 'page' : null"
                  class="text-sm font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
                  >{{ link.label }}</a
                >
              }
            </nav>
            <docs-view [name]="shown()" />
          }
        </div>
      </div>
    </div>
  `,
})
export class ExamplesPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();

  protected readonly componentExamples = COMPONENT_EXAMPLES;
  protected readonly componentLinks = COMPONENT_LINKS;

  protected readonly app = computed(() => findExampleApp(this.name()));
  protected readonly component = resource({
    params: () => this.app(),
    loader: ({ params }) => lazy(() => params.load()),
  });

  protected readonly shown = computed(() => {
    const name = this.name();
    return exampleNames.find((example) => example === name) ?? exampleNames[0];
  });
}
