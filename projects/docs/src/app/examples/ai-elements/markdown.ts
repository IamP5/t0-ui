import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { lexer, type Token } from 'marked';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

// The markdown of a reply, drawn with Angular templates, so no HTML from the model reaches the page.
// It is safe to call on every chunk of a stream: an open code fence is a code block that is not closed yet.
// It draws what a chat reply uses: paragraphs, headings, lists, bold, italic, links, inline code and
// fenced code. Anything else is shown as its source text.

type Inline =
  | { readonly kind: 'text' | 'strong' | 'em' | 'code'; readonly text: string }
  | { readonly kind: 'link'; readonly text: string; readonly href: string };

type Block =
  | { readonly kind: 'paragraph' | 'heading'; readonly inline: readonly Inline[] }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly (readonly Inline[])[] }
  | { readonly kind: 'code'; readonly code: string; readonly language: string; readonly closed: boolean };

function inlineOf(tokens: readonly Token[] | undefined, fallback: string): Inline[] {
  if (!tokens) return [{ kind: 'text', text: fallback }];
  return tokens.flatMap((token): Inline[] => {
    switch (token.type) {
      case 'strong':
      case 'em':
        return [{ kind: token.type, text: token.text as string }];
      case 'codespan':
        return [{ kind: 'code', text: token.text as string }];
      case 'link':
        return [{ kind: 'link', text: token.text as string, href: token.href as string }];
      case 'text':
      case 'escape':
        return 'tokens' in token && token.tokens ? inlineOf(token.tokens, token.text as string) : [{ kind: 'text', text: token.text as string }];
      case 'br':
        return [{ kind: 'text', text: '\n' }];
      default:
        return [{ kind: 'text', text: token.raw }];
    }
  });
}

function blocksOf(markdown: string): Block[] {
  return lexer(markdown).flatMap((token): Block[] => {
    switch (token.type) {
      case 'space':
        return [];
      case 'paragraph':
      case 'heading':
        return [{ kind: token.type, inline: inlineOf(token.tokens, token.text as string) }];
      case 'list':
        return [
          {
            kind: 'list',
            ordered: token.ordered as boolean,
            items: (token.items as Token[]).map((item) => inlineOf('tokens' in item ? item.tokens : undefined, item.raw)),
          },
        ];
      case 'code': {
        const raw = token.raw.trimEnd();
        return [{ kind: 'code', code: token.text as string, language: (token.lang as string | undefined) ?? '', closed: raw.length > 3 && /(```|~~~)$/.test(raw) }];
      }
      default:
        return [{ kind: 'paragraph', inline: [{ kind: 'text', text: token.raw }] }];
    }
  });
}

/** A fenced code block of the reply, highlighted as it streams. The copy button waits for the closing fence. */
@Component({
  selector: 'docs-markdown-code',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLine, CodeBlockTitle],
  host: { class: 'contents' },
  template: `
    <div t0CodeBlock>
      <div t0CodeBlockHeader>
        <div t0CodeBlockTitle>{{ language() || 'text' }}</div>
        <div t0CodeBlockActions>
          <button t0CodeBlockCopyButton #copy="t0CodeBlockCopyButton" [value]="code()" [disabled]="!closed()" [aria-label]="copy.copied() ? 'Copied code' : 'Copy code'"></button>
        </div>
      </div>
      <pre t0CodeBlockContent lineNumbers>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
    </div>
  `,
})
export class MarkdownCode {
  readonly code = input.required<string>();
  readonly language = input('');
  readonly closed = input(true);
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(this.code, this.language);
}

@Component({
  selector: 'docs-markdown',
  imports: [MarkdownCode, NgTemplateOutlet],
  host: { 'data-slot': 'markdown', class: 'flex w-full min-w-0 flex-col gap-4 overflow-hidden' },
  template: `
    @for (block of blocks(); track $index) {
      @switch (block.kind) {
        @case ('paragraph') {
          <p class="whitespace-pre-wrap"><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.inline }" /></p>
        }
        @case ('heading') {
          <p class="font-medium"><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.inline }" /></p>
        }
        @case ('list') {
          <ul class="flex flex-col gap-2 ps-6" [class.list-disc]="!block.ordered" [class.list-decimal]="block.ordered" role="list">
            @for (item of block.items; track $index) {
              <li class="ps-1"><ng-container *ngTemplateOutlet="inline; context: { $implicit: item }" /></li>
            }
          </ul>
        }
        @case ('code') {
          <docs-markdown-code [code]="block.code" [language]="block.language" [closed]="block.closed" />
        }
      }
    }

    <ng-template #inline let-parts>
      @for (part of $any(parts); track $index) {
        @switch (part.kind) {
          @case ('strong') {
            <strong class="font-semibold">{{ part.text }}</strong>
          }
          @case ('em') {
            <em>{{ part.text }}</em>
          }
          @case ('code') {
            <code class="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]">{{ part.text }}</code>
          }
          @case ('link') {
            <a class="font-medium underline underline-offset-4" [href]="part.href" target="_blank" rel="noreferrer">{{ part.text }}</a>
          }
          @default {
            <span>{{ part.text }}</span>
          }
        }
      }
    </ng-template>
  `,
})
export class Markdown {
  readonly text = input.required<string>();
  protected readonly blocks = computed(() => blocksOf(this.text()));
}
