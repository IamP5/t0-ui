import { Component } from '@angular/core';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-highlight-demo',
  imports: [
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectHighlight,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <ng-container t0Select defaultValue="viewer">
      <button t0SelectTrigger aria-label="Role" class="w-full max-w-48">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent>
        <span t0SelectHighlight></span>
        <div t0SelectGroup>
          <div t0SelectGroupLabel>Can read</div>
          <div t0SelectItem value="guest">Guest</div>
          <div t0SelectItem value="viewer">Viewer</div>
          <div t0SelectItem value="commenter">Commenter</div>
        </div>
        <div t0SelectSeparator></div>
        <div t0SelectGroup>
          <div t0SelectGroupLabel>Can write</div>
          <div t0SelectItem value="editor">Editor</div>
          <div t0SelectItem value="admin">Admin</div>
          <div t0SelectItem value="owner" disabled>Owner</div>
        </div>
      </div>
    </ng-container>
  `,
})
export class SelectHighlightDemo {}
