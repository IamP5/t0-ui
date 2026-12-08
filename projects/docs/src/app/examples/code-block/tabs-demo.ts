import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const files = [
  {
    id: 'route',
    title: 'app/api/chat/route.ts',
    label: 'Copy the route handler',
    language: 'ts',
    code: `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()
  const result = streamText({ model: "anthropic/claude-sonnet-4.5", messages })

  return result.toUIMessageStreamResponse()
}`,
  },
  {
    id: 'chat',
    title: 'components/chat.tsx',
    label: 'Copy the chat component',
    language: 'tsx',
    code: `"use client"

import { useChat } from "@ai-sdk/react"

export function Chat() {
  const { messages } = useChat()

  return <MessageList messages={messages} />
}`,
  },
  {
    id: 'env',
    title: '.env.local',
    label: 'Copy the environment file',
    language: 'bash',
    code: 'AI_GATEWAY_API_KEY=your-api-key',
  },
];

@Component({
  selector: 'docs-code-block-tabs-demo',
  imports: [
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  template: `
    <div t0Tabs defaultValue="route" class="w-full max-w-md">
      <div t0TabsList aria-label="Files">
        @for (file of files; track file.id) {
          <button t0TabsTab [value]="file.id">{{ file.title.split('/').at(-1) }}</button>
        }
      </div>
      @for (file of files; track file.id) {
        <div t0TabsPanel [value]="file.id">
          <div t0CodeBlock>
            <div t0CodeBlockHeader>
              <div t0CodeBlockTitle>{{ file.title }}</div>
              <div t0CodeBlockActions>
                <button t0CodeBlockCopyButton [aria-label]="file.label" [value]="file.code"></button>
              </div>
            </div>
            <pre t0CodeBlockContent lineNumbers>@for (line of file.lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
          </div>
        </div>
      }
    </div>
  `,
})
export class CodeBlockTabsDemo {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly files = files.map((file) => ({
    ...file,
    lines: highlightedCode(
      () => file.code,
      () => file.language,
    ),
  }));
}
