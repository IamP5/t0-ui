import { Component } from '@angular/core';
import { LucideArrowUp, LucideCopy, LucideMic, LucidePlus } from '@lucide/angular';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-input-group-lab',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    InputGroupText,
    InputGroupTextarea,
    Kbd,
    LucideArrowUp,
    LucideCopy,
    LucideMic,
    LucidePlus,
  ],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <div t0InputGroup>
        <div t0InputGroupAddon><span t0InputGroupText>https://</span></div>
        <input t0InputGroupInput aria-label="Website" placeholder="example.com" />
        <div t0InputGroupAddon align="inline-end">
          <button t0InputGroupButton size="icon-xs" aria-label="Copy"><svg lucideCopy /></button>
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Handle" placeholder="ada" />
        <div t0InputGroupAddon align="inline-end"><span t0InputGroupText>@example.com</span></div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Amount" placeholder="0.00" />
        <div t0InputGroupAddon align="block-start" class="border-b">
          <span t0InputGroupText>Price in USD</span>
        </div>
      </div>
      <div t0InputGroup>
        <textarea t0InputGroupTextarea aria-label="Prompt" placeholder="Ask, search or chat..."></textarea>
        <div t0InputGroupAddon align="block-end">
          <button t0InputGroupButton variant="outline" size="icon-xs" class="rounded-full" aria-label="Attach">
            <svg lucidePlus />
          </button>
          <button t0InputGroupButton>Auto</button>
          <span t0InputGroupText class="ml-auto">52% used</span>
          <button t0InputGroupButton size="icon-sm" aria-label="Dictate"><svg lucideMic /></button>
          <button t0InputGroupButton variant="default" size="sm">Submit <svg lucideArrowUp /></button>
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Query" placeholder="Jump to..." />
        <div t0InputGroupAddon align="inline-end"><kbd t0Kbd>⌘K</kbd></div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Coupon" placeholder="Code" />
        <div t0InputGroupAddon align="inline-end">
          <button t0InputGroupButton variant="secondary">Apply</button>
        </div>
      </div>
      <div t0InputGroup>
        <div t0InputGroupAddon><span t0InputGroupText>ID</span></div>
        <input t0InputGroupInput aria-label="Locked" defaultValue="usr_2041" disabled />
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Username" defaultValue="ada lovelace" aria-invalid="true" />
        <div t0InputGroupAddon align="inline-end"><span t0InputGroupText>No spaces</span></div>
      </div>
    </div>
  `,
})
export class InputGroupLab {}
