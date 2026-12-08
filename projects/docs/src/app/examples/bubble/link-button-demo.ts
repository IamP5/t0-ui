import { Component } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Bubble, BubbleContent, BubbleGroup } from '@/components/ui/bubble/bubble';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-bubble-link-button-demo',
  imports: [Bubble, BubbleContent, BubbleGroup, Button, Toaster],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Bubble variant="muted">
        <div t0BubbleContent>How can I help you today?</div>
      </div>
      <div t0BubbleGroup>
        @for (reply of replies; track reply.label) {
          <div t0Bubble variant="tinted" align="end">
            <button t0BubbleContent uiButton (action)="toaster(reply.toast)">{{ reply.label }}</button>
          </div>
        }
      </div>
    </div>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class BubbleLinkButtonDemo {
  protected readonly toaster = createToaster();
  protected readonly replies = [
    { label: 'I forgot my password', toast: 'You clicked forgot password' },
    { label: 'I need help with my subscription', toast: 'You clicked help with subscription' },
    { label: 'Something else. Talk to a human.', toast: 'You clicked something else. Talk to a human.' },
  ];
}
