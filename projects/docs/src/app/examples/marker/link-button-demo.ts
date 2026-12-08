import { Component } from '@angular/core';
import { LucideGitBranch, LucideRotateCcw } from '@lucide/angular';
import { Button } from '@ui-sdk/angular/button';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
import { Toaster, toast } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-marker-link-button-demo',
  imports: [Button, LucideGitBranch, LucideRotateCcw, Marker, MarkerContent, MarkerIcon, Toaster],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <a t0Marker uiButton href="#links-and-buttons">
        <span t0MarkerIcon><svg lucideGitBranch /></span>
        <span t0MarkerContent>View the pull request</span>
      </a>
      <button t0Marker uiButton type="button" class="transition-colors hover:text-foreground" (action)="revert()">
        <span t0MarkerIcon><svg lucideRotateCcw /></span>
        <span t0MarkerContent>Revert this change</span>
      </button>
    </div>
    <div t0Toaster></div>
  `,
})
export class MarkerLinkButtonDemo {
  protected revert() {
    toast('You clicked the revert button');
  }
}
