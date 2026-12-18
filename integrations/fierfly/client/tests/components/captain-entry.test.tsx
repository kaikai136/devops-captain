import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
const actions = vi.hoisted(() => ({ activate: vi.fn(), openWindow: vi.fn(), loadAll: vi.fn() }));
vi.mock('../../src/components/Desktop/DesktopLayout', () => ({ DesktopLayout: () => <div>Integrated desktop</div> }));
vi.mock('../../src/hooks/useLumenAppearance', () => ({ useLumenAppearance: () => {} }));
vi.mock('../../src/store/window-session-sync', () => ({ initWindowSessionSync: () => {} }));
vi.mock('../../src/store/app-session-bridge', () => ({ initAppSessionBridge: () => {} }));
vi.mock('../../src/store/sessions-store', () => ({ useSessionsStore: { getState: () => actions } }));
vi.mock('../../src/store/window-store', () => ({ useDesktopStore: { getState: () => ({ windows: [], openWindow: actions.openWindow }), setState: vi.fn() } }));
vi.mock('../../src/lib/api', async original => ({
  ...await original<typeof import('../../src/lib/api')>(), fetchServers: vi.fn(), connectServer: vi.fn(),
}));
import * as api from '../../src/lib/api';
import { useAppStore } from '../../src/store/app-store';
import { CaptainDesktop } from '../../src/captain/CaptainDesktop';

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, '', '/fierfly/?host=10');
  useAppStore.setState({ screen: 'lock', activeServerId: null, servers: [], serversError: null });
  vi.mocked(api.fetchServers).mockResolvedValue([
    { id: 'u1-h10', name: 'selected-host', host: '192.0.2.10', port: 22, username: 'root', authMethod: 'password', state: null },
    { id: 'u1-h11', name: 'other-host', host: '192.0.2.11', port: 22, username: 'root', authMethod: 'password', state: null },
  ]);
  vi.mocked(api.connectServer).mockResolvedValue({ serverId: 'u1-h10', status: 'connected' });
});

describe('direct platform desktop entry', () => {
  it('loads inventory while session summaries are pending, then restores only the selected host', async () => {
    let finishSessions!: () => void;
    actions.loadAll.mockReturnValueOnce(new Promise<void>(resolve => { finishSessions = resolve; }));
    render(<CaptainDesktop />);
    await waitFor(() => expect(api.fetchServers).toHaveBeenCalledOnce());
    expect(api.connectServer).not.toHaveBeenCalled();
    expect(actions.activate).not.toHaveBeenCalled();
    await act(async () => { finishSessions(); });
    expect(await screen.findByText('Integrated desktop')).toBeInTheDocument();
    expect(actions.activate).toHaveBeenCalledExactlyOnceWith('u1-h10');
  });
  it('does not ask for login again when the platform temporarily returns 503', async () => {
    render(<CaptainDesktop />);
    expect(await screen.findByText('Integrated desktop')).toBeInTheDocument();
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503 } as Response);
    try {
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(request).toHaveBeenCalled();
      expect(screen.getByText('Integrated desktop')).toBeInTheDocument();
    } finally { request.mockRestore(); }
  });
  it('automatically enters the selected host without a second login or selection', async () => {
    render(<CaptainDesktop />);
    expect(await screen.findByText('Integrated desktop')).toBeInTheDocument();
    expect(api.connectServer).toHaveBeenCalledWith('u1-h10', undefined);
    expect(actions.activate).toHaveBeenCalledWith('u1-h10');
    expect(document.querySelector('input[type="password"]')).toBeNull();
    expect(screen.queryByText('other-host')).not.toBeInTheDocument();
  });
  it('keeps a failed connection on the selected host with a retry action', async () => {
    vi.mocked(api.connectServer).mockRejectedValue(new Error('SSH refused'));
    render(<CaptainDesktop />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('SSH refused'));
    expect(screen.getByRole('button', { name: '重新连接 selected-host' })).toBeInTheDocument();
    expect(screen.queryByText('other-host')).not.toBeInTheDocument();
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });
});
