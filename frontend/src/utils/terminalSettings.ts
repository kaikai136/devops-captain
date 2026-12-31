import type { TerminalPreferences, TerminalSettingsConfig } from '../types';

export const TERMINAL_FONT_SIZE_DEFAULT = 17;
export const TERMINAL_FONT_SIZE_MIN = 10;
export const TERMINAL_FONT_SIZE_MAX = 24;

export function createDefaultTerminalSettings(): TerminalSettingsConfig {
  return {
    preferences: {
      lightTheme: '默认',
      darkTheme: '默认',
      customThemes: {},
      fontFamily: 'Consolas',
      lineHeight: 125,
      cursorStyle: 'block',
      cursorBlink: true,
      copyOnSelect: false,
      confirmMultiline: false,
      scrollOnInput: true,
      smoothScroll: false,
      padding: 'standard',
      gutter: 'off',
      milliseconds: false,
      unlimitedScrollback: false,
      scrollbarWidth: 10,
      autoWrap: true,
      bottomRows: 0,
      compatibilityMode: true,
    },
    sshConnectTimeoutSeconds: 15,
    sshBannerTimeoutSeconds: 30,
    sshAuthTimeoutSeconds: 20,
    sshConnectAttempts: 3,
    sshRetryDelayMs: 800,
    sshKeepaliveSeconds: 30,
    keepaliveCommand: '',
    keepaliveCommandSeconds: 0,
    webSocketHeartbeatSeconds: 20,
    idleDisconnectMinutes: 0,
    initialReadTimeoutSeconds: 3,
    initialReadIdleTimeoutMs: 350,
    commandReadTimeoutSeconds: 30,
    commandReadIdleTimeoutMs: 350,
    readerPollIntervalMs: 30,
    cwdHookSuppressEchoMs: 2000,
    cwdHookDrainTimeoutMs: 800,
    cwdHookDrainIdleTimeoutMs: 120,
    defaultCols: 120,
    defaultRows: 36,
    defaultFontSize: 17,
    scrollbackLines: 5000,
    bulkExecutionMaxTargets: 500,
  };
}

type NumericSetting = Exclude<keyof TerminalSettingsConfig, 'preferences' | 'keepaliveCommand'>;
const terminalSettingLimits: Record<NumericSetting, [number, number]> = {
  sshConnectTimeoutSeconds: [1, 300],
  sshBannerTimeoutSeconds: [1, 300],
  sshAuthTimeoutSeconds: [1, 300],
  sshConnectAttempts: [1, 10],
  sshRetryDelayMs: [0, 10000],
  sshKeepaliveSeconds: [0, 3600],
  keepaliveCommandSeconds: [0, 3600],
  webSocketHeartbeatSeconds: [0, 3600],
  idleDisconnectMinutes: [0, 1440],
  initialReadTimeoutSeconds: [1, 60],
  initialReadIdleTimeoutMs: [50, 10000],
  commandReadTimeoutSeconds: [1, 3600],
  commandReadIdleTimeoutMs: [50, 10000],
  readerPollIntervalMs: [10, 1000],
  cwdHookSuppressEchoMs: [0, 10000],
  cwdHookDrainTimeoutMs: [100, 10000],
  cwdHookDrainIdleTimeoutMs: [50, 10000],
  defaultCols: [40, 300],
  defaultRows: [10, 120],
  defaultFontSize: [10, 24],
  scrollbackLines: [100, 100000],
  bulkExecutionMaxTargets: [1, 1000],
};

function cleanInt(value: unknown, fallback: number, min: number, max: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function normalizeTerminalSettings(value: unknown): TerminalSettingsConfig {
  const defaults = createDefaultTerminalSettings();
  const raw = typeof value === 'object' && value !== null ? (value as Partial<TerminalSettingsConfig>) : {};
  const normalized = { ...defaults };
  for (const key of Object.keys(terminalSettingLimits) as NumericSetting[]) {
    const [min, max] = terminalSettingLimits[key];
    normalized[key] = cleanInt(raw[key], defaults[key], min, max);
  }
  normalized.preferences = normalizePreferences(raw.preferences, defaults.preferences);
  normalized.keepaliveCommand = typeof raw.keepaliveCommand === 'string' ? raw.keepaliveCommand.trim().slice(0, 256) : '';
  return normalized;
}

function normalizePreferences(raw: TerminalPreferences | undefined, defaults: TerminalPreferences) {
  if (!raw || typeof raw !== 'object') return defaults;
  const result = { ...defaults };
  for (const key of ['lightTheme', 'darkTheme', 'fontFamily'] as const) {
    if (typeof raw[key] === 'string' && raw[key].trim()) result[key] = raw[key].trim().slice(0, 80);
  }
  const toggles = [
    'cursorBlink', 'copyOnSelect', 'confirmMultiline', 'scrollOnInput', 'smoothScroll',
    'milliseconds', 'unlimitedScrollback', 'autoWrap', 'compatibilityMode',
  ] as const;
  for (const key of toggles) {
    if (typeof raw[key] === 'boolean') result[key] = raw[key];
  }
  result.lineHeight = cleanInt(raw.lineHeight, defaults.lineHeight, 100, 200);
  if (['compact', 'standard', 'relaxed'].includes(raw.padding)) result.padding = raw.padding;
  if (['off', 'number', 'time', 'both'].includes(raw.gutter)) result.gutter = raw.gutter;
  if ([6, 10, 16].includes(raw.scrollbarWidth)) result.scrollbarWidth = raw.scrollbarWidth;
  if ([0, 1, 2, 3, 5, 8].includes(raw.bottomRows)) result.bottomRows = raw.bottomRows;
  if (['bar', 'underline', 'block'].includes(raw.cursorStyle)) result.cursorStyle = raw.cursorStyle;
  result.customThemes = Object.fromEntries(Object.entries(raw.customThemes ?? {}).filter(([name, colors]) =>
    name.startsWith('自定义 · ') && Array.isArray(colors) && colors.length === 19 &&
    colors.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)),
  ));
  return result;
}

export function clampTerminalFontSize(value: number, fallback = TERMINAL_FONT_SIZE_DEFAULT) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(Math.round(value), TERMINAL_FONT_SIZE_MIN), TERMINAL_FONT_SIZE_MAX);
}

export function readStoredTerminalFontSize(storedValue: string | null, globalDefaultFontSize = TERMINAL_FONT_SIZE_DEFAULT) {
  const defaultFontSize = clampTerminalFontSize(globalDefaultFontSize);
  if (storedValue === null || !storedValue.trim()) return defaultFontSize;
  return clampTerminalFontSize(Number(storedValue), defaultFontSize);
}
