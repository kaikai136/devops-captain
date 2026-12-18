// M-CAPTAIN.1: authenticated platform adapter; upstream domain services stay intact.
import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { ServerConfig } from 'fierfly-shared';
import { ServiceContainer } from '../services/container.js';
import { ConnectionManager } from '../ssh/connection-manager.js';
import { CommandPolicy } from '../services/policy/command-policy.js';
import { ParsingPipeline } from '../parsers/pipeline.js';
import { CommandOrchestrator } from '../orchestrator/orchestrator.js';
import { SessionStore } from '../config/session-store.js';
import { allParsers } from '../parsers/deterministic/index.js';
import { DockerService } from '../services/domain/docker-service.js';
import { SystemService } from '../services/domain/system-service.js';
import { SystemdService } from '../services/domain/systemd-service.js';
import { TaskManagerService } from '../services/domain/taskmanager-service.js';
import { FilesService } from '../services/domain/files-service.js';
import { TerminalService } from '../services/domain/terminal-service.js';
import { FleetService } from '../services/domain/fleet-service.js';
import { NetworkAdminService, FirewallAdminService, SecurityAdminService, WebServerAdminService, PackagesAdminService, CronAdminService, LogsAdminService, StorageAdminService } from '../services/domain/admin/index.js';
import { terminalRoutes } from '../routes/terminal.js';
import { systemRoutes } from '../routes/system.js';
import { fileRoutes } from '../routes/files.js';
import { taskManagerRoutes } from '../routes/taskmanager.js';
import { dockerRoutes } from '../routes/docker.js';
import { containerFileRoutes } from '../routes/container-files.js';
import { servicesRoutes } from '../routes/services.js';
import { serverAdminRoutes } from '../routes/serveradmin.js';
import { sessionRoutes } from '../routes/sessions.js';
import { wallpaperRoutes } from '../routes/wallpapers.js';
import { glanceRoutes } from '../routes/glance.js';

const HostSchema = z.object({
  id: z.string().regex(/^u[1-9]\d*-h[1-9]\d*$/), name: z.string().max(160),
  host: z.string().min(1).max(255), port: z.number().int().min(1).max(65535),
  username: z.string().min(1).max(120), authMethod: z.enum(['password', 'privateKey']),
  password: z.string().optional(), privateKeyPath: z.string().optional(),
}).strict();

export function ownsServer(user: string, serverId: string): boolean {
  return /^[1-9]\d*$/.test(user) && new RegExp(`^u${user}-h[1-9]\\d*$`).test(serverId);
}

