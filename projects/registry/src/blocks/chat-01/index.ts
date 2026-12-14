import { Component } from '@angular/core';
import { Chat } from './components/chat';

@Component({
  selector: 't0-chat-01',
  imports: [Chat],
  host: { class: 'flex h-svh w-full justify-center p-4 md:p-10' },
  template: `<t0-chat class="w-full max-w-2xl" />`,
})
export class Chat01 {}
