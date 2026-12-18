// M14.12: the desktop app finds its system wallpapers in every layout the server runs from
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSystemDir } from '../../src/routes/wallpapers.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));

/** A file system that has only `dir` */
const only = (dir: string) => (d: string) => d === dir;

describe('system wallpaper folder', () => {
  it('uses resources/assets next to the desktop app server', () => {
    const resources = join('C:', 'Program Files', 'Fierfly', 'resources');
    const want = join(resources, 'assets', 'wallpapers', 'system');
    expect(findSystemDir(resources, only(want))).toBe(want);
  });

  it('uses server/assets from the source tree', () => {
    const routes = join(root, 'server', 'src', 'routes');
    const want = join(root, 'server', 'assets', 'wallpapers', 'system');
    expect(findSystemDir(routes, only(want))).toBe(want);
    // and the real tree has it
    expect(findSystemDir(routes)).toBe(want);
  });

  it('uses ../server/assets for the bundle in electron/ (npm run test:prod)', () => {
    const electron = join(root, 'electron');
    expect(findSystemDir(electron)).toBe(join(root, 'server', 'assets', 'wallpapers', 'system'));
  });

  it('is copied into the desktop app by electron-builder', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'electron', 'package.json'), 'utf8'));
    expect(pkg.build.extraResources).toEqual(expect.arrayContaining([{ from: '../server/assets', to: 'assets' }]));
  });
});

// M15.2: a file main.js loads but electron-builder leaves out stops the app from starting
describe('desktop app files', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'electron', 'package.json'), 'utf8'));
  const main = readFileSync(join(root, 'electron', 'main.js'), 'utf8');

  it('packages every local file main.js requires', () => {
    const local = [...main.matchAll(/require\(\s*['"]\.\/([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
    expect(local).toContain('diagnostics');
    for (const file of local) {
      expect(pkg.build.files, file).toContain(file.endsWith('.js') ? file : `${file}.js`);
    }
  });
});

// M15.5: deb packages need a maintainer, and the site's Linux card looks for these files
describe('Linux release build', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'electron', 'package.json'), 'utf8'));
  const workflow = readFileSync(join(root, '.github', 'workflows', 'release.yml'), 'utf8');

  it('has what a deb package needs, and no personal address', () => {
    expect(pkg.build.linux.target).toEqual(['AppImage', 'deb']);
    expect(pkg.homepage).toBe('https://headlessos.com');
    expect(pkg.build.linux.maintainer).toMatch(/^Fierfly <\S+@fierfly\.com>$/);
  });

  it('builds Linux before the release, and attaches the files', () => {
    expect(workflow).toContain('needs: [build-mac, build-windows, build-linux]');
    expect(workflow).toContain('electron-builder --linux --x64');
    expect(workflow).toContain('electron/dist/*.AppImage');
    expect(workflow).toContain('electron/dist/*.deb');
    expect(workflow).toContain('name: linux-dist');
  });

  it('creates a release only from a tag, so a manual build cannot publish', () => {
    expect(workflow).toContain('workflow_dispatch:');
    expect(workflow).toContain("if: startsWith(github.ref, 'refs/tags/')");
  });
});

// M15.8: Terminal is exempt from macOS local network privacy, and the app is not
describe('macOS build', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'electron', 'package.json'), 'utf8'));

  it('says why it needs the local network', () => {
    expect(pkg.build.mac.extendInfo.NSLocalNetworkUsageDescription).toMatch(/SSH/);
  });

  // M17.2: TN3179 tracks an app by its signature and main executable UUID (ADR-030)
  it('gives the app its own UUIDs and signature after packing, and doesn\'t ship the hook', () => {
    expect(pkg.build.afterPack).toBe('./scripts/mac-identity.js');
    expect(existsSync(join(root, 'electron', 'scripts', 'mac-identity.js'))).toBe(true);
    expect(pkg.build.files.some((f: string) => f.startsWith('scripts'))).toBe(false);
  });

  it('is checked on the macOS runner before anything is uploaded', () => {
    const workflow = readFileSync(join(root, '.github', 'workflows', 'release.yml'), 'utf8');
    const check = workflow.indexOf("name: Check the macOS app's signature and UUIDs");
    expect(check).toBeGreaterThan(workflow.indexOf('npx electron-builder --mac --universal'));
    expect(check).toBeLessThan(workflow.indexOf('name: Upload macOS artifacts'));
    const step = workflow.slice(check, workflow.indexOf('name: Upload macOS artifacts'));
    expect(step).toContain('codesign --verify --deep --strict');
    expect(step).toContain("grep -qx 'Identifier=com.fierfly.app'");
    expect(step).toContain("grep -qx 'Signature=adhoc'");
    expect(step).toContain('node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
    expect(step).toContain('[ "$ours" != "$stock" ]');
    expect(step).toContain('ELECTRON_RUN_AS_NODE=1');
  });
});

// M17.1: the install scripts check every download against SHA256SUMS
describe('release checksums and provenance', () => {
  const workflow = readFileSync(join(root, '.github', 'workflows', 'release.yml'), 'utf8');
  const release = workflow.slice(workflow.indexOf('  release:'));

  it('names the files as GitHub will before hashing them', () => {
    const rename = release.indexOf('mv -- "$f" "${f// /.}"');
    expect(rename).toBeGreaterThan(-1);
    expect(rename).toBeLessThan(release.indexOf('sha256sum'));
  });

  it('hashes every kind of file the builds upload, and attaches SHA256SUMS', () => {
    expect(release).toContain('sha256sum -- *.dmg *.zip *.exe *.AppImage *.deb > ../SHA256SUMS');
    expect(release).toContain('files: release-assets/*');
    expect(release.indexOf('sha256sum')).toBeLessThan(release.indexOf('name: Create draft GitHub Release'));
  });

  it('attests provenance with an action pinned to a commit, with the permissions it needs', () => {
    expect(release).toMatch(/uses: actions\/attest-build-provenance@[0-9a-f]{40} # v\d/);
    expect(release).toContain('subject-path: release-assets/*');
    expect(release).toContain('id-token: write');
    expect(release).toContain('attestations: write');
    expect(release).toContain('contents: write');
  });
});

// M16.6: Electron names the Keychain item after the app, and that name also picks the data folder
describe('app name', () => {
  const electron = join(root, 'electron');
  const pkg = JSON.parse(readFileSync(join(electron, 'package.json'), 'utf8'));

  it('is Fierfly, so the Keychain item is the one SECURITY.md names', () => {
    expect(pkg.productName).toBe('Fierfly');
    const security = readFileSync(join(root, 'SECURITY.md'), 'utf8');
    expect(security).toContain(`"${pkg.productName} Safe Storage"`);
  });

  it('keeps the data folder every release has used, so an update keeps preferences', () => {
    const main = readFileSync(join(electron, 'main.js'), 'utf8');
    const pin = main.indexOf("app.setPath('userData', path.join(app.getPath('appData'), 'fierfly-desktop'))");
    expect(pin).toBeGreaterThan(-1);
    expect(pin).toBeLessThan(main.indexOf('app.whenReady'));
  });

  // M16.9: without this, Local State follows the flag and the window's data doesn't
  it('leaves --user-data-dir alone, so a scratch profile holds everything', () => {
    const main = readFileSync(join(electron, 'main.js'), 'utf8');
    const flag = main.indexOf("if (!app.commandLine.hasSwitch('user-data-dir'))");
    expect(flag).toBeGreaterThan(-1);
    expect(flag).toBeLessThan(main.indexOf("app.setPath('userData'"));
  });
});
