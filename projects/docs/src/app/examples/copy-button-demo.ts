import { Component } from '@angular/core';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'docs-copy-button-demo',
  imports: [CopyButton],
  template: `<button t0CopyButton value="https://example.com/invite/9f2c">Copy link</button>`,
})
export class CopyButtonDemo {}
