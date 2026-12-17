<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import AppIcon from '@shared/components/AppIcon.vue';
import { AUTH_EXPIRED_EVENT, ApiUnauthorizedError } from '../../../api';
import type { TerminalHost } from '@features/terminal/types';
import { getSimpleTerminalProtocol } from '@features/terminal/utils/simpleHostTerminal';
import { checkDesktopAccess, DesktopAccessError, loadDesktopHost } from '../utils/session';
import { useDesktopWindows, type DesktopApp, type DesktopWindow as WindowState } from '../composables/useDesktopWindows';
import DesktopWindow from './DesktopWindow.vue';
import type DesktopFilesComponent from './DesktopFiles.vue';
import { desktopAppsForHost } from '../utils/apps';
import { useDesktopPreferences } from '../composables/useDesktopPreferences';

const DesktopFiles = defineAsyncComponent(() => import('./DesktopFiles.vue'));
const DesktopFileTools = defineAsyncComponent(() => import('./DesktopFileTools.vue'));
const DesktopSystem = defineAsyncComponent(() => import('./DesktopSystem.vue'));
const DesktopAccountTool = defineAsyncComponent(() => import('./DesktopAccountTool.vue'));
const DesktopMonitor = defineAsyncComponent(() => import('./DesktopMonitor.vue'));
const DesktopDocker = defineAsyncComponent(() => import('./DesktopDocker.vue'));
const DesktopSystemTasks = defineAsyncComponent(() => import('./DesktopSystemTasks.vue'));
const DesktopSettings = defineAsyncComponent(() => import('./DesktopSettings.vue'));
const DesktopHelp = defineAsyncComponent(() => import('./DesktopHelp.vue'));
const { preferences, togglePin, reset: resetPreferences } = useDesktopPreferences();
const dockerPanels = ref<Array<{ busy: boolean }>>([]);
const systemPanels = ref<Array<{ busy: boolean }>>([]);
const managementPanels = ref<Array<{ busy: boolean }>>([]);
const fileToolPaths = ref<string[]>([]);
const fileToolDirectory = ref('~');
const fileOpenRequest = ref<{ path: string; directory: boolean; sequence: number }>();
const pageVisible = ref(true);
const host = ref<TerminalHost | null>(null);
const error = ref('');
const loading = ref(true);
const stage = ref<HTMLElement | null>(null);
const files = ref<InstanceType<typeof DesktopFilesComponent>[]>([]);
const bounds = reactive({ width: 0, height: 0 });
const { windows, order, activeId, open, close, focus, toggleTask, fit, showDesktop, maximize, snap, cascade, cycle, tile } = useDesktopWindows();
const now = ref(new Date());
const launcherOpen = ref(false);
const fullscreen = ref(false);
const fullscreenError = ref('');
const appSearch = ref('');
const appSearchInput = ref<HTMLInputElement | null>(null);
const appCategory = ref('全部');
const menu = ref<{ x: number; y: number; windowId: number | null; appId: DesktopApp | null } | null>(null);
const menuWindow = computed(() => windows.value.find(item => item.id === menu.value?.windowId));
const isRdp = computed(() => host.value && getSimpleTerminalProtocol(host.value) === 'rdp');
const apps = computed(() => desktopAppsForHost(Boolean(isRdp.value)));
const pinnedApps = computed(() => preferences.value.pinnedApps.flatMap(id => apps.value.filter(app => app.id === id)));
const shortcutGroups = computed(() => preferences.value.groupIcons
  ? ['主机管理', '桌面工具'].map(label => ({ label, apps: pinnedApps.value.filter(app => app.category === label) })).filter(group => group.apps.length)
  : [{ label: '', apps: pinnedApps.value }]);
const idleDockApps = computed(() => pinnedApps.value.filter(app => !windows.value.some(item => item.app === app.id)));
const filteredApps = computed(() => apps.value.filter(app => `${app.label} ${app.description}`.toLowerCase().includes(appSearch.value.trim().toLowerCase()) && (appCategory.value === '全部' || app.category === appCategory.value)));
let observer: ResizeObserver | null = null;
let clockTimer: ReturnType<typeof setInterval> | undefined;
let authTimer: ReturnType<typeof setInterval> | undefined;
let disposed = false;
let authChecking = false;

