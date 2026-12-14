import { Component } from '@angular/core';
import { Chat } from './components/chat';

@Component({
  selector: 't0-chat-01',
  imports: [Chat],
  // As high as the window, so the field stays at its foot while the messages scroll, and no higher than a box
  // with a height of its own, such as a preview frame, where the field would be under the edge.
  host: { class: 'flex h-svh max-h-full w-full justify-center p-4 md:p-10' },
  template: `<t0-chat class="w-full max-w-2xl" />`,
})
export class Chat01 {}
