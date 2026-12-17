import { Component, computed, input } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { PopupLazy } from '@/lib/popup';

type Source = {
  url: string;
  title: string;
  description: string;
};

const sources = {
  streaming: {
    url: 'https://nextjs.org/docs/app/getting-started/linking-and-navigating#streaming',
    title: 'Linking and Navigating',
    description: 'How the App Router streams a route to the browser.',
  },
  suspense: {
    url: 'https://react.dev/reference/react/Suspense',
    title: '<Suspense>',
    description: 'Display a fallback until its children have finished loading.',
  },
  serverComponents: {
    url: 'https://react.dev/reference/rsc/server-components',
    title: 'Server Components',
    description: 'Components that render ahead of time, on the server.',
  },
  loading: {
    url: 'https://nextjs.org/docs/app/api-reference/file-conventions/loading',
    title: 'loading.js',
    description: 'Show an instant loading state for a route segment.',
  },
  chunked: {
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Transfer-Encoding',
    title: 'Transfer-Encoding',
    description: 'Send a response as a series of chunks.',
  },
} satisfies Record<string, Source>;

@Component({
  selector: 'docs-inline-citation-card',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger, PopupLazy],
  template: `
    <ng-container t0HoverCard [delay]="10" [closeDelay]="100">
      <!-- Two sources can share a host, so the name carries the title too. -->
      <button t0HoverCardTrigger type="button" variant="secondary" size="xs" [attr.aria-label]="host() + ', ' + source().title">{{ host() }}</button>
      <div t0HoverCardContent class="flex w-64 flex-col gap-1">
        <ng-container *t0PopupLazy>
          <div class="font-medium">{{ source().title }}</div>
          <p class="text-muted-foreground">{{ source().description }}</p>
          <a
            [href]="source().url"
            target="_blank"
            rel="noreferrer"
            class="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >{{ host() }}<span class="sr-only"> (opens in a new tab)</span></a>
        </ng-container>
      </div>
    </ng-container>
  `,
})
class Citation {
  readonly source = input.required<Source>();

  protected readonly host = computed(() => new URL(this.source().url).hostname.replace(/^www\./, ''));
}

@Component({
  selector: 'docs-ai-elements-inline-citation-demo',
  imports: [Citation],
  template: `
    <div class="mx-auto flex max-w-sm flex-col gap-3 py-6 text-sm leading-relaxed">
      <p>
        Next.js streams a route in chunks, so the page shows up before every request finishes.
        <docs-inline-citation-card [source]="sources.streaming" />
      </p>
      <p>
        Wrap a slow part of the page in a Suspense boundary and React sends the fallback first. When the data
        resolves, the finished HTML streams into the same response and replaces the fallback, with no extra request
        from the browser. <docs-inline-citation-card [source]="sources.suspense" /> Server Components help here,
        because their code never ships to the browser.
        <docs-inline-citation-card [source]="sources.serverComponents" />
      </p>
      <p>
        A loading.tsx file does the same for a whole route segment.
        <docs-inline-citation-card [source]="sources.loading" /> It all runs over chunked transfer encoding, so there
        is nothing extra to set up.
        <docs-inline-citation-card [source]="sources.chunked" />
      </p>
    </div>
  `,
})
export class AiElementsInlineCitationDemo {
  protected readonly sources = sources;
}
