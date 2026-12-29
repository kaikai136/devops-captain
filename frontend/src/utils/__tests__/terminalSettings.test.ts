import { describe, expect, it } from 'vitest';
import { terminalAppearance, themes } from '../../features/terminal/themes/terminalAppearance';

import {
  createDefaultTerminalSettings,
  normalizeTerminalSettings,
  readStoredTerminalFontSize,
} from '../terminalSettings';

describe('terminal settings utilities', () => {
  it('maps every terminal palette to 19 color channels and keeps appearance modes independent', () => {
    expect(Object.keys(themes)).toHaveLength(208);
    for (const palette of Object.values(themes)) {
      expect(palette).toHaveLength(19);
      expect(palette.every(color => /^#[0-9a-f]{6}$/i.test(color))).toBe(true);
    }
    const { preferences } = normalizeTerminalSettings({
      preferences: { lightTheme: 'GitHub Light', darkTheme: 'Nord', lineHeight: 150, cursorBlink: false },
    });
    expect(terminalAppearance(preferences, false).theme?.background).toBe(themes['GitHub Light'][0]);
    expect(terminalAppearance(preferences, true)).toMatchObject({
      theme: { background: themes.Nord[0], brightWhite: themes.Nord[18] }, lineHeight: 1.5, cursorBlink: false,
    });
  });

  it('normalizes missing terminal settings with current defaults', () => {
    expect(normalizeTerminalSettings({})).toEqual(createDefaultTerminalSettings());
  });

  it('preserves old scrollback sizes and falls back for invalid layout options', () => {
    const settings = normalizeTerminalSettings({
      scrollbackLines: 200,
      preferences: { gutter: 'both', milliseconds: true, bottomRows: 6, scrollbarWidth: 0, padding: 'large' },
    });
    expect(settings.scrollbackLines).toBe(200);
    expect(settings.preferences).toMatchObject({
      gutter: 'both', milliseconds: true, bottomRows: 0, scrollbarWidth: 10, padding: 'standard',
    });
  });

  it('clamps terminal settings into supported ranges', () => {
    const settings = normalizeTerminalSettings({
      sshConnectTimeoutSeconds: 0,
      sshBannerTimeoutSeconds: 999,
      sshAuthTimeoutSeconds: 12,
      sshConnectAttempts: 99,
      sshRetryDelayMs: -1,
      sshKeepaliveSeconds: 0,
      webSocketHeartbeatSeconds: 0,
      idleDisconnectMinutes: 2000,
      defaultFontSize: 40,
      scrollbackLines: 999999,
    });

    expect(settings.sshConnectTimeoutSeconds).toBe(1);
    expect(settings.sshBannerTimeoutSeconds).toBe(300);
    expect(settings.sshAuthTimeoutSeconds).toBe(12);
    expect(settings.sshConnectAttempts).toBe(10);
    expect(settings.sshRetryDelayMs).toBe(0);
    expect(settings.sshKeepaliveSeconds).toBe(0);
    expect(settings.webSocketHeartbeatSeconds).toBe(0);
    expect(settings.idleDisconnectMinutes).toBe(1440);
    expect(settings.defaultFontSize).toBe(24);
    expect(settings.scrollbackLines).toBe(100000);
  });

  it('uses global default terminal font size only when local storage is empty', () => {
    expect(readStoredTerminalFontSize(null, 19)).toBe(19);
    expect(readStoredTerminalFontSize('', 19)).toBe(19);
    expect(readStoredTerminalFontSize('15', 19)).toBe(15);
  });
});
