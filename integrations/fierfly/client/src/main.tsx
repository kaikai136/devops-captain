// M-CAPTAIN.1: validate login before loading persisted desktop state.
import { createRoot } from 'react-dom/client';
import { markPlatform } from './lib/platform';
import './styles.css';
markPlatform();
const root = createRoot(document.getElementById('root')!);
root.render(<main className="p-8">正在加载主机桌面…</main>);
async function start() {
  const response = await fetch('/api/auth/me/', { credentials: 'include' });
  if (response.status === 401) throw new Error('平台会话已过期，请返回平台登录');
  if (!response.ok) throw new Error('暂时无法连接运维平台，请刷新重试');
  const current = await response.json();
  if (current.locked) throw new Error('平台已锁定，请返回平台解锁');
  document.documentElement.dataset.captainUser = String(current.user.id);
  const { CaptainDesktop } = await import('./captain/CaptainDesktop');
  root.render(<CaptainDesktop />);
}
void start().catch(reason => root.render(<main className="p-8 space-y-4"><p role="alert">{reason instanceof Error ? reason.message : '桌面加载失败'}</p><a href="/" className="underline">返回运维平台</a></main>));
