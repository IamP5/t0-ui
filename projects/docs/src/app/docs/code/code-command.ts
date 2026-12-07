import { Component, computed, inject, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { CodeBlockCopyButton } from '@/components/ui/code-block/code-block';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { cn } from '@/lib/utils';
import { SiteIcon, tablerTerminal } from '../../site/icons';
import { PACKAGE_MANAGERS, type PackageManager } from '../content/types';
import { CODE_COPY_BUTTON, CODE_FIGURE } from './code-figure';
import { CodePreferences } from './code-preferences';

// One command for each package manager: upstream's CodeBlockCommand. Every block of the site
// follows one choice, which CodePreferences keeps.
@Component({
  selector: 'figure[docsCodeCommand]',
  imports: [CodeBlockCopyButton, SiteIcon, Tabs, TabsList, TabsPanel, TabsTab],
  host: { 'data-rehype-pretty-code-figure': '', '[class]': 'classes()' },
  template: `
    <div class="overflow-x-auto">
      <div t0Tabs class="gap-0" [value]="manager()" (valueChange)="preferences.packageManager.set($event)">
        <div class="flex items-center gap-2 border-b border-border/50 px-3 py-1">
          <div class="flex size-4 items-center justify-center rounded-[1px] bg-foreground opacity-70">
            <svg [siteIcon]="terminal" class="size-3 text-code" />
          </div>
          <div
            t0TabsList
            [attr.aria-label]="'Package manager for ' + label()"
            class="rounded-none bg-transparent p-0 font-mono group-data-[orientation=horizontal]/tabs:h-9 *:data-[slot=tabs-indicator]:border *:data-[slot=tabs-indicator]:border-input *:data-[slot=tabs-indicator]:bg-background *:data-[slot=tabs-indicator]:shadow-none"
          >
            @for (name of managers; track name) {
              <button t0TabsTab [value]="name" class="h-7 flex-none px-2 pt-0.5 pb-1">{{ name }}</button>
            }
          </div>
        </div>
        <div class="scrollbar-none overflow-x-auto">
          @for (name of managers; track name) {
            <div t0TabsPanel [value]="name" class="mt-0 px-4 py-3.5 text-[length:inherit]">
              <pre><code class="relative font-mono text-sm leading-none" data-language="bash">{{ commands()[name] }}</code></pre>
            </div>
          }
        </div>
      </div>
      <button
        t0CodeBlockCopyButton
        size="icon-sm"
        [value]="commands()[manager()]"
        [aria-label]="'Copy the command of ' + label()"
        [class]="copyButton"
      ></button>
    </div>
  `,
})
export class CodeCommand {
  readonly commands = input.required<Readonly<Record<PackageManager, string>>>({ alias: 'docsCodeCommand' });
  /** The words that tell this block from the others of the page, such as "code 2". */
  readonly label = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly preferences = inject(CodePreferences);
  protected readonly managers = PACKAGE_MANAGERS;
  protected readonly manager = this.preferences.packageManager.value;
  protected readonly terminal = tablerTerminal;
  protected readonly copyButton = cn(CODE_COPY_BUTTON, 'top-2 bg-transparent opacity-70');
  protected readonly classes = computed(() => cn(CODE_FIGURE, this.userClass()));
}
