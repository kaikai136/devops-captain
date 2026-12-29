import type { ITerminalOptions, Terminal } from '@xterm/xterm';
import type { TerminalPreferences } from '../../../types';
import palettes from './palettes.json';

export const colorKeys = [
  'background', 'foreground', 'cursor', 'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite',
];
export const themes: Record<string, string[]> = {
  默认: ['#000000', '#f5f7fb', '#f5f7fb', '#2e3436', '#cc0000', '#4e9a06', '#c4a000', '#3465a4', '#75507b',
    '#06989a', '#d3d7cf', '#555753', '#ef2929', '#8ae234', '#fce94f', '#729fcf', '#ad7fa8', '#34e2e2', '#eeeeec'],
  ...palettes,
};

export function themeColors(prefs: TerminalPreferences, name: string) {
  if (Array.isArray(prefs.customThemes[name])) return prefs.customThemes[name];
  return Array.isArray(themes[name]) ? themes[name] : themes.默认;
}

export function terminalFont(family: string) {
  return JSON.stringify(family) + ', Consolas, "Courier New", monospace';
}

export function terminalAppearance(prefs: TerminalPreferences, dark: boolean): ITerminalOptions {
  const colors = themeColors(prefs, dark ? prefs.darkTheme : prefs.lightTheme);
  return {
    theme: {
      ...Object.fromEntries(colorKeys.map((key, index) => [key, colors[index]])),
      cursorAccent: colors[0],
      selectionBackground: colors[1] + '55',
    },
    cursorStyle: prefs.cursorStyle,
    cursorBlink: prefs.cursorBlink,
    fontFamily: terminalFont(prefs.fontFamily),
    lineHeight: prefs.lineHeight / 100,
    scrollOnUserInput: prefs.scrollOnInput,
    smoothScrollDuration: prefs.smoothScroll ? 120 : 0,
  };
}

export function bindTerminalPreferences(terminal: Terminal, prefs: TerminalPreferences) {
  const applyTheme = () => {
    const dark = localStorage.getItem('ops-tool.workspace-theme') === 'dark';
    terminal.options = terminalAppearance(prefs, dark);
    if (terminal.element && terminal.options.theme?.background) {
      terminal.element.style.backgroundColor = terminal.options.theme.background;
    }
  };
  applyTheme();
  const onStorage = (event: StorageEvent) => {
    if (event.key === 'ops-tool.workspace-theme') applyTheme();
  };
  window.addEventListener('storage', onStorage);
  const selection = prefs.copyOnSelect && terminal.onSelectionChange(() => {
    const text = terminal.getSelection();
    if (text) void navigator.clipboard?.writeText(text).catch(() => {});
  });
  return { dispose() {
    window.removeEventListener('storage', onStorage);
    if (selection) selection.dispose();
  } };
}

export function acceptPaste(value: string, prefs: TerminalPreferences) {
  return !prefs.confirmMultiline || !/[\r\n]/.test(value) || window.confirm('粘贴内容包含换行，可能立即执行命令。继续粘贴？');
}
