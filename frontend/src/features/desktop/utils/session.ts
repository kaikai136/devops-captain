import { getCurrentUser } from '../../../services/auth';
import { listTerminalTree } from '@features/terminal/api/terminal';
import { canUseSimpleHostTerminal, findTerminalHostById } from '@features/terminal/utils/simpleHostTerminal';

export class DesktopAccessError extends Error {}

const defaultApi = { currentUser: getCurrentUser, tree: listTerminalTree };
export async function checkDesktopAccess(currentUser = defaultApi.currentUser) {
  const current = await currentUser();
  if (current.locked) throw new DesktopAccessError('会话已锁定，请返回主页面解锁后重新打开桌面。');
  if (!canUseSimpleHostTerminal(current.user.featurePermissionCodes)) throw new DesktopAccessError('当前角色没有主机终端权限。');
}

export async function loadDesktopHost(search: string, api = defaultApi) {
  const raw = new URLSearchParams(search).get('host') ?? '';
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id <= 0) throw new Error('无效的主机 ID，请从主机列表打开桌面。');
  await checkDesktopAccess(api.currentUser);
  const target = findTerminalHostById(await api.tree(), id);
  if (!target) throw new DesktopAccessError('主机不存在或没有访问权限。');
  return target;
}
