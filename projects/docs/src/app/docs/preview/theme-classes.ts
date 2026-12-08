import { Component, ViewEncapsulation } from '@angular/core';

// Upstream's app/legacy-themes.css, which its globals.css gives every page. Here the rules are in
// the document while one of these is drawn: by the ThemeSelector of /examples, and by a preview
// frame whose previewClass names a theme, which loads this file with the first such frame.
@Component({
  selector: 'docs-theme-classes',
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../../../theme-classes.css',
  host: { hidden: '' },
  template: '',
})
export class ThemeClasses {}
