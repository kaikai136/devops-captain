// M-CAPTAIN.1: platform login and inventory with the upstream desktop.
import { lazy, Suspense, useEffect, useState } from 'react';
import { useLumenAppearance } from '../hooks/useLumenAppearance';
import { useAppStore } from '../store/app-store';
import { useDesktopStore } from '../store/window-store';
import { useSessionsStore } from '../store/sessions-store';
import { initWindowSessionSync } from '../store/window-session-sync';
import { initAppSessionBridge } from '../store/app-session-bridge';

const loadDesktopLayout = () => import('../components/Desktop/DesktopLayout');
const DesktopLayout = lazy(() => loadDesktopLayout().then(module => ({ default: module.DesktopLayout })));

export function CaptainDesktop() {
  useLumenAppearance();
  const screen = useAppStore(s => s.screen);
  const servers = useAppStore(s => s.servers);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const requestedHost = new URLSearchParams(location.search).get('host');
  async function openHost(id: string) {
    setBusy(true); setError('');
    try {
      const state = useAppStore.getState();
      // Load the shell while SSH connects; neither needs to wait for the other.
      const [failure] = await Promise.all([state.connectServer(id), loadDesktopLayout()]);
      if (failure) throw new Error(failure.title);
      await useSessionsStore.getState().activate(id);
      state.setActiveServer(id);
      initAppSessionBridge();
      state.goToDesktop();
      const host = useAppStore.getState().servers.find(s => s.id === id);
      document.title = `${host?.name || '主机'} · Fierfly`;
      if (!useDesktopStore.getState().windows.some(w => w.serverId === id)) useDesktopStore.getState().openWindow('dashboard', id, '系统概览', 'LayoutDashboard');
    } catch (reason) { setError(reason instanceof Error ? reason.message : '连接失败'); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    let disposed = false;
    initWindowSessionSync();
    // Fetch shell code alongside inventory; openHost reports any loading failure.
    void loadDesktopLayout().catch(() => {});
    async function boot() {
      await Promise.all([
        useSessionsStore.getState().loadAll(),
        useAppStore.getState().fetchServers(),
      ]);
      if (disposed) return;
      const state = useAppStore.getState();
      if (state.serversError) { setError(state.serversError); setBusy(false); return; }
      const host = new URLSearchParams(location.search).get('host');
      const selected = host && state.servers.find(item => item.id.endsWith(`-h${host}`));
      if (selected) await openHost(selected.id);
      else { state.goToLogin(); setBusy(false); if (host) setError('主机不存在或不是 Linux 主机'); }
    }
    void boot().catch(reason => { setError(String(reason)); setBusy(false); });
    const invalidate = () => { setExpired(true); useAppStore.setState({ screen: 'login' }); useDesktopStore.setState({ windows: [] }); };
    const verify = async () => {
      try {
        const response = await fetch('/api/auth/me/', { credentials: 'include' });
        if ([401, 403, 423].includes(response.status)) return invalidate();
        if (!response.ok) return;
        const current = await response.json();
        if (current.locked || current.user?.id !== Number(document.documentElement.dataset.captainUser)) invalidate();
        const id = useAppStore.getState().activeServerId;
        if (id) {
          const status = await fetch(`/api/fierfly/servers/${id}/status`, { credentials: 'include' });
          if ([401, 403, 423].includes(status.status)) invalidate();
        }
      } catch { /* Individual API requests report connectivity errors. */ }
    };
    const timer = setInterval(verify, 30_000);
    window.addEventListener('focus', verify); window.addEventListener('captain-auth-expired', invalidate);
    return () => { disposed = true; clearInterval(timer); window.removeEventListener('focus', verify); window.removeEventListener('captain-auth-expired', invalidate); };
  }, []);
  if (screen === 'desktop' && !expired) return <Suspense fallback={<main className="p-8">正在显示桌面…</main>}><DesktopLayout /></Suspense>;
  return <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-8"><section className="glass-heavy rounded-3xl p-8 w-full max-w-2xl space-y-5">
    <h1 className="text-2xl font-semibold">Fierfly 主机桌面</h1>
    <p className="text-muted-foreground">{expired ? '平台会话已失效或锁定，请返回平台。' : busy ? '正在进入主机桌面…' : requestedHost ? '主机连接未完成' : '从主机管理打开桌面'}</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {!expired && !busy && requestedHost && servers.filter(host => host.id.endsWith(`-h${requestedHost}`)).map(host => <button key={host.id} onClick={() => void openHost(host.id)} className="lumen-card p-4">重新连接 {host.name}</button>)}
    <a className="underline" href="/">返回运维平台</a>
  </section></main>;
}
