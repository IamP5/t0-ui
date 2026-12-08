import { Component } from '@angular/core';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-lead-demo',
  imports: [Textarea],
  template: `<textarea t0Textarea aria-label="Message" placeholder="Type your message here."></textarea>`,
})
export class TextareaLeadDemo {}