function launch(app: DesktopApp) {
  const definition = apps.value.find(item => item.id === app);
  if (!host.value || !definition || definition.disabled) return;
  open(app, `${definition.label} · ${host.value.name}`, bounds);
  launcherOpen.value = false;
  menu.value = null;
}
function openContainer(id: string, name: string) {
  if (host.value) open('terminal', `容器 ${name} · ${host.value.name}`, bounds, id);
}
function openFileTools(paths: string[], directory: string) {
  fileToolPaths.value = paths; fileToolDirectory.value = directory;
  launch('fileTools');
}
function openFileResult(entry: { path: string; directory: boolean }) {
  fileOpenRequest.value = { ...entry, sequence: (fileOpenRequest.value?.sequence || 0) + 1 };
  launch('files');
}
function terminalUrl(item: WindowState) {
  const query = new URLSearchParams({ host: String(host.value?.id) });
  if (item.containerId) query.set('container', item.containerId);
  return `/host-terminal.html?${query}`;
}
function showMenu(event: MouseEvent, windowId: number | null = null, appId: DesktopApp | null = null) {
  if (!host.value) return;
  launcherOpen.value = false;
  menu.value = { x: Math.max(8, Math.min(event.clientX, window.innerWidth - 220)), y: Math.max(8, Math.min(event.clientY, window.innerHeight - 310)), windowId, appId };
}
function dismissMenus(event: PointerEvent) {
  const target = event.target as Element;
  if (!target.closest('.desktop-context-menu')) menu.value = null;
  if (!target.closest('.desktop-launcher, .desktop-start')) launcherOpen.value = false;
}
function toggleLauncher() {
  launcherOpen.value = !launcherOpen.value; menu.value = null;
  if (launcherOpen.value) void nextTick(() => appSearchInput.value?.focus());
}
function visibilityChanged() { pageVisible.value = !document.hidden; if (pageVisible.value) void recheckAccess(); }
function closeWindow(item: WindowState) {
  if (['fileTools', 'trash', 'system', 'storage', 'applicationMarket', 'profile', 'loginLogs', 'operationLogs'].includes(item.app) && managementPanels.value.some(panel => panel.busy)) {
    window.alert('主机操作正在进行，请完成后再关闭窗口。'); return;
  }
  if ((item.app === 'docker' && dockerPanels.value.some(panel => panel.busy)) || (['processes', 'services'].includes(item.app) && systemPanels.value.some(panel => panel.busy))) {
    window.alert('操作正在进行，请完成后再关闭窗口。'); return;
  }
  if (item.app === 'files' && files.value.some(panel => !panel.canClose())) return;
  if (item.app === 'terminal' && !window.confirm('关闭窗口将断开此会话，确定关闭吗？')) return;
  close(item.id);
  menu.value = null;
}
function expire(message = '登录已失效，请返回主页面重新登录。') {
  host.value = null;
  windows.value = [];
  order.value = [];
  error.value = message;
}
function onExpired() { expire(); }
function handleUnauthorized(reason: unknown) {
  if (!(reason instanceof ApiUnauthorizedError)) return false;
  expire();
  return true;
}
async function bootstrap() {
  loading.value = true;
  error.value = '';
  try {
    const target = await loadDesktopHost(window.location.search);
    if (!disposed) { host.value = target; document.title = `${target.name} · 主机桌面`; }
  } catch (reason) { if (!disposed) error.value = reason instanceof Error ? reason.message : '桌面加载失败'; }
  finally { if (!disposed) loading.value = false; }
}
async function recheckAccess() {
  if (!host.value || authChecking) return;
  authChecking = true;
  try { await checkDesktopAccess(); }
  catch (reason) {
    if (!disposed && (reason instanceof ApiUnauthorizedError || reason instanceof DesktopAccessError)) expire(reason.message);
  } finally { authChecking = false; }
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (windows.value.some(item => item.app === 'terminal') || [...files.value, ...dockerPanels.value, ...systemPanels.value, ...managementPanels.value].some(panel => panel.busy)) { event.preventDefault(); event.returnValue = ''; }
}
function focusEmbeddedWindow() {
  const element = document.activeElement;
  if (element instanceof HTMLIFrameElement && element.dataset.windowId) focus(Number(element.dataset.windowId));
}
function updateFullscreen() { fullscreen.value = Boolean(document.fullscreenElement); }
async function toggleFullscreen() {
  fullscreenError.value = '';
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { fullscreenError.value = '浏览器未允许全屏，可使用浏览器的全屏功能。'; }
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape') { launcherOpen.value = false; menu.value = null; }
  if (!host.value || !event.ctrlKey || !event.altKey || event.metaKey || event.repeat) return;
  const key = event.key.toLowerCase();
  if (!['t', 'f', 'm', 'd', 'w'].includes(key)) return;
  event.preventDefault();
  if (key === 'd') showDesktop();
  else if (key === 'w') cycle();
  else launch(({ t: 'terminal', f: 'files', m: 'monitor' } as const)[key as 't' | 'f' | 'm']);
}
onMounted(() => {
  observer = new ResizeObserver(() => {
    bounds.width = stage.value?.clientWidth ?? 0;
    bounds.height = stage.value?.clientHeight ?? 0;
    fit(bounds);
  });
  if (stage.value) observer.observe(stage.value);
  clockTimer = setInterval(() => { now.value = new Date(); }, 1000);
  authTimer = setInterval(recheckAccess, 60000);
  window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
  window.addEventListener('beforeunload', beforeUnload);
  window.addEventListener('blur', focusEmbeddedWindow);
  window.addEventListener('focus', recheckAccess);
  window.addEventListener('keydown', keydown);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('visibilitychange', visibilityChanged);
  pageVisible.value = !document.hidden;
  void bootstrap();
});
onBeforeUnmount(() => {
  disposed = true;
  observer?.disconnect();
  clearInterval(clockTimer);
  clearInterval(authTimer);
  window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  window.removeEventListener('beforeunload', beforeUnload);
  window.removeEventListener('blur', focusEmbeddedWindow);
  window.removeEventListener('focus', recheckAccess);
  window.removeEventListener('keydown', keydown);
  document.removeEventListener('fullscreenchange', updateFullscreen);
  document.removeEventListener('visibilitychange', visibilityChanged);
});
</script>

