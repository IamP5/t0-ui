import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from '@/components/ui/code-block/code-block';

@Component({
  selector: 'app-root',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle],
  template: `
    <div class="flex w-96 flex-col gap-6 p-10">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>Terminal</div>
          <div t0CodeBlockActions><button id="copy" t0CodeBlockCopyButton value="pnpm dev"></button></div>
        </div>
        <pre t0CodeBlockContent code="pnpm dev"></pre>
      </div>
      <button id="large" t0CodeBlockCopyButton value="pnpm dev" size="icon-lg" variant="outline" aria-label="Copy the command"></button>
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
