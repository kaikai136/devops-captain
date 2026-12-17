import { computed, ref } from 'vue';

import type { DesktopApp } from '../utils/apps';
export type { DesktopApp } from '../utils/apps';
export interface DesktopBounds { width: number; height: number }
export interface DesktopRect extends DesktopBounds { x: number; y: number }
export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export interface DesktopWindow extends DesktopRect {
  id: number;
  app: DesktopApp;
  title: string;
  minimized: boolean;
  maximized: boolean;
  snapped: 'left' | 'right' | null;
  containerId?: string;
}

export function fitDesktopRect(rect: DesktopRect, bounds: DesktopBounds): DesktopRect {
  const width = Math.min(Math.max(360, rect.width), Math.max(0, bounds.width));
  const height = Math.min(Math.max(240, rect.height), Math.max(0, bounds.height));
  return { width, height, x: Math.max(0, Math.min(rect.x, bounds.width - width)), y: Math.max(0, Math.min(rect.y, bounds.height - height)) };
}

export function desktopWindowRect(item: DesktopWindow, bounds: DesktopBounds): DesktopRect {
  if (item.maximized) return { x: 0, y: 0, ...bounds };
  if (item.snapped) {
    const half = Math.floor(bounds.width / 2);
    return { x: item.snapped === 'left' ? 0 : half, y: 0, width: item.snapped === 'left' ? half : bounds.width - half, height: bounds.height };
  }
  return { x: item.x, y: item.y, width: item.width, height: item.height };
}
export function resizeDesktopRect(rect: DesktopRect, edge: ResizeEdge, dx: number, dy: number, bounds: DesktopBounds): DesktopRect {
  let { x, y, width, height } = fitDesktopRect(rect, bounds);
  const right = x + width; const bottom = y + height;
  const minWidth = Math.min(360, bounds.width); const minHeight = Math.min(240, bounds.height);
  if (edge.includes('w')) { x = Math.max(0, Math.min(x + dx, right - minWidth)); width = right - x; }
  if (edge.includes('e')) width = Math.max(minWidth, Math.min(width + dx, bounds.width - x));
  if (edge.includes('n')) { y = Math.max(0, Math.min(y + dy, bottom - minHeight)); height = bottom - y; }
  if (edge.includes('s')) height = Math.max(minHeight, Math.min(height + dy, bounds.height - y));
  return { x, y, width, height };
}

export function useDesktopWindows() {
  const windows = ref<DesktopWindow[]>([]);
  const order = ref<number[]>([]);
  const hiddenForDesktop = ref<number[]>([]);
  let sequence = 0;
  const activeId = computed(() => [...order.value].reverse().find(id => windows.value.some(item => item.id === id && !item.minimized)) ?? null);
  function focus(id: number) {
    const item = windows.value.find(item => item.id === id);
    if (!item) return;
    hiddenForDesktop.value = [];
    item.minimized = false;
    order.value = [...order.value.filter(value => value !== id), id];
  }
  function open(app: DesktopApp, title: string, bounds: DesktopBounds, containerId?: string) {
    const existing = windows.value.find(item => item.app === app);
    if (existing && app !== 'terminal') { focus(existing.id); return existing; }
    const offset = (windows.value.length % 6) * 26;
    const rect = fitDesktopRect({ x: 100 + offset, y: 40 + offset, width: Math.min(1000, bounds.width * 0.8), height: Math.min(680, bounds.height * 0.86) }, bounds);
    const id = ++sequence;
    const item: DesktopWindow = { id, app, title: app === 'terminal' ? `${title} #${id}` : title, ...rect, minimized: false, maximized: bounds.width < 640, snapped: null, containerId };
    windows.value.push(item);
    focus(item.id);
    return windows.value[windows.value.length - 1];
  }
  function close(id: number) {
    windows.value = windows.value.filter(item => item.id !== id);
    order.value = order.value.filter(value => value !== id);
    hiddenForDesktop.value = hiddenForDesktop.value.filter(value => value !== id);
  }
  function toggleTask(id: number) {
    const item = windows.value.find(item => item.id === id);
    if (!item) return;
    if (activeId.value === id) item.minimized = true;
    else focus(id);
  }
  function fit(bounds: DesktopBounds) {
    windows.value.forEach(item => Object.assign(item, fitDesktopRect(item, bounds)));
  }
  function maximize(item: DesktopWindow) { item.maximized = !item.maximized; item.snapped = null; focus(item.id); }
  function snap(item: DesktopWindow, side: 'left' | 'right' | null) { item.snapped = side; item.maximized = false; focus(item.id); }
  function showDesktop() {
    if (hiddenForDesktop.value.length) {
      windows.value.forEach(item => { if (hiddenForDesktop.value.includes(item.id)) item.minimized = false; });
      hiddenForDesktop.value = [];
    } else {
      hiddenForDesktop.value = windows.value.filter(item => !item.minimized).map(item => item.id);
      windows.value.forEach(item => { item.minimized = true; });
    }
  }
  function cascade(bounds: DesktopBounds) {
    hiddenForDesktop.value = [];
    windows.value.forEach((item, index) => {
      item.minimized = false; item.maximized = false; item.snapped = null;
      Object.assign(item, fitDesktopRect({ x: 28 + index % 6 * 30, y: 20 + index % 6 * 30, width: bounds.width * 0.78, height: bounds.height * 0.82 }, bounds));
    });
  }
  function cycle() {
    const ids = order.value.filter(id => windows.value.some(item => item.id === id && !item.minimized));
    if (ids.length > 1) focus(ids[0]);
  }
  function tile(bounds: DesktopBounds) {
    const visible = windows.value.filter(item => !item.minimized);
    if (!visible.length) return;
    hiddenForDesktop.value = [];
    const columns = Math.max(1, Math.ceil(Math.sqrt(visible.length * bounds.width / Math.max(1, bounds.height))));
    const count = Math.min(columns, visible.length);
    const rows = Math.ceil(visible.length / count);
    visible.forEach((item, index) => {
      item.maximized = false; item.snapped = null;
      const x = Math.floor(index % count * bounds.width / count);
      const y = Math.floor(Math.floor(index / count) * bounds.height / rows);
      Object.assign(item, { x, y, width: Math.floor((index % count + 1) * bounds.width / count) - x, height: Math.floor((Math.floor(index / count) + 1) * bounds.height / rows) - y });
    });
  }
  return { windows, order, activeId, open, close, focus, toggleTask, fit, showDesktop, maximize, snap, cascade, cycle, tile };
}
