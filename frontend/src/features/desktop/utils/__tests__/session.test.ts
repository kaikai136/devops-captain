import { describe, expect, it, vi } from 'vitest';
import type { CurrentUserResponse } from '../../../../services/auth';
import type { TerminalHost } from '@features/terminal/types';
import { checkDesktopAccess, DesktopAccessError, loadDesktopHost } from '../session';

function makeApi(permissions = ['access_hosts', 'action_hosts_terminal'], locked = false) {
  const host: TerminalHost = { id: 7, name: 'Test host', group: 2, privateIp: '192.0.2.7', publicIp: '', port: 22, loginUser: 'test', remark: '', verified: true };
  return {
    currentUser: vi.fn().mockResolvedValue({ user: { featurePermissionCodes: permissions }, locked } as CurrentUserResponse),
    tree: vi.fn().mockResolvedValue([{ id: 1, name: 'Parent', hosts: [], children: [{ id: 2, name: 'Child', hosts: [host], children: [] }] }]),
  };
}
describe('desktop host access', () => {
  it('loads only the requested host from the authorized tree, including nested groups', async () => {
    const api = makeApi();
    const host = await loadDesktopHost('?host=7', api);
    expect(host.id).toBe(7);
    expect(api.currentUser.mock.invocationCallOrder[0]).toBeLessThan(api.tree.mock.invocationCallOrder[0]);
  });
  it.each(['', '?host=0', '?host=-1', '?host=1.5', '?host=1e2', '?host=9007199254740992', '?host=invalid'])('rejects invalid host query %s before loading data', async (query) => {
    const api = makeApi();
    await expect(loadDesktopHost(query, api)).rejects.toThrow('无效的主机 ID');
    expect(api.currentUser).not.toHaveBeenCalled();
    expect(api.tree).not.toHaveBeenCalled();
  });
  it.each([[], ['access_hosts'], ['action_hosts_terminal']])('requires both host and terminal permissions: %j', async (...permissions) => {
    const api = makeApi(permissions as string[]);
    await expect(loadDesktopHost('?host=7', api)).rejects.toBeInstanceOf(DesktopAccessError);
    expect(api.tree).not.toHaveBeenCalled();
  });
  it('denies locked sessions before requesting the host tree', async () => {
    const api = makeApi(undefined, true);
    await expect(loadDesktopHost('?host=7', api)).rejects.toThrow('会话已锁定');
    expect(api.tree).not.toHaveBeenCalled();
  });
  it('rejects hosts outside the authorized tree', async () => {
    await expect(loadDesktopHost('?host=9', makeApi())).rejects.toThrow('主机不存在或没有访问权限');
  });
  it('rechecks revoked permissions and propagates authentication errors', async () => {
    const api = makeApi();
    await checkDesktopAccess(api.currentUser);
    api.currentUser.mockResolvedValue({ user: { featurePermissionCodes: [] } });
    await expect(checkDesktopAccess(api.currentUser)).rejects.toBeInstanceOf(DesktopAccessError);
    api.currentUser.mockRejectedValue(new Error('session expired'));
    await expect(checkDesktopAccess(api.currentUser)).rejects.toThrow('session expired');
  });
});
