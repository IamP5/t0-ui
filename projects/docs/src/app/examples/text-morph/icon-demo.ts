import { Component, computed, signal } from '@angular/core';
import { LucideStar } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

@Component({
  selector: 'docs-text-morph-icon-demo',
  imports: [Badge, Button, LucideStar, TextMorph],
  template: `
    <button t0Button variant="outline" (action)="starred.set(!starred())">
      <svg lucideStar class="motion-effects" [class.fill-current]="starred()" />
      <span t0TextMorph [text]="starred() ? 'Starred' : 'Star'"></span>
      <span t0Badge variant="secondary">{{ count() }}</span>
    </button>
  `,
})
export class TextMorphIconDemo {
  protected readonly starred = signal(false);
  protected readonly count = computed(() => (this.starred() ? 129 : 128));
}
