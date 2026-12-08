import { Component, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const code = `"use client"

import * as React from "react"
import { useChat } from "@ai-sdk/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function Chat() {
  const [input, setInput] = React.useState("")
  const { messages, sendMessage, status } = useChat()

  return (
    <div className="flex flex-col gap-4">
      {messages.map((message) => (
        <div key={message.id}>
          {message.parts.map((part, index) =>
            part.type === "text" ? <p key={index}>{part.text}</p> : null
          )}
        </div>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          sendMessage({ text: input })
          setInput("")
        }}
      >
        <Input value={input} onChange={(event) => setInput(event.target.value)} />
        <Button disabled={status !== "ready"}>Send</Button>
      </form>
    </div>
  )
}`;

let nextId = 0;

@Component({
  selector: 'docs-code-block-show-more-scroll-demo',
  imports: [
    Button,
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockFooter,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideChevronDown,
  ],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>components/chat.tsx</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="code"></button>
          </div>
        </div>
        <pre t0CodeBlockContent [id]="id" lineNumbers [class]="expanded() ? 'max-h-96 scroll-fade-y' : 'max-h-64 scroll-fade-y overflow-y-hidden'">@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
        <div t0CodeBlockFooter class="justify-center">
          <button
            t0Button
            variant="ghost"
            size="xs"
            [attr.aria-expanded]="expanded()"
            [attr.aria-controls]="id"
            (action)="expanded.set(!expanded())"
          >
            <svg lucideChevronDown class="transition-transform in-aria-expanded:rotate-180" />
            {{ expanded() ? 'Show less' : 'Show more' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CodeBlockShowMoreScrollDemo {
  protected readonly code = code;
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly id = 'code-block-show-more-scroll-' + nextId++;
  protected readonly expanded = signal(false);
  protected readonly lines = highlightedCode(
    () => code,
    () => 'tsx',
  );
}
