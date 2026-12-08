import { Component } from '@angular/core';
import { LucideCopy, LucideCornerDownLeft, LucideFileCode, LucideRefreshCw } from '@lucide/angular';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';

// Upstream draws tabler's IconBrandJavascript, IconRefresh, IconCopy and IconCornerDownLeft. t0-ui draws lucide only,
// and lucide has no brand glyphs, so the file icon is lucide's FileCode.
@Component({
  selector: 'docs-input-group-textarea-demo',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupText,
    InputGroupTextarea,
    LucideCopy,
    LucideCornerDownLeft,
    LucideFileCode,
    LucideRefreshCw,
  ],
  template: `
    <div class="grid w-full max-w-md gap-4">
      <div t0InputGroup>
        <textarea t0InputGroupTextarea aria-label="Code" placeholder="console.log('Hello, world!');" class="min-h-[200px]"></textarea>
        <div t0InputGroupAddon align="block-end" class="border-t">
          <span t0InputGroupText>Line 1, Column 1</span>
          <button t0InputGroupButton size="sm" class="ml-auto" variant="default">Run <svg lucideCornerDownLeft /></button>
        </div>
        <div t0InputGroupAddon align="block-start" class="border-b">
          <span t0InputGroupText class="font-mono font-medium">
            <svg lucideFileCode />
            script.js
          </span>
          <button t0InputGroupButton class="ml-auto" size="icon-xs" aria-label="Refresh">
            <svg lucideRefreshCw />
          </button>
          <button t0InputGroupButton variant="ghost" size="icon-xs" aria-label="Copy">
            <svg lucideCopy />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupTextareaDemo {}
