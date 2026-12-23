import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';
import { TwitchMessage, parseLine, toMessage } from './twitch-irc';

const URL = 'wss://irc-ws.chat.twitch.tv:443';
const MAX_MESSAGES = 200;

/**
 * Chat de Twitch de SOLO LECTURA. Entra como invitado anónimo (justinfanNNNNN): no usa la sesión de Twitch
 * del visitante, no necesita token y no puede escribir.
 */
@Component({
  selector: 'app-twitch-chat',
  standalone: true,
  templateUrl: './twitch-chat.html',
  styleUrl: './twitch-chat.css',
})
export class TwitchChatComponent implements OnInit, OnDestroy {
  @Input({ required: true }) channel!: string;
  @ViewChild('list') list?: ElementRef<HTMLDivElement>;

  messages = signal<TwitchMessage[]>([]);
  connected = signal(false);

  private ws: WebSocket | null = null;
  private retry: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private destroyed = false;

  ngOnInit(): void {
    this.connect();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.retry) clearTimeout(this.retry);
    this.ws?.close();
  }

  private connect(): void {
    const ws = new WebSocket(URL);
    this.ws = ws;
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send(`NICK justinfan${10000 + Math.floor(Math.random() * 80000)}`);
      ws.send(`JOIN #${this.channel}`);
    };
    ws.onmessage = e => String(e.data).split('\r\n').filter(Boolean).forEach(l => this.handle(l));
    ws.onclose = () => {
      this.connected.set(false);
      if (this.destroyed) return;
      this.retry = setTimeout(() => this.connect(), Math.min(2000 * 2 ** this.attempts++, 30_000));
    };
  }

  private handle(raw: string): void {
    const line = parseLine(raw);
    switch (line.command) {
      case 'PING':
        this.ws?.send(`PONG :${line.trailing}`);
        break;
      case 'RECONNECT':
        this.ws?.close();
        break;
      case 'JOIN':
        this.connected.set(true);
        this.attempts = 0;
        break;
      case 'PRIVMSG':
        this.add(toMessage(line));
        break;
      // Lo que borra la moderación en Twitch también desaparece aquí.
      case 'CLEARMSG':
        this.messages.update(m => m.filter(x => x.id !== line.tags['target-msg-id']));
        break;
      case 'CLEARCHAT':
        this.messages.update(m => (line.trailing ? m.filter(x => x.login !== line.trailing) : []));
        break;
    }
  }

  private add(msg: TwitchMessage): void {
    const el = this.list?.nativeElement;
    // Solo se sigue el final si el lector ya estaba abajo; si subió a leer, no se le mueve.
    const atBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    this.messages.update(m => [...m, msg].slice(-MAX_MESSAGES));
    if (atBottom) {
      setTimeout(() => {
        const list = this.list?.nativeElement;
        if (list) list.scrollTop = list.scrollHeight;
      });
    }
  }
}
