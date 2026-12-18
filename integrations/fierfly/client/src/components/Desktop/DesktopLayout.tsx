// M2.X + M5.6e: Desktop Layout — Windows-like shell with global keyboard shortcuts
// @see docs/phases/phase-2.md

import { lazy, Suspense, useEffect } from 'react';
import { useAppStore } from '../../store/app-store';
import { useDesktopStore, useMaximizedRight, TOP_RESERVE, useDockInsets, type SnapZone } from '../../store/window-store';
import { initWindowSessionSync } from '../../store/window-session-sync';
import { initAppSessionBridge } from '../../store/app-session-bridge';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSessionShortcuts } from '../../hooks/useSessionShortcuts';
import { useAutoHibernate } from '../../hooks/useAutoHibernate';
import { useIdleGlance } from '../../hooks/useIdleGlance';
import { Desktop } from './Desktop';
import { Taskbar } from './Taskbar';
import { MenuBar } from './MenuBar';
import { usePreferencesStore } from '../../store/preferences-store';
import { displayBrightness } from '../../lib/display-level';
import { WindowManager } from './WindowManager';
import { CommandPalette } from './CommandPalette';
import { WelcomeDialog } from './WelcomeDialog';
import { NotificationCenter } from './NotificationCenter';
import { SessionSwitcher } from './SessionSwitcher';
import { WakeConfirmDialog } from './WakeConfirmDialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';

const HomeHub = lazy(() => import('../HomeHub/HomeHub').then(module => ({ default: module.HomeHub })));
const StartMenu = lazy(() => import('./StartMenu').then(module => ({ default: module.StartMenu })));

function DesktopPanels() {
  const homeHubOpen = useDesktopStore(s => s.homeHubOpen);
  const startMenuOpen = useDesktopStore(s => s.startMenuOpen);
  return <Suspense fallback={null}>
    {homeHubOpen && <HomeHub />}
    {startMenuOpen && <StartMenu />}
  </Suspense>;
}

// ── Snap Preview Overlay ────────────────────────────────

// ── EX8.15: Display level + night light (Home hub → Display) ──
// Layers over everything, so the hub changes too while its slider is dragged.

function DisplayFilter() {
  const level = usePreferencesStore((s) => s.displayLevel);
  const night = usePreferencesStore((s) => s.nightLight);
  const b = displayBrightness(level);
  return (
    <>
      {night && (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-[10080] mix-blend-multiply" style={{ background: 'rgba(255,164,82,.24)' }} />
      )}
      {level !== 50 && (
        <div
          aria-hidden
          data-testid="display-level"
          className="pointer-events-none fixed inset-0 z-[10081]"
          style={{ backdropFilter: `brightness(${b.toFixed(3)})`, WebkitBackdropFilter: `brightness(${b.toFixed(3)})` }}
        />
      )}
    </>
  );
}

function SnapPreview({ zone }: { zone: SnapZone }) {
  const { bottom: taskbarH, right } = useDockInsets();
  const maximizedRight = useMaximizedRight();
  if (!zone) return null;

  const top = TOP_RESERVE;
  const half = `calc(50% - ${(taskbarH + top) / 2}px)`;
  const halfW = `calc(50% - ${right / 2}px)`;
  const style: React.CSSProperties = (() => {
    switch (zone) {
      case 'maximize': // EX8.31: the dock makes way
        return { top, left: 0, right: maximizedRight, bottom: 0 };
      case 'left':
        return { top, left: 0, width: halfW, bottom: taskbarH };
      case 'right':
        return { top, right, width: halfW, bottom: taskbarH };
      case 'top-left':
        return { top, left: 0, width: halfW, height: half };
      case 'top-right':
        return { top, right, width: halfW, height: half };
      case 'bottom-left':
        return { bottom: taskbarH, left: 0, width: halfW, height: half };
      case 'bottom-right':
        return { bottom: taskbarH, right, width: halfW, height: half };
      default:
        return {};
    }
  })();

  return (
    <div
      className="fixed z-[9999] pointer-events-none m-2 rounded-[24px] border-2 border-accent-solid/45 bg-accent-soft backdrop-blur-sm transition-all duration-150 ease-out"
      style={style}
    />
  );
}

export function DesktopLayout() {
  const fetchServers = useAppStore(s => s.fetchServers);
  const snapPreview = useDesktopStore(s => s.snapPreview);

  // The integrated entry already fetched inventory before opening the desktop.
  useEffect(() => {
    const state = useAppStore.getState();
    if (!state.servers.length && !state.loadingServers) void fetchServers();
  }, [fetchServers]);

  // EX6-A.7: Wire window↔session sync once
  useEffect(() => {
    initWindowSessionSync();
  }, []);

  // EX6-B (bridge): Sync legacy app-store ↔ sessions-store
  useEffect(() => {
    initAppSessionBridge();
  }, []);

  // Global keyboard shortcuts (Alt+F4, Ctrl+Space, Ctrl+Tab, Ctrl+`, Ctrl+Shift+Esc)
  useKeyboardShortcuts();

  // EX6-B.4: Session-switching shortcuts (Cmd+1..9, Cmd+Tab, Cmd+Shift+H)
  useSessionShortcuts();

  // EX6-D.5: Auto-hibernate inactive background sessions when configured
  useAutoHibernate();
  useIdleGlance(); // EX8.17: Home hub as the idle privacy screen

  return (
    <TooltipProvider delayDuration={400}>
      <div className="relative w-screen h-screen overflow-hidden bg-background text-foreground select-none">
        {/* EX6-B.1: Session Switcher hover bar (renders only when desktop is active) */}
        <SessionSwitcher />

        {/* Desktop — wallpaper + icons */}
        <Desktop />

        {/* Windows — rendered above desktop */}
        <WindowManager />

        {/* Start Menu — pops up above taskbar */}
        <DesktopPanels />

        {/* EX8.11: top menu bar — tray glyphs, date and time */}
        <MenuBar />

        {/* Taskbar — bottom bar */}
        <Taskbar />

        {/* EX8.10: HomeHub smart-home overlay (dock Home button) — above the dock */}

        {/* EX8.15: brightness / night light layers */}
        <DisplayFilter />

        {/* Snap zone preview */}
        <SnapPreview zone={snapPreview} />

        {/* Notification Center — system tray panel */}
        <NotificationCenter />

        {/* Command Palette — Ctrl+K */}
        <CommandPalette />

        {/* First-run onboarding */}
        <WelcomeDialog />

        {/* Toast notifications */}
        <Toaster />

        {/* EX6-D.1: Wake confirmation prompt for locked sessions */}
        <WakeConfirmDialog />
      </div>
    </TooltipProvider>
  );
}
