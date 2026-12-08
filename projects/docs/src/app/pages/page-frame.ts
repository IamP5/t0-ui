import { Component, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Announcement } from '../site/announcement';
import { HeroButton } from '../site/hero-button';
import { PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading } from '../site/page-header';

interface Action {
  readonly label: string;
  /** A route. Without one the link stays on this page. */
  readonly path?: string;
  /** The id of a section further down the page. */
  readonly fragment?: string;
}

interface SectionHero {
  /** Upstream widens the heading to max-w-4xl so it stays on one line. */
  readonly wideHeading?: boolean;
  /** The primary action, then the secondary one. */
  readonly actions: readonly [Action, Action];
}

// Each section's hero as upstream's layout.tsx draws it: app/(app)/<section>/layout.tsx.
const HEROES: Readonly<Record<string, SectionHero>> = {
  blocks: {
    actions: [
      { label: 'Browse Blocks', fragment: 'blocks' },
      { label: 'View Components', path: '/docs/components' },
    ],
  },
  charts: {
    actions: [
      { label: 'Browse Charts', fragment: 'charts' },
      { label: 'Documentation', path: '/docs/components/chart' },
    ],
  },
  colors: {
    actions: [
      { label: 'Browse Colors', fragment: 'colors' },
      { label: 'Documentation', path: '/docs/theming' },
    ],
  },
  examples: {
    wideHeading: true,
    actions: [
      { label: 'Get Started', path: '/docs/installation' },
      { label: 'View Components', path: '/docs/components' },
    ],
  },
};

// What a routed page shows until its own unit builds it: the hero every upstream section page opens with.
@Component({
  selector: 'docs-page-frame',
  imports: [Announcement, HeroButton, PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading, RouterLink],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <section sitePageHeader>
      <site-announcement />
      <h1 sitePageHeaderHeading [class]="hero?.wideHeading ? 'max-w-4xl' : ''">{{ heading() }}</h1>
      <p sitePageHeaderDescription>{{ description() }}</p>
      @if (hero; as hero) {
        <div sitePageActions>
          @for (action of hero.actions; track action.label; let primary = $first) {
            <a siteHeroButton [variant]="primary ? 'default' : 'secondary'" [class]="primary ? 'h-[35px]' : ''" [routerLink]="action.path ?? []" [fragment]="action.fragment">{{ action.label }}</a>
          }
        </div>
      }
      <ng-content />
    </section>
  `,
})
export class PageFrame {
  readonly heading = input.required<string>();
  readonly description = input.required<string>();

  // The section is the first segment of the page's path: /charts/area is in `charts`.
  protected readonly hero: SectionHero | undefined =
    HEROES[inject(ActivatedRoute).snapshot.pathFromRoot.flatMap((route) => route.url)[0]?.path ?? ''];
}
