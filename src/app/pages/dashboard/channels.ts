/** Canales que se pueden ver en la web. El primero es el principal y tiene prioridad. */
export interface WatchChannel {
  id: string;
  label: string;
  /** Usuario de cada chat externo; null si no tiene chat en esa plataforma. */
  twitch: string | null;
  kick: string | null;
  /** Solo se retransmite: sin clips ni grabaciones. */
  viewOnly: boolean;
}

export const CHANNELS: readonly WatchChannel[] = [
  { id: 'elttblue', label: 'elttblue', twitch: 'elttblue', kick: 'elttblue', viewOnly: false },
  { id: 'favdafaka', label: 'favdafaka', twitch: null, kick: 'favdafaka', viewOnly: true },
];

/** Canal pedido con ?canal=; sin parámetro (o con uno no válido) el principal. */
export function resolveChannel(search: string): WatchChannel {
  const id = new URLSearchParams(search).get('canal')?.trim().toLowerCase();
  if (!id || !/^[a-z0-9_]{1,25}$/.test(id)) return CHANNELS[0];
  // Un canal fuera de la lista (pruebas) se puede ver, pero sin chats externos.
  return CHANNELS.find(c => c.id === id) ?? { id, label: id, twitch: null, kick: null, viewOnly: false };
}