export async function createCaptainApp(token: string, dataDir: string) {
  if (token.length < 32) throw new Error('Internal bridge token is required');
  const app = Fastify({ logger: false, bodyLimit: 32 * 1024 * 1024 });
  const container = new ServiceContainer();
  const ssh = new ConnectionManager('ssh');
  const parser = new ParsingPipeline('parser');
  const sessions = new SessionStore('session-store', dataDir);
  const configs = new Map<string, ServerConfig>();
  const activity = new Map<string, number>();
  const connecting = new Map<string, Promise<void>>();
  const fleet = new FleetService('fleet', async () => [...configs.values()]);
  const services = {
    docker: new DockerService('docker'), system: new SystemService('system'),
    systemd: new SystemdService('systemd'), tasks: new TaskManagerService('taskmanager'),
    files: new FilesService('files'), terminal: new TerminalService('terminal'),
    network: new NetworkAdminService('network-admin'), firewall: new FirewallAdminService('firewall-admin'),
    security: new SecurityAdminService('security-admin'), webServer: new WebServerAdminService('webserver-admin'),
    packages: new PackagesAdminService('packages-admin'), cron: new CronAdminService('cron-admin'),
    logs: new LogsAdminService('logs-admin'), storage: new StorageAdminService('storage-admin'),
  };
  container.register('command-policy', new CommandPolicy('command-policy'));
  container.register('ssh', ssh);
  container.register('parser', parser);
  container.register('orchestrator', new CommandOrchestrator('orchestrator'));
  container.register('session-store', sessions);
  container.register('fleet', fleet);
  for (const service of Object.values(services)) container.register(service.name, service);
  await container.boot();
  for (const deterministic of allParsers) parser.registerParser(deterministic);

  app.addHook('onRequest', async (req, reply) => {
    if (req.url === '/health') return;
    const supplied = String(req.headers['x-fierfly-token'] || '');
    if (Buffer.byteLength(supplied) !== Buffer.byteLength(token) || !timingSafeEqual(Buffer.from(supplied), Buffer.from(token))) {
      return reply.code(401).send({ error: 'Unauthorized bridge' });
    }
    const user = String(req.headers['x-captain-user'] || '');
    if (!/^[1-9]\d*$/.test(user)) return reply.code(403).send({ error: 'Missing platform user' });
    const scoped = req.url.match(/^\/(?:api\/(?:servers|sessions)|ws\/(?:terminal|docker-install))\/([^/?]+)/);
    if (scoped && !ownsServer(user, scoped[1])) return reply.code(403).send({ error: 'Server access denied' });
    if (scoped) activity.set(scoped[1], Date.now());
  });
  await app.register(websocket);
  await app.register(multipart, { limits: { fileSize: 512 * 1024 * 1024 } });
  app.get('/health', async () => ({ status: 'ok', desktop: 'fierfly', ai: false }));
  app.post('/captain/host', async (req, reply) => {
    const result = HostSchema.safeParse(req.body);
    if (!result.success || !ownsServer(String(req.headers['x-captain-user']), result.data.id)) {
      return reply.code(400).send({ error: 'Invalid platform host' });
    }
    const previous = configs.get(result.data.id);
    if (previous && JSON.stringify(previous) !== JSON.stringify(result.data)) {
      await connecting.get(result.data.id)?.catch(() => {});
      await ssh.disconnect(result.data.id);
    }
    configs.set(result.data.id, result.data);
    activity.set(result.data.id, Date.now());
    return { success: true };
  });
  async function ensureConnection(id: string) {
    if (ssh.getState(id).status === 'connected') return;
    const config = configs.get(id);
    if (!config) throw new Error('请从主机管理重新打开桌面');
    let pending = connecting.get(id);
    if (!pending) {
      pending = ssh.connect(config).finally(() => connecting.delete(id));
      connecting.set(id, pending);
    }
    await pending;
  }
  app.addHook('preHandler', async (req) => {
    const match = req.url.match(/^\/(?:api\/servers\/([^/]+)\/(?:docker|system|files|taskmanager|services|terminal|admin)|ws\/(?:terminal|docker-install)\/([^/?]+))/);
    if (match) await ensureConnection(match[1] || match[2]);
  });
  app.get('/api/servers', async (req) => [...configs.values()]
    .filter(config => ownsServer(String(req.headers['x-captain-user']), config.id))
    .map(({ password: _password, privateKeyPath: _key, passphrase: _phrase, ...config }) => ({ ...config, state: ssh.getState(config.id) })));
  app.post<{ Params: { id: string } }>('/api/servers/:id/connect', async (req) => {
    await ensureConnection(req.params.id); return ssh.getState(req.params.id);
  });
  app.post<{ Params: { id: string } }>('/api/servers/:id/disconnect', async (req) => {
    await ssh.disconnect(req.params.id); return { success: true };
  });
  app.get<{ Params: { id: string } }>('/api/servers/:id/status', async (req) => ssh.getState(req.params.id));
  await app.register(terminalRoutes, { terminalService: services.terminal });
  await app.register(systemRoutes, { systemService: services.system });
  await app.register(fileRoutes, { filesService: services.files });
  await app.register(taskManagerRoutes, { taskManagerService: services.tasks });
  await app.register(dockerRoutes, { connectionManager: ssh, dockerService: services.docker });
  await app.register(containerFileRoutes, { connectionManager: ssh });
  await app.register(servicesRoutes, { systemdService: services.systemd });
  await app.register(serverAdminRoutes, services);
  await app.register(sessionRoutes, { sessionStore: sessions, connectionManager: ssh, platformScoped: true });
  await app.register(wallpaperRoutes, { platformDataDir: dataDir });
  await app.register(glanceRoutes);
  app.get('/api/fleet/overview', async (req, reply) => {
    const ids = new Set([...configs.keys()].filter(id => ownsServer(String(req.headers['x-captain-user']), id)));
    const result = await fleet.getOverview(ids);
    if (!result.ok) return reply.code(502).send({ success: false, error: 'Fleet overview unavailable' });
    return { success: true, data: result.data };
  });
  app.get('/api/llm/config', async () => ({ success: true, data: { provider: 'none', model: '', hasApiKey: false, keySource: null } }));
  app.get('/api/dynamic-ui/apps', async () => ({ apps: [] }));
  app.get('/api/llm/status', async () => ({ configured: false, provider: 'none', enabled: false }));
  app.get('/api/apps', async () => ({ apps: [] }));
  app.setErrorHandler((error, _req, reply) => {
    const failure = error as { statusCode?: number; message?: string };
    reply.code(failure.statusCode || 502).send({ error: failure.statusCode && failure.statusCode < 500 ? failure.message : '主机连接或操作失败，请检查连接及远端权限后重试' });
  });
  const timer = setInterval(() => {
    for (const [id, time] of activity) if (Date.now() - time > 30 * 60_000) {
      void ssh.disconnect(id); configs.delete(id); activity.delete(id);
    }
  }, 60_000);
  timer.unref();
  app.addHook('onClose', async () => { clearInterval(timer); configs.clear(); await container.shutdown(); });
  return app;
}
