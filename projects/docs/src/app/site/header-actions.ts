import { Injectable, signal, type TemplateRef } from '@angular/core';

/**
 * The controls a designer page draws at the end of the site header, as upstream's DesignerActions
 * does for /create. The page sets its template and clears it when it leaves, so the controls and
 * their code load with the page and not with the shell.
 */
@Injectable({ providedIn: 'root' })
export class HeaderActions {
  readonly template = signal<TemplateRef<unknown> | null>(null);
}
