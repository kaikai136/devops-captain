// M6.1 + M5.6c: Desktop — high-quality desktop with rich SVG icons, wallpaper, and wired context menus
// EX8.4: LumenOS v3 desktop icons — Fluent icons, white 12px labels with a
// text shadow, soft hover; the desktop runs under the floating dock.
// @see docs/phases/phase-6.md, docs/phases/phase-ex8.md

import { useCallback, useState, useRef, useEffect } from 'react';
import { useDesktopStore } from '../../store/window-store';
import { useAppStore } from '../../store/app-store';
import { usePreferencesStore, type DesktopIconSize, type DesktopSortBy } from '../../store/preferences-store';
import {
  DashboardIcon,
  FileExplorerIcon,
  TerminalIcon,
  ThisPCIcon,
  ServerAdminIcon,
  FleetIcon,
  RecycleBinIcon,
  FileIcon,
  AppIcon,
} from '../ui/FileIcon';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { AppWindow } from '@/components/ui/app-window';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Folder,
  File,
  RotateCw,
  LayoutGrid,
  SortAsc,
  Info,
  Check,
} from 'lucide-react';
import { Wallpaper } from './Wallpaper';
import { FierflyLogo } from '../../assets/logo';

import { createDirectory, writeFile } from '../../lib/api';
import { toast } from 'sonner';

interface DesktopIcon {
  id: string;
  appId: string;
  label: string;
  IconComponent: React.FC<{ size?: number }>;
  /** No drop shadow under the icon (user review: the AI / UI Agent squircles) */
  flat?: boolean;
}

const DESKTOP_ICONS: DesktopIcon[] = [
  {
    id: 'desktop-dashboard',
    appId: 'dashboard',
    label: 'Dashboard',
    IconComponent: DashboardIcon,
  },
  {
    id: 'desktop-files',
    appId: 'files',
    label: 'File Explorer',
    IconComponent: FileExplorerIcon,
  },
  {
    id: 'desktop-terminal',
    appId: 'terminal',
    label: 'Terminal',
    IconComponent: TerminalIcon,
  },
  {
    id: 'desktop-serveradmin',
    appId: 'serveradmin',
    label: 'Server Admin',
    IconComponent: ServerAdminIcon,
  },
  {
    id: 'desktop-recycle-bin',
    appId: 'recycle-bin',
    label: 'Recycle Bin',
    IconComponent: RecycleBinIcon,
  },
];

