import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Mount React in the platform dev server, without a second HTTP service.
export function desktopWorkspace() {
  const workspace = fileURLToPath(new URL('../../integrations/fierfly/', import.meta.url));
  return {
    name: 'captain-desktop-workspace',
    apply: 'serve',
    async configureServer(platform) {
      if (process.env.VITEST) return;
      const require = createRequire(resolve(workspace, 'package.json'));
      const vitePath = resolve(dirname(require.resolve('vite/package.json')), 'dist/node/index.js');
      const { createServer } = await import(pathToFileURL(vitePath).href);
      const desktop = await createServer({
        root: resolve(workspace, 'client'),
        configFile: resolve(workspace, 'client/vite.config.ts'),
        server: { port: platform.config.server.port, middlewareMode: true, proxy: {}, hmr: { server: platform.httpServer, path: 'hmr' } },
      });
      platform.httpServer?.once('close', () => { void desktop.close(); });
      platform.middlewares.use((req, res, next) => {
        if (req.url === '/fierfly' || req.url?.startsWith('/fierfly?')) {
          res.writeHead(302, { Location: req.url.replace('/fierfly', '/fierfly/') });
          res.end();
        } else if (req.url?.startsWith('/fierfly/')) desktop.middlewares(req, res, next);
        else next();
      });
    },
  };
}
