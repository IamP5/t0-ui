import { Component, computed, signal } from '@angular/core';
import { LucideSearch, LucideX } from '@lucide/angular';
import { InputClear } from '@ui-sdk/angular/input';
import { buttonVariants } from '@/components/ui/button/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { cn } from '@/lib/utils';

// The clear button is a ui-sdk part, so it takes the classes of an input group button: one element holds
// one ui-sdk part. It shows while the field has text, and Escape in the field does the same.
@Component({
  selector: 'docs-input-group-search-demo',
  imports: [InputClear, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, LucideSearch, LucideX],
  template: `
    <div class="grid w-full max-w-sm gap-3">
      <div t0InputGroup>
        <input
          t0InputGroupInput
          inputmode="search"
          aria-label="Search components"
          placeholder="Search components..."
          [(value)]="query"
        />
        <div t0InputGroupAddon>
          <svg lucideSearch />
        </div>
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText role="status">{{ found().length }} of {{ names.length }}</span>
          <button *uiInputClear [class]="clearButton" aria-label="Clear search"><svg lucideX /></button>
        </div>
      </div>
      <ul class="h-24 text-sm text-muted-foreground">
        @for (name of found(); track name) {
          <li>{{ name }}</li>
        }
      </ul>
    </div>
  `,
})
export class InputGroupSearchDemo {
  protected readonly names = ['Button', 'Button Group', 'Input', 'Input Group'];
  protected readonly query = signal('');
  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.names.filter((name) => name.toLowerCase().includes(query));
  });
  protected readonly clearButton = cn(
    buttonVariants({ variant: 'ghost' }),
    inputGroupButtonVariants({ size: 'icon-xs' }),
  );
}
