import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, TemplateRef, computed, contentChild, inject, input, signal } from '@angular/core';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { CodePreferences, INSTALL_TYPES } from './code-preferences';

export interface CodeTabItem {
  readonly value: string;
  readonly label: string;
}

/** The content of one tab, as a template that gets the tab: `<ng-template docsCodeTabPanel let-tab>`. */
@Directive({ selector: 'ng-template[docsCodeTabPanel]' })
export class CodeTabPanel<Tab extends CodeTabItem> {
  readonly template = inject<TemplateRef<{ $implicit: Tab }>>(TemplateRef);

  static ngTemplateContextGuard<Tab extends CodeTabItem>(_directive: CodeTabPanel<Tab>, context: unknown): context is { $implicit: Tab } {
    return true;
  }
}

// Upstream's CodeTabs with the tab parts of its mdx-components.tsx: underlined text tabs over one
// panel. Tabs whose values are `cli` and `manual` follow the choice CodePreferences keeps, so every
// installation section of the site opens on the same one.
@Component({
  selector: 'docs-code-tabs',
  imports: [NgTemplateOutlet, Tabs, TabsList, TabsPanel, TabsTab],
  host: { class: 'contents' },
  template: `
    <div t0Tabs class="not-typeset relative mt-6 w-full" [value]="value()" (valueChange)="choose($event)">
      <div
        t0TabsList
        [attr.aria-label]="label()"
        class="justify-start gap-6 rounded-none bg-transparent px-0 group-data-[orientation=horizontal]/tabs:h-9 *:data-[slot=tabs-indicator]:top-auto *:data-[slot=tabs-indicator]:bottom-1 *:data-[slot=tabs-indicator]:rounded-none *:data-[slot=tabs-indicator]:border-0 *:data-[slot=tabs-indicator]:bg-primary *:data-[slot=tabs-indicator]:shadow-none *:data-[slot=tabs-indicator]:[--motion-indicator-height:2px] *:data-[slot=tabs-indicator]:[--motion-indicator-top:0px] dark:*:data-[slot=tabs-indicator]:bg-primary"
      >
        @for (tab of tabs(); track tab.value) {
          <button
            t0TabsTab
            [value]="tab.value"
            class="flex-none rounded-none border-0 px-0 pt-1 pb-3 text-base text-muted-foreground hover:text-primary data-[selected]:text-foreground"
          >
            {{ tab.label }}
          </button>
        }
      </div>
      @if (panel(); as panel) {
        @for (tab of tabs(); track tab.value) {
          <!-- A node renders inside wrappers with display: contents, so the first figure is found through them. -->
          <div t0TabsPanel [value]="tab.value" class="relative text-[length:inherit] [&>*>*:first-child>figure]:mt-0">
            <ng-container *ngTemplateOutlet="panel.template; context: { $implicit: tab }" />
          </div>
        }
      }
    </div>
  `,
})
export class CodeTabs<Tab extends CodeTabItem> {
  readonly tabs = input.required<readonly [Tab, ...Tab[]]>();
  /** The name of the tab list, in words no other tab list of the page uses. */
  readonly label = input.required<string>();

  protected readonly panel = contentChild(CodeTabPanel<Tab>);

  readonly #installType = inject(CodePreferences).installType;
  readonly #local = signal<string | null>(null);
  readonly #shared = computed(() => this.tabs().every((tab) => (INSTALL_TYPES as readonly string[]).includes(tab.value)));

  protected readonly value = computed(() => {
    const tabs = this.tabs();
    const chosen = this.#shared() ? this.#installType.value() : this.#local();
    return tabs.some((tab) => tab.value === chosen) ? chosen : tabs[0].value;
  });

  protected choose(value: string | null): void {
    if (this.#shared()) this.#installType.set(value);
    else this.#local.set(value);
  }
}
