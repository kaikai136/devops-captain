import { ref, watch } from 'vue';
import { desktopApplications, type DesktopApp } from '../utils/apps';

export interface DesktopPreferences {
  wallpaper: 'aurora' | 'ocean' | 'sunset' | 'graphite';
  theme: 'light' | 'dark'; showSeconds: boolean; compactIcons: boolean;
  pinnedApps: DesktopApp[]; monitorInterval: number;
  clickMode: 'single' | 'double'; immersiveDock: boolean; groupIcons: boolean; customWallpaper: string;
}
export const desktopPreferencesKey = 'ops-tool.desktop.preferences.v1';
const windowAppearanceKey = 'ops-tool.desktop.window-appearance.v2';
export function defaultDesktopPreferences(): DesktopPreferences {
  return { wallpaper: 'aurora', theme: 'dark', showSeconds: false, compactIcons: false, pinnedApps: ['terminal', 'files', 'monitor', 'docker', 'processes', 'services', 'info', 'settings'], monitorInterval: 10, clickMode: 'single', immersiveDock: false, groupIcons: false, customWallpaper: '' };
}
export function parseDesktopPreferences(raw: string | null): DesktopPreferences {
  const defaults = defaultDesktopPreferences();
  try {
    const value = JSON.parse(raw ?? '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
    return {
      wallpaper: ['aurora', 'ocean', 'sunset', 'graphite'].includes(value.wallpaper) ? value.wallpaper : defaults.wallpaper,
      theme: value.theme === 'light' ? 'light' : 'dark', showSeconds: value.showSeconds === true, compactIcons: value.compactIcons === true,
      pinnedApps: Array.isArray(value.pinnedApps) ? [...new Set(value.pinnedApps.filter((id: unknown) => desktopApplications.some(app => app.id === id)))] as DesktopApp[] : defaults.pinnedApps,
      monitorInterval: [5, 10, 15, 30, 60].includes(value.monitorInterval) ? value.monitorInterval : 10,
      clickMode: value.clickMode === 'double' ? 'double' : 'single', immersiveDock: value.immersiveDock === true, groupIcons: value.groupIcons === true,
      customWallpaper: typeof value.customWallpaper === 'string' && value.customWallpaper.length <= 1400000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.customWallpaper) ? value.customWallpaper : '',
    };
  } catch { return defaults; }
}
export function useDesktopPreferences() {
  let raw: string | null = null;
  try { raw = localStorage.getItem(desktopPreferencesKey); } catch { /* Storage may be disabled. */ }
  const preferences = ref(parseDesktopPreferences(raw));
  // Apply the requested dark window style once, preserving all other preferences.
  try {
    if (!localStorage.getItem(windowAppearanceKey)) {
      preferences.value.theme = 'dark';
      localStorage.setItem(desktopPreferencesKey, JSON.stringify(preferences.value));
      localStorage.setItem(windowAppearanceKey, '1');
    }
  } catch { /* In-memory appearance still works without browser storage. */ }
  watch(preferences, value => {
    try { localStorage.setItem(desktopPreferencesKey, JSON.stringify(value)); } catch { /* Keep applying changes for this page. */ }
  }, { deep: true });
  function togglePin(id: DesktopApp) {
    preferences.value.pinnedApps = preferences.value.pinnedApps.includes(id)
      ? preferences.value.pinnedApps.filter(value => value !== id) : [...preferences.value.pinnedApps, id];
  }
  return { preferences, togglePin, reset: () => { preferences.value = defaultDesktopPreferences(); } };
}
