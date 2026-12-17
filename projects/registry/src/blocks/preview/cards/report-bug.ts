import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-report-bug',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Report Bug</div>
        <div t0CardDescription>Help us fix issues faster.</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Title</label>
            <input t0Input placeholder="Brief description of the issue" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div t0Field>
              <label t0FieldLabel>Severity</label>
              <ng-container t0Select presentation="auto" [items]="severities" defaultValue="medium">
                <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (severity of severities; track severity.value) {
                        <div t0SelectItem [value]="severity.value">{{ severity.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </div>
            <div t0Field>
              <label t0FieldLabel>Component</label>
              <ng-container t0Select presentation="auto" [items]="components" defaultValue="dashboard">
                <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (component of components; track component.value) {
                        <div t0SelectItem [value]="component.value">{{ component.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel>Steps to reproduce</label>
            <textarea
              t0Textarea
              placeholder="1. Go to&#10;2. Click on&#10;3. Observe..."
              class="min-h-24 resize-none"
            ></textarea>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <div t0Field orientation="horizontal" class="justify-end">
          <button t0Button variant="outline">Attach File</button>
          <button t0Button data-agent-confirm="Sends the bug report to the team">Submit Bug</button>
        </div>
      </div>
    </div>
  `,
})
export class ReportBug {
  protected readonly severities = [
    { label: 'Critical', value: 'critical' },
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' },
  ];

  protected readonly components = [
    { label: 'Dashboard', value: 'dashboard' },
    { label: 'Auth', value: 'auth' },
    { label: 'API', value: 'api' },
    { label: 'Billing', value: 'billing' },
  ];
}
