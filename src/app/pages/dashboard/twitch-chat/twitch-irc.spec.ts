import { parseLine, toMessage, toParts } from './twitch-irc';

describe('twitch-irc', () => {
  it('parses a tagged chat message', () => {
    const line = parseLine('@color=#FF0000;display-name=Ana;id=abc;emotes= :ana!ana@ana.tmi.twitch.tv PRIVMSG #canal :hola :) mundo');
    const msg = toMessage(line);
    expect(line.command).toBe('PRIVMSG');
    expect([msg.id, msg.nick, msg.color]).toEqual(['abc', 'Ana', '#FF0000']);
    expect(msg.parts).toEqual([{ text: 'hola :) mundo' }]);
  });

  it('places emotes counting Unicode characters', () => {
    const parts = toParts('😀 Kappa ya', '25:2-6');
    expect(parts.map(p => p.name ?? p.text)).toEqual(['😀 ', 'Kappa', ' ya']);
  });

  it('reads PING', () => {
    expect(parseLine('PING :tmi.twitch.tv').command).toBe('PING');
  });
});
