import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ChatComponent } from '../chat/chat';
import { CHANNELS, WatchChannel } from '../channels';

export interface ExternalChat {
  key: string;
  label: string;
  url: SafeResourceUrl;
}

/**
 * Pestañas de chat: el propio de Zona Sepia, el de Twitch y el de Kick de CADA canal de la lista,
 * para poder leer el de favdafaka sin dejar de ver a elttblue (y al revés).
 */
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

  tab = signal('site');
  /** Los iframes externos solo se cargan la primera vez que se abre su pestaña, y luego se conservan. */
  opened = signal<ReadonlySet<string>>(new Set<string>());
  chats: ExternalChat[] = [];

  ngOnInit(): void {
    // Los usuarios salen de la lista fija CHANNELS, nunca de la URL: por eso se puede confiar en ellos.
    for (const c of CHANNELS) {
      // Twitch exige declarar el dominio que incrusta el chat (parent).
      if (c.twitch) {
        this.add(`twitch-${c.id}`, 'Twitch',
          `https://www.twitch.tv/embed/${c.twitch}/chat?parent=${location.hostname}&darkpopout`);
      }
      if (c.kick) this.add(`kick-${c.id}`, `Kick ${c.label}`, `https://kick.com/popout/${c.kick}/chat`);
    }
  }

  private add(key: string, label: string, url: string): void {
    this.chats.push({ key, label, url: this.sanitizer.bypassSecurityTrustResourceUrl(url) });
  }

  select(key: string): void {
    this.tab.set(key);
    this.opened.update(set => new Set(set).add(key));
  }
}