export function Desktop() {
  const openWindow = useDesktopStore(s => s.openWindow);
  const closeStartMenu = useDesktopStore(s => s.closeStartMenu);
  const activeServerId = useAppStore(s => s.activeServerId);
  const servers = useAppStore(s => s.servers);
  const activeServer = servers.find(s => s.id === activeServerId);
  const isConnected = activeServer?.state?.status === 'connected';

  // Desktop preferences
  const desktopIconSize = usePreferencesStore(s => s.desktopIconSize);
  const desktopSortBy = usePreferencesStore(s => s.desktopSortBy);
  const setDesktopIconSize = usePreferencesStore(s => s.setDesktopIconSize);
  const setDesktopSortBy = usePreferencesStore(s => s.setDesktopSortBy);

  // About dialog state
  const [aboutOpen, setAboutOpen] = useState(false);

  // New Folder / New File dialog state
  const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null);
  const [createName, setCreateName] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const createInputRef = useRef<HTMLInputElement>(null);

  // Focus textbox when the dialog opens
  useEffect(() => {
    if (creatingType) {
      setTimeout(() => createInputRef.current?.focus(), 50);
    }
  }, [creatingType]);

  const handleCreate = async () => {
    if (!createName.trim() || !activeServerId) return;
    setCreateBusy(true);
    setCreateError(null);

    const fullPath = `/${createName.trim()}`;

    try {
      if (creatingType === 'folder') {
        await createDirectory(activeServerId, fullPath);
      } else {
        await writeFile(activeServerId, fullPath, '');
      }
      setCreatingType(null);
      setCreateName('');
      // Open File Explorer so user can see the new item
      openWindow('files', activeServerId, 'File Explorer', 'files');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setCreateBusy(false);
    }
  };

  const closeCreateDialog = () => {
    setCreatingType(null);
    setCreateName('');
    setCreateError(null);
  };

  const handleDoubleClick = (icon: DesktopIcon) => {
    if (!activeServerId || !isConnected) return;
    if (icon.appId === 'recycle-bin') {
      // Open File Explorer navigated to the trash virtual folder
      openWindow('files', activeServerId, 'Recycle Bin', 'files', { initialPath: '__trash__' });
      return;
    }
    openWindow(icon.appId, activeServerId, icon.label, icon.appId);
  };

  // Desktop icon sizing
  const iconSizeMap: Record<DesktopIconSize, { box: string; icon: number; text: string }> = {
    small:  { box: 'w-[68px]', icon: 32, text: 'text-[11px] leading-[14px]' },
    medium: { box: 'w-[80px]', icon: 44, text: 'text-xs leading-4' },
    large:  { box: 'w-[92px]', icon: 52, text: 'text-xs leading-4' },
  };
  const iconStyle = iconSizeMap[desktopIconSize];

  // Sort desktop icons
  const sortedIcons = [...DESKTOP_ICONS].sort((a, b) => {
    if (desktopSortBy === 'name') return a.label.localeCompare(b.label);
    if (desktopSortBy === 'type') return a.appId.localeCompare(b.appId);
    return 0; // 'date' — keep original order
  });

  const handleRefresh = () => {
    void useAppStore.getState().fetchServers();
    toast.success('Desktop refreshed');
  };

  return (
    <>
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className="absolute inset-0 overflow-hidden select-none"
          onClick={() => closeStartMenu()}
        >
      {/* Wallpaper with branded watermark */}
      <Wallpaper />

      {/* Desktop Icons */}
      <div className="relative z-10 flex h-[calc(100%-96px)] flex-col flex-wrap content-start gap-1 p-3 pt-10">
        {sortedIcons.map(icon => (
          <button
            key={icon.id}
            className={`
              group flex flex-col items-center gap-1 px-1 pt-1.5 pb-1
              ${iconStyle.box} rounded-sm
              transition-colors duration-150
              hover:bg-dock-hover active:bg-accent-soft
              focus-visible:outline-none focus-visible:bg-accent-soft focus-visible:ring-1 focus-visible:ring-accent-glow
              ${!isConnected ? 'opacity-30 cursor-not-allowed' : 'cursor-default'}
            `}
            onDoubleClick={() => handleDoubleClick(icon)}
            disabled={!isConnected}
            title={isConnected ? icon.label : 'Connect to a server first'}
          >
            <div className={`${icon.flat ? '' : 'drop-shadow-[0_2px_3px_rgba(0,0,0,.3)] '}transition-transform duration-150 group-active:scale-95`}>
              <icon.IconComponent size={iconStyle.icon} />
            </div>
            <span className={`${iconStyle.text} line-clamp-2 max-w-full break-words text-center font-normal text-white [text-shadow:0_1px_2px_rgba(0,0,0,.75),0_0_1px_rgba(0,0,0,.6)]`}>
              {icon.label}
            </span>
          </button>
        ))}

        {/* "This PC" when no server connected */}
        {!isConnected && (
          <button
            className="group flex w-20 flex-col items-center gap-1 rounded-sm px-1 pt-1.5 pb-1 transition-colors duration-150 hover:bg-dock-hover"
            onDoubleClick={() => {
              const { startMenuOpen, toggleStartMenu } = useDesktopStore.getState();
              if (!startMenuOpen) toggleStartMenu();
            }}
            title="Open Start Menu to connect a server"
          >
            <div className="opacity-60 drop-shadow-[0_2px_3px_rgba(0,0,0,.3)]">
              <ThisPCIcon size={44} />
            </div>
            <span className="text-center text-xs leading-4 text-white/70 [text-shadow:0_1px_2px_rgba(0,0,0,.75)]">
              This PC
            </span>
          </button>
        )}
      </div>

      {/* Connect prompt when no server */}
      {!isConnected && (
        <div className="absolute inset-0 flex items-end justify-center pb-32 pointer-events-none">
          <div className="glass-heavy rounded-[28px] px-8 py-5 text-center">
            <p className="text-[15px] font-semibold">Connect a server to get started</p>
            <p className="mt-1 text-[13px] text-label-2">Use the launcher to manage servers</p>
          </div>
        </div>
      )}
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent>
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <LayoutGrid className="w-4 h-4 mr-2 opacity-60" />
            View
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem onClick={() => setDesktopIconSize('large')}>
              {desktopIconSize === 'large' && <Check className="w-3 h-3 mr-2" />}
              Large Icons
            </ContextMenuItem>
            <ContextMenuItem onClick={() => setDesktopIconSize('medium')}>
              {desktopIconSize === 'medium' && <Check className="w-3 h-3 mr-2" />}
              Medium Icons
            </ContextMenuItem>
            <ContextMenuItem onClick={() => setDesktopIconSize('small')}>
              {desktopIconSize === 'small' && <Check className="w-3 h-3 mr-2" />}
              Small Icons
            </ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <SortAsc className="w-4 h-4 mr-2 opacity-60" />
            Sort by
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem onClick={() => setDesktopSortBy('name')}>
              {desktopSortBy === 'name' && <Check className="w-3 h-3 mr-2" />}
              Name
            </ContextMenuItem>
            <ContextMenuItem onClick={() => setDesktopSortBy('type')}>
              {desktopSortBy === 'type' && <Check className="w-3 h-3 mr-2" />}
              Type
            </ContextMenuItem>
            <ContextMenuItem onClick={() => setDesktopSortBy('date')}>
              {desktopSortBy === 'date' && <Check className="w-3 h-3 mr-2" />}
              Date Modified
            </ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSeparator />

        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => { setCreatingType('folder'); setCreateName(''); setCreateError(null); }}
        >
          <FileIcon type="directory" size="sm" />
          New Folder
          <ContextMenuShortcut>⇧⌘N</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => { setCreatingType('file'); setCreateName(''); setCreateError(null); }}
        >
          <FileIcon type="file" size="sm" />
          New File
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem onClick={handleRefresh}>
          <RotateCw className="w-4 h-4 mr-2 opacity-60" />
          Refresh
          <ContextMenuShortcut>F5</ContextMenuShortcut>
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => activeServerId && openWindow('taskmanager', activeServerId, 'Task Manager', 'taskmanager')}
        >
          <AppIcon appId="taskmanager" size={17} />
          Task Manager
          <ContextMenuShortcut>⌃⇧Esc</ContextMenuShortcut>
        </ContextMenuItem>

        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => activeServerId && openWindow('docker', activeServerId, 'Docker', 'docker')}
        >
          <AppIcon appId="docker" size={17} />
          Docker
        </ContextMenuItem>

        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => activeServerId && openWindow('services', activeServerId, 'Services', 'services')}
        >
          <AppIcon appId="services" size={17} />
          Services
        </ContextMenuItem>

        <ContextMenuItem
          disabled={!isConnected}
          onClick={() => activeServerId && openWindow('serveradmin', activeServerId, 'Server Admin', 'serveradmin')}
        >
          <AppIcon appId="serveradmin" size={17} />
          Server Admin
        </ContextMenuItem>

        <ContextMenuItem onClick={() => openWindow('settings', '', 'Personalize', 'settings', { initialPage: 'wallpaper' })}>
          <AppIcon appId="settings" size={17} />
          Personalize
        </ContextMenuItem>

        <ContextMenuItem onClick={() => setAboutOpen(true)}>
          <Info className="w-4 h-4 mr-2 opacity-60" />
          About Fierfly
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>

    {/* New Folder / New File dialog */}
    <AppWindow
      open={creatingType !== null}
      onOpenChange={(open) => { if (!open) closeCreateDialog(); }}
      title={creatingType === 'folder' ? 'New Folder' : 'New File'}
      icon={creatingType === 'folder' ? Folder : File}
      size="xs"
      width={400}
      height={220}
    >
      <AppWindow.Body noPadding>
        <div className="px-4 pt-4 pb-2">
          <Input
            ref={createInputRef}
            placeholder={creatingType === 'folder' ? 'folder-name' : 'filename.txt'}
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
              if (e.key === 'Escape') closeCreateDialog();
            }}
            disabled={createBusy}
          />
          {createError && (
            <p className="text-sm text-destructive mt-2">{createError}</p>
          )}
        </div>
      </AppWindow.Body>
      <AppWindow.Footer className="justify-end gap-2 py-3 px-4">
        <Button variant="outline" size="sm" onClick={closeCreateDialog} disabled={createBusy}>
          Cancel
        </Button>
        <Button size="sm" onClick={handleCreate} disabled={!createName.trim() || createBusy}>
          {createBusy ? 'Creating…' : 'Create'}
        </Button>
      </AppWindow.Footer>
    </AppWindow>

    {/* About Fierfly dialog */}
    <AppWindow
      open={aboutOpen}
      onOpenChange={setAboutOpen}
      title="About Fierfly"
      icon={Info}
      size="xs"
      width={420}
      height={368}
    >
      <AppWindow.Body>
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <FierflyLogo size={64} />
          <div>
            <h3 className="text-lg font-semibold text-foreground">Fierfly</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Version 0.3.4</p>
          </div>
          <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
            A localhost web app that connects to Linux servers via SSH, runs commands,
            parses output using LLMs, and renders a visual desktop UI.
          </p>
          <div className="text-xs text-muted-foreground/60 space-y-0.5">
            <p>React 19 · Fastify 5 · xterm.js · ssh2 · Zod</p>
          </div>
        </div>
      </AppWindow.Body>
    </AppWindow>
    </>
  );
}
