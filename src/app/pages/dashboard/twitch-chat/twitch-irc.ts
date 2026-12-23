/** Análisis de las líneas del IRC de Twitch. Solo lo necesario para LEER un chat. */
export interface TwitchPart {
  text?: string;
  emote?: string;
  name?: string;
}

export interface TwitchMessage {
  id: string;
  login: string;
  nick: string;
  color: string;
  parts: TwitchPart[];
}

export interface IrcLine {
  tags: Record<string, string>;
  prefix: string;
  command: string;
  params: string[];
  trailing: string;
}

const EMOTE_URL = (id: string) => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/1.0`;

export function parseLine(line: string): IrcLine {
  let rest = line;
  const tags: Record<string, string> = {};
  if (rest.startsWith('@')) {
    const end = rest.indexOf(' ');
    for (const pair of rest.slice(1, end).split(';')) {
      const eq = pair.indexOf('=');
      tags[pair.slice(0, eq)] = pair.slice(eq + 1);
    }
    rest = rest.slice(end + 1);
  }
  let prefix = '';
  if (rest.startsWith(':')) {
    const end = rest.indexOf(' ');
    prefix = rest.slice(1, end);
    rest = rest.slice(end + 1);
  }
  const colon = rest.indexOf(' :');
  const trailing = colon >= 0 ? rest.slice(colon + 2) : '';
  const [command, ...params] = (colon >= 0 ? rest.slice(0, colon) : rest).split(' ');
  return { tags, prefix, command, params, trailing };
}

/** Separa texto y emotes. La etiqueta `emotes` da posiciones en caracteres Unicode, no en unidades UTF-16. */
export function toParts(text: string, emotes: string): TwitchPart[] {
  const chars = Array.from(text);
  const ranges: Array<[number, number, string]> = [];
  for (const group of emotes ? emotes.split('/') : []) {
    const [id, positions] = group.split(':');
    if (!/^[\w-]+$/.test(id) || !positions) continue;
    for (const p of positions.split(',')) {
      const [from, to] = p.split('-').map(Number);
      if (from >= 0 && to >= from && to < chars.length) ranges.push([from, to, id]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);

  const parts: TwitchPart[] = [];
  let last = 0;
  for (const [from, to, id] of ranges) {
    if (from < last) continue;
    if (from > last) parts.push({ text: chars.slice(last, from).join('') });
    parts.push({ emote: EMOTE_URL(id), name: chars.slice(from, to + 1).join('') });
    last = to + 1;
  }
  if (last < chars.length) parts.push({ text: chars.slice(last).join('') });
  return parts;
}

export function toMessage(line: IrcLine): TwitchMessage {
  const login = line.prefix.split('!')[0];
  // "/me texto" llega envuelto en \u0001ACTION ... \u0001
  const text = line.trailing.replace(/^\u0001ACTION /, '').replace(/\u0001$/, '');
  return {
    id: line.tags['id'] ?? '',
    login,
    nick: line.tags['display-name'] || login,
    color: /^#[0-9a-f]{6}$/i.test(line.tags['color'] ?? '') ? line.tags['color'] : '#bf94ff',
    parts: toParts(text, line.tags['emotes'] ?? ''),
  };
}
