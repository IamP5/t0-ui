import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-badge-demo',
  imports: [Badge, Field, FieldLabel, Input],
  template: `
    <div t0Field>
      <label t0FieldLabel>Webhook URL <span t0Badge variant="secondary" class="ml-auto">Beta</span></label>
      <input t0Input type="url" placeholder="https://api.example.com/webhook" />
    </div>
  `,
})
export class InputBadgeDemo {}
