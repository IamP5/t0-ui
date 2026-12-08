import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-button-demo',
  imports: [Button, Textarea],
  template: `
    <div class="grid w-full gap-2">
      <textarea t0Textarea aria-label="Your message" placeholder="Type your message here."></textarea>
      <button t0Button>Send message</button>
    </div>
  `,
})
export class TextareaButtonDemo {}
