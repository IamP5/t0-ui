import { Component, computed, inject, input, resource } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { CodeBlockCopyButton } from '@/components/ui/code-block/code-block';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { Highlighter, type HighlightLine } from '@/lib/highlighter';
import { cn } from '@/lib/utils';
import type { HighlightedCode } from '../../docs/content/types';
import { CODE_FIGURE } from '../../docs/code/code-figure';
import { CodeLines } from '../../docs/code/code-lines';
import { languageIcon } from '../../docs/code/language-icon';
import { plainCode } from '../../docs/code/plain-code';
import { CHROME_BUTTON } from '../../site/config';
import { SiteIcon, v0Icon } from '../../site/icons';
import { lazy } from '../../shell/lazy';

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (text: string) => escapeHtml(text).replace(/"/g, '&quot;');

/** Tokens in the shape of generated code: a span for each token, its two theme colors in its style. */
function toHtml(line: HighlightLine): string {
  return line
    .map(({ content, style }) => {
      if (!style) return escapeHtml(content);
      const css = Object.entries(style).map(([name, value]) => `${name}:${value}`).join(';');
      return `<span style="${escapeAttribute(css)}">${escapeHtml(content)}</span>`;
    })
    .join('');
}

// The body of upstream's ChartCodeViewer: the card's file, highlighted once the panel opens, under a caption
// with its name, a copy button and upstream's Open in v0 button. v0 opens React registry items, and these
// charts are Angular, so that button keeps upstream's look and is a plain link to v0.dev, in a new tab.
@Component({
  selector: 'docs-chart-code',
  imports: [Button, CodeBlockCopyButton, CodeLines, SiteIcon, Tooltip, TooltipContent, TooltipTrigger],
  host: { class: 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4' },
  template: `
    <figure data-rehype-pretty-code-figure [class]="figure">
      <figcaption
        data-language="ts"
        class="flex h-12 shrink-0 items-center gap-2 border-b py-2 pr-2 pl-4 text-foreground [&>svg]:size-4 [&>svg]:text-foreground [&>svg]:opacity-70"
      >
        <svg [siteIcon]="icon" class="fill-foreground" />
        {{ name() }}
        <div class="ml-auto flex items-center gap-2">
          <ng-container t0Tooltip>
            <button
              t0CodeBlockCopyButton
              t0TooltipTrigger
              size="icon"
              [value]="source()"
              [aria-label]="'Copy code of ' + name()"
              [class]="copyButton"
            ></button>
            <div t0TooltipContent class="bg-black text-white">Copy code</div>
          </ng-container>
          <a t0Button size="sm" [class]="v0Button" href="https://v0.dev" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'Open in v0 for ' + name() + ', in a new tab'">
            Open in <svg [siteIcon]="v0" class="size-5" />
          </a>
        </div>
      </figcaption>
      <pre data-language="ts" class="scrollbar-none min-h-0 min-w-0 flex-1 overflow-auto py-3.5 outline-none"><code [docsCodeLines]="code()" lineNumbers></code></pre>
    </figure>
  `,
})
export class ChartCode {
  readonly name = input.required<string>();
  readonly source = input.required<string>();

  protected readonly figure = cn(CODE_FIGURE, 'mx-0 mt-0 flex h-auto min-h-0 min-w-0 flex-1 flex-col overflow-hidden');
  protected readonly icon = languageIcon('ts')!;
  protected readonly v0 = v0Icon;
  // Upstream's ChartCopyButton, a ghost icon button of 28px with a 14px icon.
  protected readonly copyButton = cn(CHROME_BUTTON, 'size-7 rounded-[6px] [&_svg]:size-3.5');
  // Upstream's new-york-v4 Button at size sm with h-[1.8rem] gap-1 and rounded-sm, which draws no border.
  protected readonly v0Button = cn(CHROME_BUTTON, 'h-[1.8rem] gap-1 rounded-sm px-2.5 text-sm hover:bg-primary/90');

  readonly #highlighter = inject(Highlighter);
  readonly #lines = resource({
    params: () => this.source() || undefined,
    loader: ({ params }) => lazy(() => this.#highlighter.highlight(params.replace(/\n+$/, ''), 'typescript')),
  });

  protected readonly code = computed<HighlightedCode>(() => {
    const plain = plainCode(this.source(), 'ts');
    const lines = this.#lines.hasValue() ? this.#lines.value() : null;
    return lines ? { ...plain, lines: lines.map(toHtml) } : plain;
  });
}
