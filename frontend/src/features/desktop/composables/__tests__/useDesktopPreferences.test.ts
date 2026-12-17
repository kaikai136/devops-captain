import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick } from 'vue';
import { defaultDesktopPreferences, desktopPreferencesKey, parseDesktopPreferences, useDesktopPreferences } from '../useDesktopPreferences';
import { desktopAppsForHost } from '../../utils/apps';
afterEach(() => vi.unstubAllGlobals());
describe('desktop preferences and applications', () => {
  it('applies the new dark appearance once and preserves subsequent theme choices', async () => {
    const storage = new Map([[desktopPreferencesKey, JSON.stringify({ theme: 'light', wallpaper: 'ocean', pinnedApps: ['files'] })]]);
    vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) });
    const scope = effectScope();
    const desktop = scope.run(useDesktopPreferences)!;
    expect(desktop.preferences.value).toMatchObject({ theme: 'dark', wallpaper: 'ocean', pinnedApps: ['files'] });
    desktop.preferences.value.theme = 'light';
    await nextTick();
    scope.stop();
    const reopenedScope = effectScope();
    expect(reopenedScope.run(useDesktopPreferences)!.preferences.value.theme).toBe('light');
    reopenedScope.stop();
  });
  it('accepts image data only and rejects unsafe or oversized wallpaper values', () => {
    expect(parseDesktopPreferences(JSON.stringify({ customWallpaper: 'data:image/png;base64,YQ==', clickMode: 'double', immersiveDock: true })).customWallpaper).toBe('data:image/png;base64,YQ==');
    for (const value of ['javascript:alert(1)', 'https://external.test/image', 'data:image/svg+xml;base64,YQ==', 'data:image/png;base64,' + 'a'.repeat(1400000)]) {
      expect(parseDesktopPreferences(JSON.stringify({ customWallpaper: value })).customWallpaper).toBe('');
    }
  });
  it('validates persisted values and drops unknown apps', () => {
    expect(parseDesktopPreferences('bad JSON')).toEqual(defaultDesktopPreferences());
    const result = parseDesktopPreferences(JSON.stringify({ wallpaper: 'javascript:alert(1)', theme: 'dark', monitorInterval: 1, pinnedApps: ['terminal', 'terminal', 'unknown'], showSeconds: 'true' }));
    expect(result.wallpaper).toBe('aurora');
    expect(result.theme).toBe('dark');
    expect(result.monitorInterval).toBe(10);
    expect(result.pinnedApps).toEqual(['terminal']);
    expect(result.showSeconds).toBe(false);
    expect(parseDesktopPreferences('{"pinnedApps":[]}').pinnedApps).toEqual([]);
  });
  it('works when local storage access and writes are blocked', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('disabled'); }, setItem: () => { throw new Error('quota'); } });
    const scope = effectScope();
    const desktop = scope.run(useDesktopPreferences)!;
    desktop.togglePin('files');
    expect(desktop.preferences.value.pinnedApps).not.toContain('files');
    await nextTick();
    desktop.reset();
    expect(desktop.preferences.value).toEqual(defaultDesktopPreferences());
    scope.stop();
  });
  it('disables Linux-only operations for Windows without hiding desktop utilities', () => {
    const apps = desktopAppsForHost(true);
    expect(apps.find(app => app.id === 'terminal')?.label).toBe('远程桌面');
    for (const id of ['files', 'monitor', 'docker', 'processes', 'services']) expect(apps.find(app => app.id === id)?.disabled).toBe(true);
    for (const id of ['terminal', 'info', 'settings', 'help']) expect(apps.find(app => app.id === id)?.disabled).toBe(false);
  });
});
