// M9.5 + EX1.9: Command Palette — Ctrl+K searchable launcher with Dynamic UI generation
// EX8.4: LumenOS v3 — glass-heavy 30px panel, Fluent app icons; also opened by
// the dock's Search button via the `palette:toggle` event.
// @see docs/phases/phase-9.md, docs/phases/phase-ex1.md, docs/phases/phase-ex8.md

import { useCallback, useEffect, useState } from 'react';
import {
  Terminal, Settings, Moon, Sun, Monitor, Keyboard, Image, Paintbrush, Bell, Info, LayoutGrid } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAppStore } from '../../store/app-store';
import { useDesktopStore } from '../../store/window-store';
import { useThemeStore } from '../../store/theme-store';
import { APPS } from '../../lib/apps';
import { AppIcon } from '@/components/ui/FileIcon';
import { eventBus } from '../../lib/event-bus';

// ── Command Palette Component ───────────────────────────

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const openWindow = useDesktopStore(s => s.openWindow);
  const activeServerId = useAppStore(s => s.activeServerId);
  const servers = useAppStore(s => s.servers);
  const theme = useThemeStore(s => s.theme);
  const setTheme = useThemeStore(s => s.setTheme);
  const toggleStartMenu = useDesktopStore(s => s.toggleStartMenu);

  // Ctrl+K to toggle
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    // EX8.4: the dock's Search button
    const off = eventBus.on('palette:toggle', () => setOpen(prev => !prev));
    return () => {
      window.removeEventListener('keydown', handler);
      off();
    };
  }, []);

  // Opens a desktop window. (It used to call the legacy tab store's openTab,
  // which windows replaced, so picking an app did nothing.)
  const launchApp = useCallback((appId: string, meta?: Record<string, string>) => {
    if (!activeServerId) return;
    const app = APPS.find(a => a.id === appId);
    if (app) {
      openWindow(app.id, activeServerId, app.name, app.id, meta);
    }
    setOpen(false);
  }, [activeServerId, openWindow]);

  const runAction = useCallback((action: () => void) => {
    action();
    setOpen(false);
  }, []);

  const hasServer = !!activeServerId && servers.length > 0;

  return (
  <>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass-heavy top-[18%] max-w-[640px] translate-y-0 overflow-hidden rounded-[30px] p-0 [&>button:last-child]:hidden">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command>
          <CommandInput
            placeholder="Search apps and actions…"
          />
          <CommandList className="max-h-[360px]">
            <CommandEmpty>No results found.</CommandEmpty>

            {/* ── Apps ── */}
            {hasServer && (
              <CommandGroup heading="Apps">
                {APPS.map(app => (
                  <CommandItem
                    key={app.id}
                    value={`app-${app.id}-${app.name}`}
                    onSelect={() => launchApp(app.id)}
                  >
                    <AppIcon appId={app.id} size={20} />
                    <span className="shrink-0 font-semibold">{app.name}</span>
                    <span className="ml-auto truncate pl-4 text-xs text-label-3">{app.description}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            <CommandSeparator />

            {/* ── Quick Actions ── */}
            <CommandGroup heading="Actions">
              <CommandItem
                value="action-toggle-start-menu"
                onSelect={() => runAction(toggleStartMenu)}
              >
                <LayoutGrid size={16} />
                <span>Toggle Launcher</span>
                <CommandShortcut>Ctrl+Space</CommandShortcut>
              </CommandItem>

              <CommandItem
                value="action-theme-light"
                onSelect={() => runAction(() => setTheme('light'))}
              >
                <Sun size={16} />
                <span>Switch to Light Theme</span>
                {theme === 'light' && <CommandShortcut>Active</CommandShortcut>}
              </CommandItem>

              <CommandItem
                value="action-theme-dark"
                onSelect={() => runAction(() => setTheme('dark'))}
              >
                <Moon size={16} />
                <span>Switch to Dark Theme</span>
                {theme === 'dark' && <CommandShortcut>Active</CommandShortcut>}
              </CommandItem>

              <CommandItem
                value="action-theme-system"
                onSelect={() => runAction(() => setTheme('auto'))}
              >
                <Monitor size={16} />
                <span>Switch to System Theme</span>
                {theme === 'auto' && <CommandShortcut>Active</CommandShortcut>}
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            {/* ── Settings Pages ── */}
            {hasServer && (
              <CommandGroup heading="Settings">
                {[
                  { label: 'General Settings', icon: <Settings size={16} />, page: 'general' },
                  { label: 'Appearance', icon: <Paintbrush size={16} />, page: 'appearance' },
                  { label: 'Wallpaper', icon: <Image size={16} />, page: 'wallpaper' },
                  { label: 'Terminal Settings', icon: <Terminal size={16} />, page: 'terminal' },
                  { label: 'Keyboard Shortcuts', icon: <Keyboard size={16} />, page: 'keyboard' },
                  { label: 'Notifications', icon: <Bell size={16} />, page: 'notifications' },
                  { label: 'About', icon: <Info size={16} />, page: 'about' },
                ].map(item => (
                  <CommandItem
                    key={item.page}
                    value={`settings-${item.page}-${item.label}`}
                    onSelect={() => {
                      launchApp('settings', { initialPage: item.page });
                    }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>

  </>
  );
}
