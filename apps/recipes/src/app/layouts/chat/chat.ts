import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from '@angular/core';
import { LmnSendIcon } from 'lumen-icons';
import {
  VoltAvatar,
  VoltAvatarFallback,
  VoltBadge,
  VoltButton,
  VoltInput,
  VoltNativeButton,
} from 'volt';

interface Conversation {
  readonly name: string;
  readonly initials: string;
  readonly preview: string;
  readonly when: string;
  readonly unread?: number;
  readonly active?: boolean;
}

interface Message {
  readonly from: 'them' | 'me';
  readonly body: string;
  readonly when: string;
}

/**
 * Chat with three regions: the conversation list and the thread each scroll on their own, and the
 * composer stays in place.
 *
 * Every scrolling region is a flex child with `min-h-0`. Keep it: without it the panes grow instead of
 * scrolling and the composer leaves the screen. The thread opens at its last message, from
 * `afterNextRender`, so nothing runs on the server.
 */
@Component({
  selector: 'app-chat-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltAvatar,
    VoltAvatarFallback,
    VoltBadge,
    VoltButton,
    VoltInput,
    VoltNativeButton,
    LmnSendIcon,
  ],
  template: `
    <div class="flex h-[640px] overflow-hidden bg-background">
      <!-- Conversation list: its own scroller, hidden on narrow screens where the thread
           takes the whole width. -->
      <aside class="hidden w-72 shrink-0 flex-col border-r border-border md:flex">
        <div class="shrink-0 border-b border-border p-3">
          <volt-input placeholder="Search conversations" ariaLabel="Search conversations" />
        </div>

        <ul class="min-h-0 flex-1 overflow-y-auto">
          @for (conversation of conversations; track conversation.name) {
            <li>
              <button
                voltButton
                variant="ghost"
                type="button"
                [class]="
                  'h-auto w-full items-start justify-start gap-3 rounded-none border-0 border-b border-border/60 p-3 text-left font-normal' +
                  (conversation.active ? ' bg-muted' : '')
                "
                [attr.aria-current]="conversation.active ? 'true' : null"
              >
                <volt-avatar class="h-9 w-9 shrink-0">
                  <volt-avatar-fallback class="text-xs">
                    {{ conversation.initials }}
                  </volt-avatar-fallback>
                </volt-avatar>

                <div class="min-w-0 flex-1">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="truncate text-sm font-medium">{{ conversation.name }}</span>
                    <span class="shrink-0 text-[11px] text-muted-foreground">
                      {{ conversation.when }}
                    </span>
                  </div>
                  <p class="mt-0.5 truncate text-xs text-muted-foreground">
                    {{ conversation.preview }}
                  </p>
                </div>

                @if (conversation.unread) {
                  <volt-badge class="mt-1 shrink-0 tabular-nums">
                    {{ conversation.unread }}
                  </volt-badge>
                }
              </button>
            </li>
          }
        </ul>
      </aside>

      <section class="flex min-w-0 flex-1 flex-col">
        <header class="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
          <volt-avatar class="h-9 w-9">
            <volt-avatar-fallback class="text-xs">DO</volt-avatar-fallback>
          </volt-avatar>
          <div class="min-w-0">
            <h1 class="truncate text-sm font-medium">Dan Okoro</h1>
            <p class="text-xs text-muted-foreground">Active now</p>
          </div>
        </header>

        <!-- The thread. min-h-0 is what makes this the scroller instead of the page. -->
        <div #thread class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          @for (message of messages; track message.when) {
            <div class="flex" [class]="message.from === 'me' ? 'justify-end' : 'justify-start'">
              <div
                class="max-w-[75%] rounded-lg px-3 py-2 text-sm leading-relaxed"
                [class]="
                  message.from === 'me'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                "
              >
                <p>{{ message.body }}</p>
                <p
                  class="mt-1 text-[10px]"
                  [class]="
                    message.from === 'me' ? 'text-primary-foreground' : 'text-muted-foreground'
                  "
                >
                  {{ message.when }}
                </p>
              </div>
            </div>
          }
        </div>

        <!-- The composer. Outside the scroller, so it stays where it is. -->
        <form
          class="flex shrink-0 items-center gap-2 border-t border-border p-3"
          (submit)="$event.preventDefault()"
        >
          <label class="sr-only" for="chat-message">Message</label>
          <volt-input [id]="'chat-message'" class="flex-1" placeholder="Write a message…" />
          <volt-button type="submit" size="icon" aria-label="Send">
            <lmn-send [size]="16" />
          </volt-button>
        </form>
      </section>
    </div>
  `,
})
export class ChatLayout {
  private readonly thread = viewChild.required<ElementRef<HTMLElement>>('thread');

  constructor() {
    // A conversation opens at its newest message, not its oldest.
    afterNextRender(() => {
      const element = this.thread().nativeElement;
      element.scrollTop = element.scrollHeight;
    });
  }

  protected readonly conversations: readonly Conversation[] = [
    {
      name: 'Dan Okoro',
      initials: 'DO',
      preview: 'Saturday works. Thank you!',
      when: '09:41',
      active: true,
    },
    {
      name: 'Marta Ferrer',
      initials: 'MF',
      preview: 'One of the two mugs arrived chipped.',
      when: '09:12',
      unread: 3,
    },
    {
      name: 'Priya Raman',
      initials: 'PR',
      preview: 'Can I move my subscription to every two weeks?',
      when: 'Yesterday',
    },
    {
      name: 'Tomás Vidal',
      initials: 'TV',
      preview: 'The invoice has the right address now.',
      when: 'Yesterday',
    },
    { name: 'Sasha Lund', initials: 'SL', preview: 'Thanks!', when: 'Monday' },
  ];

  protected readonly messages: readonly Message[] = [
    {
      from: 'them',
      body: 'Hi, my order 4182 says delivered, but nothing is at the door.',
      when: '09:31',
    },
    {
      from: 'me',
      body: 'Sorry about that. The courier left it at the kiosk on Elm Street at 18:20.',
      when: '09:33',
    },
    {
      from: 'them',
      body: 'That closes before I finish work. Can it come to me instead?',
      when: '09:34',
    },
    {
      from: 'me',
      body: 'Yes. I can book it again for Saturday, between nine and eleven, at no charge. Shall I?',
      when: '09:38',
    },
    { from: 'them', body: 'Saturday works. Thank you!', when: '09:41' },
  ];
}
