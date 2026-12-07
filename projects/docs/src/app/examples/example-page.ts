import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DocsCodeBlock } from '../ui/code-block';
import { findExample } from './index';

@Component({
  selector: 'docs-example-page',
  imports: [DocsCodeBlock, NgComponentOutlet, RouterLink],
  template: `
    @if (example()) {
      <div class="motion-enter grid gap-6">
        <header class="grid gap-2">
          <a routerLink="/components" class="text-sm text-muted-foreground hover:text-foreground">
            Components
          </a>
          <h1 class="text-3xl font-semibold tracking-tight">{{ title() }}</h1>
        </header>
        <docs-code-block label="Install" [code]="install()" [wrap]="true" />
        <section
          aria-label="Demo"
          class="flex min-h-56 items-center justify-center overflow-x-auto rounded-xl border p-6 sm:p-10 *:flex *:w-full *:flex-col *:items-center-safe *:gap-4"
        >
          @if (demo.value(); as component) {
            <ng-container *ngComponentOutlet="component" />
          }
        </section>
        @if (source.value(); as code) {
          <docs-code-block label="Source" [code]="code" />
        }
        @if (lab.value(); as component) {
          <section aria-labelledby="lab-heading" class="grid gap-4">
            <h2 id="lab-heading" class="text-lg font-semibold">Every variant</h2>
            <div class="overflow-x-auto rounded-xl border p-6 sm:p-10">
              <ng-container *ngComponentOutlet="component" />
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="grid max-w-2xl gap-2">
        <h1 class="text-3xl font-semibold tracking-tight">Component not found</h1>
        <p class="text-muted-foreground">
          There is no component named “{{ name() }}”.
          <a routerLink="/components" class="underline underline-offset-4">See all components</a>.
        </p>
      </div>
    }
  `,
})
export class ExamplePage {
  protected readonly name = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('name') ?? '')),
    { initialValue: '' },
  );
  protected readonly example = computed(() => findExample(this.name()));
  protected readonly title = computed(() => this.name()[0]?.toUpperCase() + this.name().slice(1));
  protected readonly install = computed(() => `npx shadcn@4.24.1 add @t0/${this.name()}`);
  protected readonly demo = resource({
    params: () => this.example(),
    loader: ({ params }) => params.component(),
  });
  protected readonly source = resource({
    params: () => this.example(),
    loader: ({ params }) => params.source(),
  });
  protected readonly lab = resource({
    params: () => this.example()?.lab,
    loader: ({ params }) => params(),
  });
}
