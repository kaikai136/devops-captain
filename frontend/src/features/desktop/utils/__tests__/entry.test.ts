import { afterEach, describe, expect, it, vi } from 'vitest';
import { hostDesktopUrl, openHostDesktop } from '../entry';

afterEach(() => vi.unstubAllGlobals());
describe('host desktop entry', () => {
  it('only accepts positive integer host IDs', () => {
    expect(hostDesktopUrl(7)).toBe('/fierfly/?host=7');
    expect(hostDesktopUrl(7, 'windows')).toBe('/host-terminal.html?host=7');
    for (const id of [0, -1, NaN, Infinity, 1.2, Number.MAX_SAFE_INTEGER + 1]) expect(() => hostDesktopUrl(id)).toThrow('无效的主机 ID');
  });
  it('opens an isolated window and surfaces popup blocking', () => {
    const popup = { opener: {}, location: { replace: vi.fn() } };
    const open = vi.fn().mockReturnValue(popup);
    vi.stubGlobal('window', { open });
    openHostDesktop(7);
    expect(popup.opener).toBeNull();
    expect(popup.location.replace).toHaveBeenCalledWith('/fierfly/?host=7');
    open.mockReturnValue(null);
    expect(() => openHostDesktop(7)).toThrow('浏览器阻止了桌面窗口');
  });
});
