import { Directive, output } from '@angular/core';

/**
 * Gives a ui-sdk control the `touch` output Angular forms listen for, so a
 * `[formField]` marks its field touched when focus leaves the control.
 */
@Directive({ host: { '(blur)': 'touch.emit()' } })
export class FormTouch {
  readonly touch = output<void>();
}
