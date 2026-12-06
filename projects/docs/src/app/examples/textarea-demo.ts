import { Component } from '@angular/core';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-demo',
  imports: [Textarea],
  template: `
    <textarea t0Textarea placeholder="Type your message here." aria-label="Message" class="max-w-sm"></textarea>
  `,
})
export class TextareaDemo {}
