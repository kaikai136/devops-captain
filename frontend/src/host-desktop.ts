import { loadDesktopHost } from './features/desktop/utils/session';
const root = document.getElementById('host-desktop-app');
if (root) root.textContent = '正在打开主机桌面…';
void loadDesktopHost(location.search).then(host => {
  const target = new URL(host.os === 'windows' ? '/host-terminal.html' : '/fierfly/', location.origin);
  target.search = location.search;
  location.replace(target.href);
}).catch(error => { if (root) { root.textContent = error instanceof Error ? error.message : '桌面打开失败'; const back = document.createElement('a'); back.href = '/'; back.textContent = ' 返回平台'; root.append(back); } });
