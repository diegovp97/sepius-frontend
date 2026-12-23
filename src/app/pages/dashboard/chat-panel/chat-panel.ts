import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ChatComponent } from '../chat/chat';
import { WatchChannel } from '../channels';

export type ChatTab = 'site' | 'twitch' | 'kick';

/** Pestañas de chat: el propio de Zona Sepia y los incrustados de Twitch y Kick. */
@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [ChatComponent],
  templateUrl: './chat-panel.html',
  styleUrl: './chat-panel.css',
})
export class ChatPanelComponent implements OnInit {
  @Input({ required: true }) channel!: WatchChannel;

  private readonly sanitizer = inject(DomSanitizer);

  tab = signal<ChatTab>('site');
  /** Los iframes externos solo se cargan la primera vez que se abre su pestaña, y luego se conservan. */
  opened = signal<ReadonlySet<ChatTab>>(new Set<ChatTab>(['site']));
  twitchUrl: SafeResourceUrl | null = null;
  kickUrl: SafeResourceUrl | null = null;

  ngOnInit(): void {
    // Los usuarios salen de la lista fija CHANNELS, nunca de la URL: por eso se puede confiar en ellos.
    const { twitch, kick } = this.channel;
    if (twitch) {
      // Twitch exige declarar el dominio que incrusta el chat (parent).
      this.twitchUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://www.twitch.tv/embed/${twitch}/chat?parent=${location.hostname}&darkpopout`);
    }
    if (kick) {
      this.kickUrl = this.sanitizer.bypassSecurityTrustResourceUrl(`https://kick.com/popout/${kick}/chat`);
    }
  }

  select(tab: ChatTab): void {
    this.tab.set(tab);
    this.opened.update(set => new Set(set).add(tab));
  }
}
