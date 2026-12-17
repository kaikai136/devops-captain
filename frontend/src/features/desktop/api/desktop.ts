import { apiPost } from '../../../api';
export interface DesktopProcess { pid: number; ppid: number; user: string; cpuPercent: number; memoryPercent: number; memoryBytes: number; state: string; startedAt: string; name: string }
export interface DesktopService { name: string; load: string; active: string; state: string; description: string }
export interface DesktopList<T> { items: T[]; truncated: boolean }
export const getDesktopProcesses = (host: number, options: RequestInit = {}) => apiPost<DesktopList<DesktopProcess>>(`/api/web-terminal/hosts/${host}/processes/`, {}, options);
export const getDesktopServices = (host: number, options: RequestInit = {}) => apiPost<DesktopList<DesktopService>>(`/api/web-terminal/hosts/${host}/services/`, {}, options);
export const terminateDesktopProcess = (host: number, process: DesktopProcess) => apiPost(`/api/web-terminal/hosts/${host}/processes/terminate/`, { pid: process.pid, startedAt: process.startedAt });
export const controlDesktopService = (host: number, name: string, action: 'start' | 'stop' | 'restart') => apiPost(`/api/web-terminal/hosts/${host}/services/action/`, { name, action });