<template>
  <main class="host-desktop" :style="preferences.customWallpaper ? { backgroundImage: `url(${preferences.customWallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}" :class="[`wallpaper-${preferences.wallpaper}`, { 'desktop-dark': preferences.theme === 'dark', 'desktop-compact': preferences.compactIcons, 'desktop-immersive': preferences.immersiveDock }]" @pointerdown="dismissMenus">
    <div ref="stage" class="desktop-stage" @click.self="launcherOpen = false" @contextmenu.self.prevent="showMenu($event)">
      <div v-if="fullscreenError" class="desktop-notice" role="status">{{ fullscreenError }}<button aria-label="关闭提示" @click="fullscreenError = ''"><AppIcon name="x" :size="14" /></button></div>
      <div v-if="loading || !host" class="desktop-loading" role="status"><AppIcon :name="error ? 'alert' : 'monitor'" :size="40" /><h1>{{ loading ? '正在打开主机桌面' : '暂时无法打开桌面' }}</h1><p v-if="error">{{ error }}</p><div v-if="!loading"><button @click="bootstrap">重新加载</button><a href="/">返回主页面</a></div></div>
      <template v-else>
        <nav class="desktop-shortcuts" aria-label="桌面应用"><template v-for="group in shortcutGroups" :key="group.label"><strong v-if="group.label" class="desktop-shortcut-heading">{{ group.label }}</strong><button v-for="app in group.apps" :key="app.id" :disabled="app.disabled" :title="app.disabled ? '此应用需要 Linux SSH 主机' : app.description" @click="preferences.clickMode === 'single' || $event.detail === 0 ? launch(app.id) : undefined" @dblclick="preferences.clickMode === 'double' && launch(app.id)" @contextmenu.prevent.stop="showMenu($event, null, app.id)"><span class="desktop-app-icon" :class="[app.color, `app-icon-${app.id}`]"><AppIcon :name="app.icon" :size="27" /></span><span>{{ app.label }}</span></button></template></nav>
        <aside class="desktop-host-widget" aria-label="当前主机">
          <span class="desktop-host-widget-brand">DEVOPS CAPTAIN</span>
          <button class="desktop-host-identity" title="查看主机信息" @click="launch('info')"><AppIcon name="server" :size="16" /><strong>{{ host.name }}</strong><span>{{ isRdp ? 'RDP' : 'SSH' }}</span></button>
          <span class="desktop-host-address">{{ host.privateIp || host.publicIp }}</span>
        </aside>
        <DesktopWindow v-for="item in windows" :key="item.id" :window="item" :bounds="bounds" :active="activeId === item.id" :layer="order.indexOf(item.id)" @focus="focus(item.id)" @close="closeWindow(item)" @minimize="item.minimized = true" @maximize="maximize(item)" @snap="snap(item, $event)" @menu="showMenu($event, item.id)" @rect="Object.assign(item, $event)">
          <template v-if="item.app === 'terminal'"><iframe class="desktop-terminal" :src="terminalUrl(item)" :title="item.title" :data-window-id="item.id" allow="clipboard-read; clipboard-write; fullscreen" /><button v-if="activeId !== item.id" class="desktop-iframe-focus" :aria-label="`激活 ${item.title}`" @click="focus(item.id)" /></template>
          <DesktopFiles v-else-if="item.app === 'files'" ref="files" :host="host" :visible="!item.minimized" :open-request="fileOpenRequest" :handle-unauthorized="handleUnauthorized" @tools="openFileTools" />
          <DesktopFileTools v-else-if="item.app === 'fileTools' || item.app === 'trash'" ref="managementPanels" :host="host" :visible="!item.minimized" :mode="item.app === 'trash' ? 'trash' : 'tools'" :initial-paths="fileToolPaths" :initial-directory="fileToolDirectory" @changed="files.forEach(panel => panel.refresh())" @open="openFileResult" />
          <DesktopSystem v-else-if="item.app === 'system' || item.app === 'storage'" ref="managementPanels" :host="host" :visible="!item.minimized" :initial-tab="item.app === 'storage' ? 'storage' : 'overview'" />
          <DesktopAccountTool v-else-if="item.app === 'applicationMarket' || item.app === 'profile' || item.app === 'loginLogs' || item.app === 'operationLogs'" ref="managementPanels" :tool="item.app" :host-id="host.id" :visible="!item.minimized" />
          <DesktopMonitor v-else-if="item.app === 'monitor'" :host="host" :visible="!item.minimized && pageVisible" :interval="preferences.monitorInterval" :dark="preferences.theme === 'dark'" />
          <DesktopDocker v-else-if="item.app === 'docker'" ref="dockerPanels" :host="host" :visible="!item.minimized && pageVisible" @terminal="openContainer" />
          <DesktopSystemTasks v-else-if="item.app === 'processes' || item.app === 'services'" ref="systemPanels" :kind="item.app" :host="host" :visible="!item.minimized && pageVisible" @navigate="launch" />
          <DesktopSettings v-else-if="item.app === 'settings'" :preferences="preferences" @update="preferences = $event" @pin="togglePin" @reset="resetPreferences" />
          <DesktopHelp v-else-if="item.app === 'help'" />
          <section v-else class="desktop-host-info"><span class="desktop-app-icon blue"><AppIcon name="server" :size="30" /></span><h2>{{ host.name }}</h2><p>当前桌面的所有应用均连接此主机</p><dl class="desktop-info-list"><dt>内网地址</dt><dd>{{ host.privateIp || '—' }}</dd><dt>公网地址</dt><dd>{{ host.publicIp || '—' }}</dd><dt>连接用户</dt><dd>{{ host.loginUser || '默认凭据' }}</dd><dt>连接端口</dt><dd>{{ host.port }}</dd><dt>连接协议</dt><dd>{{ isRdp ? 'RDP' : 'SSH' }}</dd><dt>平台</dt><dd>{{ host.platformType || host.os || '—' }}</dd><dt>备注</dt><dd>{{ host.remark || '—' }}</dd></dl></section>
        </DesktopWindow>
      </template>
    </div>
    <aside v-if="launcherOpen && host" class="desktop-launcher"><header><strong>桌面应用</strong><button aria-label="关闭应用菜单" @click="launcherOpen = false"><AppIcon name="x" :size="18" /></button></header><input ref="appSearchInput" v-model="appSearch" class="desktop-app-search" placeholder="搜索应用或功能…" aria-label="搜索桌面应用" /><nav class="desktop-resource-tabs"><button v-for="category in ['全部', '主机管理', '桌面工具']" :key="category" :class="{ active: appCategory === category }" @click="appCategory = category">{{ category }}</button></nav><div class="desktop-launcher-list"><button v-for="app in filteredApps" :key="app.id" :disabled="app.disabled" @click="launch(app.id)" @contextmenu.prevent="showMenu($event, null, app.id)"><span class="desktop-app-icon" :class="app.color"><AppIcon :name="app.icon" :size="23" /></span><span><strong>{{ app.label }}</strong><small>{{ app.disabled ? '需要 Linux SSH 主机' : app.description }}</small></span></button><p v-if="!filteredApps.length" class="desktop-empty">没有匹配的应用</p></div></aside>
    <div v-if="menu" class="desktop-context-menu" role="menu" :style="{ left: `${menu.x}px`, top: `${menu.y}px` }" @click="menu = null">
      <template v-if="menuWindow"><strong>{{ menuWindow.title }}</strong><button role="menuitem" @click="menuWindow.maximized = false; snap(menuWindow, null)">还原窗口</button><button role="menuitem" @click="maximize(menuWindow)">{{ menuWindow.maximized ? '还原' : '最大化' }}</button><button role="menuitem" @click="snap(menuWindow, 'left')">靠左分屏</button><button role="menuitem" @click="snap(menuWindow, 'right')">靠右分屏</button><button role="menuitem" @click="menuWindow.minimized = true">最小化</button><button role="menuitem" class="desktop-danger-link" @click="closeWindow(menuWindow)">关闭窗口</button></template>
      <template v-else-if="menu.appId"><button role="menuitem" @click="launch(menu.appId)">打开应用</button><button role="menuitem" @click="togglePin(menu.appId)">{{ preferences.pinnedApps.includes(menu.appId) ? '移除桌面快捷图标' : '添加桌面快捷图标' }}</button></template>
      <template v-else><button role="menuitem" @click="launch('terminal')">新建终端</button><button role="menuitem" @click="showDesktop">显示 / 恢复桌面</button><button role="menuitem" :disabled="!windows.length" @click="cascade(bounds)">层叠排列窗口</button><button role="menuitem" :disabled="!windows.length" @click="tile(bounds)">平铺可见窗口</button><button role="menuitem" @click="launch('settings')">桌面设置</button><button role="menuitem" @click="launch('help')">使用指南</button></template>
    </div>
    <footer class="desktop-taskbar" aria-label="桌面 Dock">
      <div class="desktop-dock-panel desktop-dock-start">
        <button class="desktop-start" :class="{ active: launcherOpen }" :disabled="!host" :aria-expanded="launcherOpen" title="应用菜单" aria-label="应用菜单" @click="toggleLauncher"><AppIcon name="dashboard" :size="25" /></button>
        <button class="desktop-show-desktop" title="显示 / 恢复桌面" aria-label="显示桌面" @click="showDesktop"><AppIcon name="monitor" :size="22" /></button>
      </div>
      <nav v-if="host && (idleDockApps.length || windows.length)" class="desktop-dock-panel desktop-tasks" aria-label="桌面应用与运行窗口">
        <button v-for="app in idleDockApps" :key="`app-${app.id}`" :disabled="app.disabled" :title="app.disabled ? `${app.label}：需要 Linux SSH 主机` : app.label" :aria-label="`打开${app.label}`" @click="launch(app.id)" @contextmenu.prevent="showMenu($event, null, app.id)">
          <span class="desktop-app-icon" :class="[app.color, `app-icon-${app.id}`]"><AppIcon :name="app.icon" :size="21" /></span>
        </button>
        <button v-for="item in windows" :key="`window-${item.id}`" class="is-running" :class="{ active: activeId === item.id, minimized: item.minimized }" :title="item.title" :aria-label="item.title" :aria-pressed="activeId === item.id" @click="toggleTask(item.id)" @contextmenu.prevent="showMenu($event, item.id)">
          <span class="desktop-app-icon" :class="[apps.find(app => app.id === item.app)?.color, `app-icon-${item.app}`]"><AppIcon :name="apps.find(app => app.id === item.app)?.icon || 'monitor'" :size="21" /></span>
        </button>
      </nav>
      <div class="desktop-dock-panel desktop-dock-status">
        <button v-if="host" class="desktop-dock-settings" aria-label="桌面设置" title="桌面设置" @click="launch('settings')"><AppIcon name="settings" :size="18" /></button>
        <button :title="fullscreen ? '退出全屏' : '全屏'" :aria-label="fullscreen ? '退出全屏' : '全屏'" @click="toggleFullscreen"><AppIcon :name="fullscreen ? 'minimize' : 'maximize'" :size="18" /></button>
        <time class="desktop-clock"><strong>{{ now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', ...(preferences.showSeconds ? { second: '2-digit' } : {}) }) }}</strong><span>{{ now.toLocaleDateString('zh-CN') }}</span></time>
        <a class="desktop-home-link" href="/" title="返回主页面" aria-label="返回主页面"><AppIcon name="logout" :size="18" /></a>
      </div>
    </footer>
  </main>
</template>
