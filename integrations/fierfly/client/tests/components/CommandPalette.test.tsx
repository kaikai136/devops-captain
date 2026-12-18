// M-CAPTAIN.1: the platform launcher exposes host tools without AI generation.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
vi.hoisted(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
import { CommandPalette } from '../../src/components/Desktop/CommandPalette';
import { useAppStore } from '../../src/store/app-store';
import { useDesktopStore } from '../../src/store/window-store';

const openWindow = vi.fn();
beforeEach(() => {
  openWindow.mockClear();
  act(() => {
    useAppStore.setState({ activeServerId: 'u1-h1', servers: [{ id: 'u1-h1', name: 'test', host: '192.0.2.1', port: 22, username: 'test', authMethod: 'password', state: null }] });
    useDesktopStore.setState({ openWindow });
  });
});
function openPalette() {
  render(<CommandPalette />);
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
}
describe('platform command palette', () => {
  it('shows host applications and hides AI generation', () => {
    openPalette();
    expect(screen.getByText('Files')).toBeInTheDocument();
    expect(screen.getByText('Terminal')).toBeInTheDocument();
    expect(screen.queryByText('AI Agent')).not.toBeInTheDocument();
    expect(screen.queryByText('Dynamic UI')).not.toBeInTheDocument();
  });
  it('opens a file window for the active host', () => {
    openPalette();
    fireEvent.click(screen.getByText('Files'));
    expect(openWindow).toHaveBeenCalledWith('files', 'u1-h1', 'Files', 'files', undefined);
  });
  it('keeps global actions when no host is selected', () => {
    act(() => useAppStore.setState({ activeServerId: null, servers: [] }));
    openPalette();
    expect(screen.getByText('Switch to Dark Theme')).toBeInTheDocument();
    expect(screen.queryByText('Files')).not.toBeInTheDocument();
  });
});
