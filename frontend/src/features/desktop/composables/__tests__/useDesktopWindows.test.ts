import { describe, expect, it } from 'vitest';
import { desktopWindowRect, fitDesktopRect, resizeDesktopRect, useDesktopWindows } from '../useDesktopWindows';

const bounds = { width: 1200, height: 700 };
describe('desktop window lifecycle', () => {
  it('tiles visible windows without overlap and leaves minimized windows alone', () => {
    const desktop = useDesktopWindows();
    for (let i = 0; i < 5; i++) desktop.open('terminal', 'Terminal', bounds);
    const hidden = desktop.windows.value[0]; hidden.minimized = true;
    const before = { ...hidden };
    desktop.tile(bounds);
    expect(hidden).toEqual(before);
    const visible = desktop.windows.value.filter(item => !item.minimized);
    for (const a of visible) {
      expect(a.x + a.width).toBeLessThanOrEqual(bounds.width);
      expect(a.y + a.height).toBeLessThanOrEqual(bounds.height);
      for (const b of visible.filter(item => item.id !== a.id)) {
        expect(a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height).toBe(true);
      }
    }
  });
  it('restores only windows hidden by show desktop', () => {
    const desktop = useDesktopWindows();
    const one = desktop.open('terminal', 'Terminal', bounds);
    const two = desktop.open('files', 'Files', bounds);
    one.minimized = true;
    desktop.showDesktop();
    expect(two.minimized).toBe(true);
    desktop.showDesktop();
    expect(two.minimized).toBe(false);
    expect(one.minimized).toBe(true);
  });
  it('snaps without losing the normal rectangle and fits resized desktops', () => {
    const desktop = useDesktopWindows();
    const item = desktop.open('files', 'Files', bounds);
    const initial = desktopWindowRect(item, bounds);
    desktop.snap(item, 'right');
    expect(desktopWindowRect(item, { width: 1001, height: 600 })).toEqual({ x: 500, y: 0, width: 501, height: 600 });
    desktop.snap(item, null);
    expect(desktopWindowRect(item, bounds)).toEqual(initial);
    desktop.maximize(item);
    expect(desktopWindowRect(item, bounds)).toEqual({ x: 0, y: 0, ...bounds });
    desktop.maximize(item);
    expect(desktopWindowRect(item, bounds)).toEqual(initial);
  });
  it('resizes from the northwest while keeping the opposite corner fixed', () => {
    const rect = { x: 100, y: 80, width: 600, height: 400 };
    const resized = resizeDesktopRect(rect, 'nw', 900, -900, bounds);
    expect(resized).toEqual({ x: 340, y: 0, width: 360, height: 480 });
    expect(resizeDesktopRect(rect, 'se', 900, 900, bounds)).toEqual({ x: 100, y: 80, width: 1100, height: 620 });
  });
  it('keeps container terminals independent and uniquely titled', () => {
    const desktop = useDesktopWindows();
    const one = desktop.open('terminal', 'Container', bounds, 'aaa');
    const two = desktop.open('terminal', 'Container', bounds, 'bbb');
    expect(one.title).not.toBe(two.title);
    expect(one.containerId).toBe('aaa');
    expect(two.containerId).toBe('bbb');
    desktop.cycle();
    expect(desktop.activeId.value).toBe(one.id);
  });
  it('opens independent terminals and restores singleton apps without losing state', () => {
    const desktop = useDesktopWindows();
    const first = desktop.open('terminal', 'Terminal', bounds);
    const second = desktop.open('terminal', 'Terminal', bounds);
    expect(second.id).not.toBe(first.id);
    const files = desktop.open('files', 'Files', bounds);
    files.x = 70;
    files.minimized = true;
    const reopened = desktop.open('files', 'Files', bounds);
    expect(reopened).toBe(files);
    expect(reopened.x).toBe(70);
    expect(reopened.minimized).toBe(false);
    expect(desktop.windows.value).toHaveLength(3);
  });

  it('taskbar minimizes the focused window and restores it above other windows', () => {
    const desktop = useDesktopWindows();
    const first = desktop.open('terminal', 'First', bounds);
    const second = desktop.open('monitor', 'Monitor', bounds);
    desktop.toggleTask(second.id);
    expect(second.minimized).toBe(true);
    expect(desktop.activeId.value).toBe(first.id);
    desktop.toggleTask(second.id);
    expect(desktop.activeId.value).toBe(second.id);
    expect(second.minimized).toBe(false);
    desktop.close(second.id);
    expect(desktop.activeId.value).toBe(first.id);
    expect(desktop.order.value).toEqual([first.id]);
  });

  it('keeps windows mounted when showing the desktop and preserves maximize state', () => {
    const desktop = useDesktopWindows();
    const item = desktop.open('terminal', 'Terminal', bounds);
    item.maximized = true;
    desktop.showDesktop();
    expect(desktop.windows.value).toHaveLength(1);
    expect(desktop.activeId.value).toBeNull();
    desktop.focus(item.id);
    expect(item.maximized).toBe(true);
    expect(item.minimized).toBe(false);
  });

  it('keeps moved and resized windows inside small viewports', () => {
    expect(fitDesktopRect({ x: -50, y: 900, width: 1000, height: 800 }, { width: 320, height: 400 })).toEqual({ x: 0, y: 0, width: 320, height: 400 });
    const desktop = useDesktopWindows();
    const item = desktop.open('files', 'Files', bounds);
    desktop.fit({ width: 400, height: 300 });
    expect(item.x + item.width).toBeLessThanOrEqual(400);
    expect(item.y + item.height).toBeLessThanOrEqual(300);
    const mobile = desktop.open('terminal', 'Terminal', { width: 320, height: 400 });
    expect(mobile.maximized).toBe(true);
  });
});
