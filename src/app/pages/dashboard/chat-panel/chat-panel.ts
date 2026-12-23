import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ChatComponent } from '../chat/chat';
import { TwitchChatComponent } from '../twitch-chat/twitch-chat';
import { CHANNELS, WatchChannel } from '../channels';

export interface ExternalChat {
  key: string;
  label: string;
  /** Chat incrustado (Kick)… */
  url?: SafeResourceUrl;
  /** …o canal de Twitch que se lee con el lector propio de solo lectura. */
  twitch?: string;
}

/**
 * Pestañas de chat: el propio de Zona Sepia, el de Twitch (lector anónimo) y el de Kick de CADA canal de la lista,
 * para poder leer el de favdafaka sin dejar de ver a elttblue (y al revés).
 */
@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [ChatComponent, TwitchChatComponent],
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
      // Twitch sin iframe: el incrustado usa la sesión de cada visitante y muestra su aviso de cookies.
      if (c.twitch) this.chats.push({ key: `twitch-${c.id}`, label: 'Twitch', twitch: c.twitch });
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
