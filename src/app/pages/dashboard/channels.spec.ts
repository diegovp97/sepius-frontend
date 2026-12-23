import { CHANNELS, resolveChannel } from './channels';

describe('resolveChannel', () => {
  it('uses the main channel by default and for invalid names', () => {
    expect(resolveChannel('')).toBe(CHANNELS[0]);
    expect(resolveChannel('?canal=../x')).toBe(CHANNELS[0]);
    expect(CHANNELS[0].id).toBe('elttblue');
  });

  it('finds a listed channel ignoring case', () => {
    expect(resolveChannel('?canal=FavDaFaka').viewOnly).toBe(true);
  });

  it('allows an unlisted channel without external chats', () => {
    const c = resolveChannel('?canal=otro');
    expect([c.id, c.twitch, c.kick]).toEqual(['otro', null, null]);
  });
});
