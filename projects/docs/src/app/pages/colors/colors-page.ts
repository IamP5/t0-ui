import { Component } from '@angular/core';
import { PageFrame } from '../page-frame';

@Component({
  selector: 'docs-colors-page',
  imports: [PageFrame],
  host: { class: 'contents' },
  template: `<docs-page-frame heading="Tailwind Colors in Every Format" description="The complete Tailwind color palette in HEX, RGB, HSL, CSS variables, and classes." />`,
})
export class ColorsPage {}
