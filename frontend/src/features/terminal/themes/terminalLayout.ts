import { FitAddon } from '@xterm/addon-fit';
import { ImageAddon } from '@xterm/addon-image';
import type { Terminal } from '@xterm/xterm';
import type { TerminalPreferences } from '../../../types';

const historyBlock = 10000;

export class TerminalLayoutFit extends FitAddon {
  constructor(private screen: Terminal, private prefs: TerminalPreferences) {
    super();
  }

  override proposeDimensions() {
    const dimensions = super.proposeDimensions();
    if (!dimensions) return;
    if (!this.prefs.autoWrap) dimensions.cols = 300;
    return dimensions;
  }

  override fit() {
    const root = this.screen.element;
    const grid = root?.querySelector<HTMLElement>('.xterm-screen');
    if (!root || !grid) return;
    const cellHeight = grid.offsetHeight / this.screen.rows;
    const padding = { compact: 0, standard: 6, relaxed: 14 }[this.prefs.padding];
    const gutter = root.querySelector<HTMLElement>('.ssh-gutter');
    if (gutter) {
      const size = Math.round((this.screen.options.fontSize ?? 17) * 0.75);
      gutter.style.fontSize = Math.max(11, Math.min(18, size)) + 'px';
      gutter.style.top = padding + 'px';
    }
    const reserve = Math.min(this.prefs.bottomRows * cellHeight, Math.max(0, root.clientHeight - cellHeight - padding * 2));
    root.style.padding = padding + 'px';
    root.style.paddingLeft = padding + (gutter?.offsetWidth ?? 0) + 'px';
    root.style.paddingBottom = padding + reserve + (this.prefs.autoWrap ? 0 : 18) + 'px';
    super.fit();
    if (!this.prefs.autoWrap) {
      root.style.width = grid.offsetWidth + parseInt(root.style.paddingLeft) + padding + this.prefs.scrollbarWidth + 'px';
    }
  }
}

function attachGutter(terminal: Terminal, prefs: TerminalPreferences) {
  const root = terminal.element!;
  const gutter = document.createElement('div');
  gutter.className = 'ssh-gutter';
  gutter.setAttribute('aria-hidden', 'true');
  const numbers = prefs.gutter !== 'time';
  const times = prefs.gutter !== 'number';
  Object.assign(gutter.style, {
    position: 'absolute', left: '0', display: 'flex', gap: '1ch',
    pointerEvents: 'none', userSelect: 'none', whiteSpace: 'pre', textAlign: 'right',
    padding: '0 0.85ch', fontFamily: 'Consolas, Menlo, monospace',
    fontVariantNumeric: 'tabular-nums', borderRight: '1px solid color-mix(in srgb, currentColor 20%, transparent)',
  });
  const lineNumbers = document.createElement('span');
  const timestamps = document.createElement('span');
  if (numbers) {
    lineNumbers.style.width = '6ch';
    lineNumbers.style.opacity = '0.9';
    gutter.append(lineNumbers);
  }
  if (times) {
    timestamps.style.width = prefs.milliseconds ? '12ch' : '8ch';
    timestamps.style.opacity = '0.76';
    gutter.append(timestamps);
  }
  root.append(gutter);

  const stamps = new Map<number, number>();
  let firstLine = 0;
  let anchor = terminal.registerMarker();
  let anchorIndex = anchor.line;
  // One marker tracks history eviction without allocating a marker for each row.
  function trackHistory() {
    const buffer = terminal.buffer.active;
    if (buffer.type !== 'normal') return;
    if (anchor.isDisposed) {
      stamps.clear();
      firstLine = 0;
    } else if (anchor.line < anchorIndex) {
      const removed = anchorIndex - anchor.line;
      for (let i = 0; i < removed; i++) stamps.delete(firstLine++);
    }
    if (anchor.isDisposed || anchor.line < buffer.baseY / 2) {
      anchor.dispose();
      anchor = terminal.registerMarker();
    }
    anchorIndex = anchor.line;
    if (times) {
      const row = firstLine + buffer.baseY + buffer.cursorY;
      if (!stamps.has(row)) stamps.set(row, Date.now());
    }
  }
  function draw() {
    const buffer = terminal.buffer.active;
    gutter.style.color = terminal.options.theme?.foreground ?? '';
    gutter.style.lineHeight = (root.querySelector<HTMLElement>('.xterm-screen')!.offsetHeight / terminal.rows) + 'px';
    const labels: string[] = [];
    const clock: string[] = [];
    for (let i = 0; i < terminal.rows; i++) {
      const index = buffer.viewportY + i;
      const row = (buffer.type === 'normal' ? firstLine : 0) + index;
      const timestamp = buffer.type === 'normal' && stamps.get(row);
      const time = timestamp ? new Date(timestamp).toTimeString().slice(0, 8) +
        (prefs.milliseconds ? '.' + String(timestamp % 1000).padStart(3, '0') : '') : '';
      if (numbers) labels.push(String(row + 1));
      if (times) clock.push(time);
    }
    if (numbers) lineNumbers.textContent = labels.join('\n');
    if (times) timestamps.textContent = clock.join('\n');
  }
  trackHistory();
  const listeners = [terminal.onLineFeed(trackHistory), terminal.onWriteParsed(trackHistory), terminal.onRender(draw)];
  return () => {
    listeners.forEach(listener => listener.dispose());
    anchor.dispose();
    gutter.remove();
  };
}

export function bindTerminalLayout(terminal: Terminal, prefs: TerminalPreferences) {
  const root = terminal.element!;
  const host = root.parentElement!;
  root.style.boxSizing = 'border-box';
  // xterm's absolute viewport covers the padding around the character grid.
  const viewport = root.querySelector<HTMLElement>('.xterm-viewport');
  if (viewport) viewport.style.backgroundColor = 'inherit';
  terminal.options.overviewRuler = { width: prefs.scrollbarWidth };
  if (!prefs.compatibilityMode) terminal.loadAddon(new ImageAddon({ iipSupport: false, enableSizeReports: false }));
  const removeGutter = prefs.gutter === 'off' ? undefined : attachGutter(terminal, prefs);
  const scrollWide = (event: WheelEvent) => {
    if (!event.shiftKey || !event.deltaY) return;
    event.preventDefault();
    event.stopPropagation();
    host.scrollLeft += event.deltaY;
  };
  if (!prefs.autoWrap) {
    host.style.overflowX = 'auto';
    host.addEventListener('wheel', scrollWide, { capture: true, passive: false });
  }
  // Grow in blocks rather than preallocating the maximum buffer for every tab.
  const grow = () => {
    const limit = terminal.options.scrollback!;
    if (terminal.buffer.normal.baseY >= limit - 100) terminal.options.scrollback = limit + historyBlock;
  };
  const history = prefs.unlimitedScrollback ? terminal.onLineFeed(grow) : undefined;
  return () => {
    history?.dispose();
    removeGutter?.();
    if (!prefs.autoWrap) {
      host.removeEventListener('wheel', scrollWide, true);
      host.style.removeProperty('overflow-x');
    }
  };
}
