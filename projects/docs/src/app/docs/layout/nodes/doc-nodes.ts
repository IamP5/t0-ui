import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { Component, Directive, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeCommand } from '../../code/code-command';
import { CodeFigure } from '../../code/code-figure';
import { CodeTabPanel, CodeTabs } from '../../code/code-tabs';
import { ComponentSource } from '../../code/component-source';
import { ComponentsList } from '../../components-list/components-list';
import type { DocNode } from '../../content/types';
import { ExampleFailed, ExampleLoader, ExampleMissing } from '../../preview/component-preview';
import { ComponentPreviewTabs } from '../../preview/component-preview-tabs';
import { Callout } from '../../prose/callout';
import { LinkedCard } from '../../prose/linked-card';
import { Prose } from '../../prose/prose';
import { Steps } from '../../prose/steps';
import { TableScroll } from '../../prose/table-scroll';
import { TrustedHtml } from './trusted-html';

/** Types the list template below: its context is the nodes to draw and whether a tab holds them. */
@Directive({ selector: 'ng-template[docsNodeList]' })
export class NodeList {
  static ngTemplateContextGuard(_directive: NodeList, context: unknown): context is { $implicit: readonly DocNode[]; inTab: boolean } {
    return true;
  }
}

// The one renderer of a page body. Each node type has one case. Every case draws its elements as
// direct children of the element that holds the nodes, with no wrapper, because the typeset styles
// and upstream's own rules select by child and by neighbour. A node that holds nodes of its own
// draws them with the same template, so the whole tree is one view.
@Component({
  selector: '[docsNodes]',
  imports: [
    Callout,
    CodeCommand,
    CodeFigure,
    CodeTabPanel,
    CodeTabs,
    ComponentPreviewTabs,
    ComponentSource,
    ComponentsList,
    ExampleLoader,
    ExampleFailed,
    ExampleMissing,
    LinkedCard,
    NgComponentOutlet,
    NgTemplateOutlet,
    NodeList,
    Prose,
    RouterLink,
    Steps,
    TableScroll,
    TrustedHtml,
  ],
  template: `
    <!-- What the page puts over its body, such as the base row of a component page. -->
    <ng-content />
    <ng-template docsNodeList #list let-nodes let-inTab="inTab">
      @for (node of nodes; track $index) {
        @switch (node.type) {
          @case ('html') {
            <ng-container [docsProse]="node.html" />
          }
          @case ('code') {
            @if (node.commands; as commands) {
              <figure [docsCodeCommand]="commands" [label]="node.label"></figure>
            } @else if (node.collapsed || node.maxLines !== null) {
              <docs-component-source
                [code]="node.code"
                [title]="node.title"
                [label]="node.label"
                [lineNumbers]="node.lineNumbers"
                [highlight]="node.highlight"
                [maxLines]="node.maxLines"
                [collapsible]="node.collapsed"
              />
            } @else {
              <figure
                [docsCodeFigure]="node.code"
                [title]="node.title"
                [label]="node.label"
                [lineNumbers]="node.lineNumbers"
                [highlight]="node.highlight"
              ></figure>
            }
          }
          @case ('code-tabs') {
            <docs-code-tabs [tabs]="node.tabs" [label]="node.label">
              <ng-template docsCodeTabPanel let-tab>
                <ng-container *ngTemplateOutlet="list; context: { $implicit: tab.nodes, inTab: true }" />
              </ng-template>
            </docs-code-tabs>
          }
          @case ('preview') {
            <ng-container [docsExample]="node.name" [docsExampleStyle]="node.style ?? null" #example="docsExample" />
            @if (example.found(); as found) {
              <ng-template #frame>
                <!-- A block takes the classes of upstream's block frame. A captioned frame takes the bottom margin that upstream's one captioned preview passes. -->
                <div
                  docsComponentPreviewTabs
                  [align]="node.align"
                  [code]="node.hideCode ? null : found.code"
                  [direction]="node.direction"
                  [label]="node.label"
                  [previewClass]="node.previewClass ?? ''"
                  [picture]="node.picture ?? null"
                  [styleName]="node.style ?? null"
                  [class]="node.block ? 'mt-6 mb-0 aspect-[4/2.5] w-full md:-mx-1' : node.caption === null ? '' : 'mb-8'"
                >
                  <ng-container *ngComponentOutlet="found.component" />
                </div>
              </ng-template>
              @if (node.block && node.caption) {
                <!-- Upstream's sidebar page: its own figure around the block, whose markdown puts the caption's text in a paragraph. -->
                <figure class="flex flex-col gap-4">
                  <ng-container [ngTemplateOutlet]="frame" />
                  <figcaption class="text-center text-sm text-gray-500"><p>{{ node.caption }}</p></figcaption>
                </figure>
              } @else if (node.caption; as caption) {
                <!-- Upstream's ComponentPreview with a caption. -->
                <figure [attr.data-hide-code]="node.hideCode" class="flex flex-col data-[hide-code=true]:gap-4">
                  <ng-container [ngTemplateOutlet]="frame" />
                  <!-- Upstream writes data-hide-code on the figure only, so its caption's mt-0 never applies: live draws it 16 px under the frame. -->
                  <figcaption class="-mt-8 text-center text-sm text-muted-foreground">{{ caption }}</figcaption>
                </figure>
              } @else {
                <ng-container [ngTemplateOutlet]="frame" />
              }
            } @else if (example.missing()) {
              <p [docsExampleMissing]="node.name"></p>
            } @else if (example.failed()) {
              <p [docsExampleFailed]="node.name"></p>
            }
          }
          @case ('steps') {
            <!-- Upstream writes these two classes on every Steps that a tab holds. -->
            <div docsSteps [class]="inTab ? 'mb-0 pt-2' : ''">
              @for (step of node.steps; track $index) {
                <h3 [attr.id]="step.id" [docsTrustedHtml]="step.title"></h3>
                <ng-container *ngTemplateOutlet="list; context: { $implicit: step.nodes, inTab: false }" />
              }
            </div>
          }
          @case ('callout') {
            <div docsCallout [variant]="node.variant" [title]="node.title" [icon]="node.icon" [class]="node.className ?? ''">
              <ng-container *ngTemplateOutlet="list; context: { $implicit: node.nodes, inTab: false }" />
            </div>
          }
          @case ('table') {
            <div docsTableScroll>
              <table>
                <thead>
                  <tr>
                    @for (column of node.columns; track $index) {
                      <th [attr.align]="column.align" [docsTrustedHtml]="column.html"></th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of node.rows; track $index) {
                    <tr>
                      @for (cell of row; track $index) {
                        <td [attr.align]="node.columns[$index]?.align" [docsTrustedHtml]="cell"></td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
          @case ('linked-cards') {
            <!-- Upstream's pages write this grid around their cards by hand. -->
            <!-- Cards with a description are upstream's AI Elements grid: closer together, left-aligned and smaller. -->
            @let described = node.cards[0].description !== undefined;
            <div [class]="described ? 'mt-6 grid gap-4 sm:grid-cols-2' : 'mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6'">
              @for (card of node.cards; track card.href) {
                <ng-template #content>
                  @if (card.icon; as icon) {
                    <span class="contents" [docsTrustedHtml]="icon"></span>
                  }
                  <p class="font-medium" [class.mt-2]="card.icon !== null">{{ card.title }}</p>
                  @if (card.description; as description) {
                    <p class="leading-relaxed text-muted-foreground">{{ description }}</p>
                  }
                </ng-template>
                @if (card.href.startsWith('/')) {
                  <a docsLinkedCard [class]="card.description === undefined ? '' : 'items-start gap-1 p-6 text-sm md:p-6'" [routerLink]="card.href"><ng-container [ngTemplateOutlet]="content" /></a>
                } @else {
                  <a docsLinkedCard [class]="card.description === undefined ? '' : 'items-start gap-1 p-6 text-sm md:p-6'" [href]="card.href"><ng-container [ngTemplateOutlet]="content" /></a>
                }
              }
            </div>
          }
          @case ('components-list') {
            <div docsComponentsList [variant]="node.variant"></div>
          }
          @default {
            {{ unknownNode(node) }}
          }
        }
      }
    </ng-template>
    <ng-container *ngTemplateOutlet="list; context: { $implicit: nodes(), inTab: false }" />
  `,
})
export class DocNodes {
  readonly nodes = input.required<readonly DocNode[]>({ alias: 'docsNodes' });

  /** Fails the build when a node type has no case above, and fails the page when the data holds a type the build did not know. */
  protected unknownNode(node: never): never {
    throw new Error(`The docs renderer has no case for the node ${JSON.stringify(node)}.`);
  }
}
