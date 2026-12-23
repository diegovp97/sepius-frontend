import { AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild, signal } from '@angular/core';
import Hls from 'hls.js';
import { environment } from '../../../../environments/environment';
import { WatchChannel } from '../channels';

const CHECK_MS = 15_000;

/**
 * Segundo reproductor para ver los dos canales a la vez. A propósito es sencillo y arranca silenciado:
 * el sonido, la calidad y la reconexión fina son del reproductor principal.
 */
@Component({
  selector: 'app-side-player',
  standalone: true,
  templateUrl: './side-player.html',
  styleUrl: './side-player.css',
})
export class SidePlayerComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) channel!: WatchChannel;
  @ViewChild('videoEl') videoRef!: ElementRef<HTMLVideoElement>;

  live = signal(false);

  private hls: Hls | null = null;
  private url = '';
  private timer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  ngAfterViewInit(): void {
    void this.check();
    this.timer = setInterval(() => void this.check(), CHECK_MS);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timer) clearInterval(this.timer);
    this.stop();
  }

  private async check(): Promise<void> {
    if (document.hidden) return;
    try {
      const res = await fetch(`${environment.apiUrl}/api/live/${this.channel.id}/active`);
      if (!res.ok) return;
      const data: { isLive: boolean; hlsUrl: string | null; isReady: boolean } = await res.json();
      if (this.destroyed) return;

      if (!data.isLive || !data.hlsUrl) {
        this.stop();
      } else if (data.isReady) {
        const url = data.hlsUrl.startsWith('/') ? `${environment.apiUrl}${data.hlsUrl}` : data.hlsUrl;
        if (url !== this.url) this.play(url);
      }
    } catch {
      // Corte de red puntual: se reintenta en la siguiente vuelta.
    }
  }

  private play(url: string): void {
    this.stop();
    const video = this.videoRef.nativeElement;
    this.url = url;
    this.live.set(true);
    video.muted = true;

    if (Hls.isSupported()) {
      this.hls = new Hls({ enableWorker: false, liveSyncDurationCount: 3, backBufferLength: 0 });
      this.hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) this.stop(); // la siguiente comprobación lo vuelve a montar
      });
      this.hls.loadSource(url);
      this.hls.attachMedia(video);
    } else {
      video.src = url;
    }
    video.play().catch(() => {}); // si el navegador bloquea el autoplay quedan los controles
  }

  private stop(): void {
    this.hls?.destroy();
    this.hls = null;
    this.url = '';
    this.live.set(false);
    const video = this.videoRef?.nativeElement;
    if (video) {
      video.removeAttribute('src');
      video.load();
    }
  }
}
