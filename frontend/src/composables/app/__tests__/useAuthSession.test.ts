import { createRenderer, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../../../services/auth';
import { useAuthSession } from '../useAuthSession';
import type { AccountUser } from '../../../types';

vi.mock('../../../services/auth', () => ({ getCurrentUser: vi.fn() }));

const renderer = createRenderer<object, object>({
  createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
  insert: () => {}, remove: () => {}, setText: () => {}, setElementText: () => {},
  patchProp: () => {}, parentNode: () => null, nextSibling: () => null,
});
const unmounts: Array<() => void> = [];
const user = { id: 1, username: 'test' } as AccountUser;

function mountSession(loadWorkspaceData: () => Promise<void>) {
  let session!: ReturnType<typeof useAuthSession>;
  const app = renderer.createApp({ setup() {
    session = useAuthSession({ loadWorkspaceData, clearSessionUi: vi.fn() });
    return () => h('div');
  } });
  app.mount({});
  unmounts.push(() => app.unmount());
  return session;
}

afterEach(() => { unmounts.splice(0).forEach((fn) => fn()); vi.clearAllMocks(); });

describe('session restoration latency', () => {
  it('makes authentication ready before slow workspace requests complete', async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({ user, locked: false });
    const session = mountSession(() => pending);
    await session.loadCurrentUser();
    expect(session.isAuthReady.value).toBe(true);
    expect(session.isAuthenticated.value).toBe(true);
    expect(session.hasWorkspaceDataLoaded.value).toBe(false);
    finish();
    await pending;
    expect(session.hasWorkspaceDataLoaded.value).toBe(true);
  });

  it('keeps a valid session when workspace loading fails', async () => {
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({ user, locked: false });
    const session = mountSession(() => Promise.reject(new Error('unavailable')));
    await session.loadCurrentUser();
    expect(session.isAuthenticated.value).toBe(true);
    expect(session.hasWorkspaceDataLoaded.value).toBe(false);
  });

  it('does not load workspace data for a locked session', async () => {
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({ user, locked: true });
    const load = vi.fn(async () => {});
    const session = mountSession(load);
    await session.loadCurrentUser();
    expect(session.isLocked.value).toBe(true);
    expect(load).not.toHaveBeenCalled();
  });
});
