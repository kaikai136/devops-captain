import { apiPost } from '../../../api';
export interface DesktopProcess { pid: number; ppid: number; user: string; cpuPercent: number; memoryPercent: number; memoryBytes: number; state: string; startedAt: string; name: string }
export interface DesktopService { name: string; load: string; active: string; state: string; description: string }
export interface DesktopList<T> { items: T[]; truncated: boolean }
export const getDesktopProcesses = (host: number, options: RequestInit = {}) => apiPost<DesktopList<DesktopProcess>>(`/api/web-terminal/hosts/${host}/processes/`, {}, options);
export const getDesktopServices = (host: number, options: RequestInit = {}) => apiPost<DesktopList<DesktopService>>(`/api/web-terminal/hosts/${host}/services/`, {}, options);
export const terminateDesktopProcess = (host: number, process: DesktopProcess, signal: 'TERM' | 'KILL' = 'TERM') => apiPost(`/api/web-terminal/hosts/${host}/processes/terminate/`, { pid: process.pid, startedAt: process.startedAt, signal });
export const controlDesktopService = (host: number, name: string, action: 'start' | 'stop' | 'restart') => apiPost(`/api/web-terminal/hosts/${host}/services/action/`, { name, action });
export interface DesktopFileResult { path: string; name: string; size: number; directory: boolean; id?: string; deletedAt?: string }
export interface DesktopFileOperationResult { items?: DesktopFileResult[]; truncated?: boolean; skipped?: number; path?: string; count?: number }
export const desktopFileOperation = (host: number, payload: Record<string, unknown>, options: RequestInit = {}) => apiPost<DesktopFileOperationResult>(`/api/web-terminal/hosts/${host}/desktop/files/`, payload, options);
export interface DesktopBlockDevice { name: string; path: string; size: number; fstype: string | null; mountpoint: string | null; type: string; ro: boolean; children?: DesktopBlockDevice[] }
export interface DesktopSystemResult { text?: string; time?: string; timezone?: string; dns?: string; interfaces?: Array<{ ifname: string }>; gpu?: string; swap?: string; devices?: DesktopBlockDevice[]; mounts?: string; items?: Array<{ name: string; state: string }> }
export const desktopSystemOperation = (host: number, payload: Record<string, unknown>) => apiPost<DesktopSystemResult>(`/api/web-terminal/hosts/${host}/desktop/system/`, payload);
