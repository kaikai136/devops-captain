export function hostDesktopUrl(hostId: number) {
  if (!Number.isSafeInteger(hostId) || hostId <= 0) throw new Error('无效的主机 ID');
  return `/host-desktop.html?${new URLSearchParams({ host: String(hostId) })}`;
}

export function openHostDesktop(hostId: number) {
  const url = hostDesktopUrl(hostId);
  const target = window.open('about:blank', '_blank');
  if (!target) throw new Error('浏览器阻止了桌面窗口，请允许弹窗后重试。');
  target.opener = null;
  target.location.replace(url);
}
