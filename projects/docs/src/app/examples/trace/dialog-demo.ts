import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideChevronRight, LucideGlobe } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-trace-dialog-demo',
  imports: [
    ButtonPrimitive,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    LucideArrowUpRight,
    LucideChevronRight,
    LucideGlobe,
    PopupLazy,
    Trace,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <ng-container t0Dialog>
        <button t0DialogTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideGlobe /></span>
            <span t0TraceTitle>Searched the web for cache keys</span>
            <span t0TraceIcon><svg lucideChevronRight /></span>
          </span>
        </button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent>
          <ng-container *t0PopupLazy>
            <div t0DialogHeader>
              <h2 t0DialogTitle>Searched the web for cache keys</h2>
              <p t0DialogDescription>Three results were used in the response.</p>
            </div>
            <div t0Trace>
              @for (result of results; track result.url) {
                <a uiButton [href]="result.url" target="_blank" rel="noreferrer">
                  <span t0TraceLine>
                    <span t0TraceIcon><svg lucideGlobe /></span>
                    <span t0TraceTitle>{{ result.title }}<span class="sr-only"> (opens in a new tab)</span></span>
                    <span t0TraceIcon><svg lucideArrowUpRight /></span>
                  </span>
                </a>
              }
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class TraceDialogDemo {
  protected readonly results = [
    { title: 'Caching build outputs', url: 'https://nextjs.org/docs/app/guides/caching' },
    { title: 'Image optimization reference', url: 'https://nextjs.org/docs/app/api-reference/components/image' },
    { title: 'Deploy hooks and cache keys', url: 'https://vercel.com/docs/deploy-hooks' },
  ];
}
