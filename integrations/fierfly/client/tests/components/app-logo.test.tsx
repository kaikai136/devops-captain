// EX8.33: the logo is the app's real icon, wherever it shows
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';

vi.hoisted(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

import { FierflyLogo } from '../../src/assets/logo';
import { SettingsView } from '../../src/components/Desktop/SettingsView';
import { TooltipProvider } from '../../src/components/ui/tooltip';

describe('FierflyLogo', () => {
  it('ships a valid PNG in the integrated browser assets', () => {
    const repo = resolve(__dirname, '../../..');
    const logo = readFileSync(resolve(repo, 'client/public/icons/app-logo.png'));
    expect(logo.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(logo.readUInt32BE(16)).toBeGreaterThan(0);
    expect(logo.readUInt32BE(20)).toBeGreaterThan(0);
  });

  it('draws at the size it is given', () => {
    render(<FierflyLogo size={64} />);
    const logo = screen.getByAltText('Fierfly');
    expect(logo).toHaveAttribute('src', 'icons/app-logo.png');
    expect(logo).toHaveAttribute('width', '64');
    expect(logo).toHaveAttribute('height', '64');
  });

  it('shows in Settings → About', () => {
    render(<TooltipProvider><SettingsView initialPage="about" /></TooltipProvider>);
    expect(screen.getByAltText('Fierfly')).toHaveAttribute('src', 'icons/app-logo.png');
  });
});
