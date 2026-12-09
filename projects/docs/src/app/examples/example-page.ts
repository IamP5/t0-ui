import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { PlainCode } from '../docs/code/plain-code';
import { DocsTitleBlock } from '../docs/layout/docs-title-block';
import { ComponentPreview } from '../docs/preview/component-preview';
import { ComponentPreviewTabs } from '../docs/preview/component-preview-tabs';
import { lazy } from '../shell/lazy';
import { componentNames, findExample } from './index';

// A component's page until its docs page is written: the demo in the preview frame, the install
// command, and the lab. It has the shape of a docs page, a title block over a typeset body.
@Component({
  selector: 'docs-example-page',
  imports: [ComponentPreview, ComponentPreviewTabs, DocsTitleBlock, NgComponentOutlet, PlainCode, RouterLink],
  host: { class: 'contents' },
  template: `
    @if (example()) {
      <div docsTitleBlock [title]="title()"></div>
      <div class="typeset w-full flex-1 pb-16 sm:pb-0">
        <!-- The frame's height is a floor: a demo taller than its padded box grows it, as a previewClassName per demo does upstream. -->
        <docs-component-preview [name]="name()" label="the demo" previewClass="h-auto min-h-72" />
        <h2>Installation</h2>
        <docs-plain-code label="Install" [code]="install()" [wrap]="true" />
        @if (lab.hasValue()) {
          @if (lab.value(); as component) {
            <section aria-labelledby="lab-heading">
              <h2 id="lab-heading">Every variant</h2>
              <!-- A block, not a row of flex items: the lab's root takes the frame's width, and scrolls when wider. -->
              <div docsComponentPreviewTabs previewClass="block h-auto overflow-x-auto">
                <ng-container *ngComponentOutlet="component" />
              </div>
            </section>
          }
        }
      </div>
    } @else {
      <div docsTitleBlock title="Component not found" [description]="'There is no component named “' + name() + '”.'"></div>
      <div class="typeset w-full flex-1 pb-16 sm:pb-0">
        <p><a routerLink="/docs/components">See all components</a>.</p>
      </div>
    }
  `,
})
export class ExamplePage {
  protected readonly name = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('name') ?? '')),
    { initialValue: '' },
  );
  // A variant demo such as button-outline has an example and is no component, so it has no page.
  protected readonly example = computed(() => ((componentNames as readonly string[]).includes(this.name()) ? findExample(this.name()) : undefined));
  protected readonly title = computed(() =>
    this.name()
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' '),
  );
  protected readonly install = computed(() => `npx shadcn@4.24.1 add @t0/${this.name()}`);
  protected readonly lab = resource({
    params: () => this.example()?.lab,
    loader: ({ params }) => lazy(params),
  });
}
