import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-inline-demo',
  imports: [Button, Field, Input],
  template: `
    <div t0Field orientation="horizontal">
      <input t0Input type="search" aria-label="Search query" placeholder="Search..." />
      <button t0Button aria-label="Run search">Search</button>
    </div>
  `,
})
export class InputInlineDemo {}
