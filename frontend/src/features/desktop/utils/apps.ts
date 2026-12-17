import type { IconName } from '@shared/components/AppIcon.vue';

export type DesktopApp = 'terminal' | 'files' | 'fileTools' | 'trash' | 'system' | 'storage' | 'applicationMarket' | 'profile' | 'loginLogs' | 'operationLogs' | 'monitor' | 'docker' | 'processes' | 'services' | 'info' | 'settings' | 'help';
export interface DesktopApplication {
  id: DesktopApp; label: string; icon: IconName; color: string; description: string;
  category: '主机管理' | '桌面工具'; linuxOnly?: boolean;
}
export const desktopApplications: DesktopApplication[] = [
  { id: 'terminal', label: '终端', icon: 'terminal', color: 'violet', description: 'SSH 命令行与独立会话', category: '主机管理' },
  { id: 'files', label: '文件管理', icon: 'folder', color: 'amber', description: '文件传输、目录浏览、编辑与预览', category: '主机管理', linuxOnly: true },
  { id: 'fileTools', label: '文件工具', icon: 'folder', color: 'amber', description: '递归搜索、压缩解压与远程下载', category: '主机管理', linuxOnly: true },
  { id: 'trash', label: '回收站', icon: 'trash', color: 'rose', description: '还原文件与永久删除', category: '主机管理', linuxOnly: true },
  { id: 'system', label: '系统管理', icon: 'settings', color: 'mint', description: 'DNS、时区、校时、启动项与系统日志', category: '主机管理', linuxOnly: true },
  { id: 'storage', label: '磁盘管理', icon: 'database', color: 'blue', description: '磁盘、挂载、Swap 与内存盘', category: '主机管理', linuxOnly: true },
  { id: 'applicationMarket', label: '应用市场', icon: 'dashboard', color: 'violet', description: '当前主机的应用安装、更新与卸载', category: '主机管理', linuxOnly: true },
  { id: 'profile', label: '账户安全', icon: 'lock', color: 'blue', description: '平台账户资料、密码与双因素认证', category: '桌面工具' },
  { id: 'loginLogs', label: '登录日志', icon: 'terminal', color: 'mint', description: '平台登录记录与筛选', category: '桌面工具' },
  { id: 'operationLogs', label: '操作审计', icon: 'terminal', color: 'amber', description: '平台操作记录与筛选', category: '桌面工具' },
  { id: 'monitor', label: '主机监控', icon: 'gauge', color: 'mint', description: 'CPU、内存、磁盘和网络趋势', category: '主机管理', linuxOnly: true },
  { id: 'docker', label: 'Docker 管理', icon: 'database', color: 'blue', description: '容器、镜像、网络、存储卷与日志', category: '主机管理', linuxOnly: true },
  { id: 'processes', label: '进程管理', icon: 'cpu', color: 'rose', description: '进程、资源占用与进程终止', category: '主机管理', linuxOnly: true },
  { id: 'services', label: '服务管理', icon: 'settings', color: 'mint', description: 'systemd 服务状态与启停', category: '主机管理', linuxOnly: true },
  { id: 'info', label: '主机信息', icon: 'server', color: 'blue', description: '地址、端口、用户和系统信息', category: '主机管理' },
  { id: 'settings', label: '桌面设置', icon: 'palette', color: 'violet', description: '壁纸、主题、快捷图标和时钟', category: '桌面工具' },
  { id: 'help', label: '使用指南', icon: 'circleHelp', color: 'amber', description: '窗口操作、快捷键和功能说明', category: '桌面工具' },
];
export function desktopAppsForHost(isRdp: boolean) {
  return desktopApplications.map(app => ({ ...app, disabled: Boolean(isRdp && app.linuxOnly),
    ...(isRdp && app.id === 'terminal' ? { label: '远程桌面', icon: 'monitor' as const, description: 'Windows RDP 远程桌面' } : {}),
  }));
}
