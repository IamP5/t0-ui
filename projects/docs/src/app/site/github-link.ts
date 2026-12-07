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
      [class]="['h-8 shadow-none', chrome]"
    >
      <svg [siteIcon]="gitHub" />
    </a>
  `,
})
export class GitHubLink {
  protected readonly href = siteConfig.links.github;
  protected readonly gitHub = gitHubIcon;
  protected readonly chrome = CHROME_BUTTON;
}
