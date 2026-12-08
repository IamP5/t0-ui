import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { CHROME_BUTTON, siteConfig } from './config';
import { SiteIcon, gitHubIcon } from './icons';

@Component({
  selector: 'site-github-link',
  imports: [Button, SiteIcon],
  host: { class: 'contents' },
  template: `
    <a
      t0Button
      variant="ghost"
      [href]="href"
      target="_blank"
      rel="noreferrer"
      aria-label="GitHub"
      [class]="['h-8 shadow-none', chrome, designer]"
    >
      <svg [siteIcon]="gitHub" />
    </a>
  `,
})
export class GitHubLink {
  protected readonly href = siteConfig.links.github;
  protected readonly gitHub = gitHubIcon;
  protected readonly chrome = CHROME_BUTTON;
  // Upstream's link also holds a star count and is 71.34px wide where this one is 36px. The header
  // of a designer page is wider than the viewport at 1024, so there the room the count takes
  // decides where every later control is drawn and where the row is cut off.
  protected readonly designer = 'group-has-data-[slot=designer]/layout:mr-[35.34px]';
}
