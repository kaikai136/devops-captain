// M-CAPTAIN.1: integration boundary, no real SSH connections.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCaptainApp } from '../../src/captain/app.js';
import { createEmptySessionState } from 'fierfly-shared/schemas/session';

describe('platform bridge', () => {
  let app: Awaited<ReturnType<typeof createCaptainApp>>;
  let directory: string;
  const headers = { 'x-fierfly-token': 't'.repeat(64), 'x-captain-user': '1' };
  beforeAll(async () => { directory = await mkdtemp(join(tmpdir(), 'captain-bridge-')); app = await createCaptainApp(headers['x-fierfly-token'], directory); });
  afterAll(async () => { await app?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });
  it('requires the internal key and rejects another user server', async () => {
    expect((await app.inject('/api/servers')).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/servers/u2-h1/files', headers })).statusCode).toBe(403);
  });
  it('does not return host secrets or another users hosts', async () => {
    const host = { id: 'u1-h7', name: 'test', host: '192.0.2.5', port: 22, username: 'test', authMethod: 'password', password: 'secret-for-test' };
    expect((await app.inject({ method: 'POST', url: '/captain/host', headers, payload: host })).statusCode).toBe(200);
    const result = await app.inject({ url: '/api/servers', headers });
    expect(result.body).not.toContain('secret-for-test');
    expect(result.json()[0].id).toBe('u1-h7');
    expect((await app.inject({ url: '/api/servers', headers: { ...headers, 'x-captain-user': '2' } })).json()).toEqual([]);
  });
  it('isolates persisted desktop sessions', async () => {
    const state = createEmptySessionState('u1-h7');
    expect((await app.inject({ method: 'PUT', url: '/api/sessions/u1-h7', headers, payload: state })).statusCode).toBe(204);
    expect((await app.inject({ url: '/api/sessions', headers })).json()).toHaveLength(1);
    expect((await app.inject({ url: '/api/sessions', headers: { ...headers, 'x-captain-user': '2' } })).json()).toEqual([]);
    expect((await app.inject({ url: '/api/sessions/u1-h7', headers: { ...headers, 'x-captain-user': '2' } })).statusCode).toBe(403);
  });
  it('limits fleet aggregation to the current users hosts', async () => {
    const own = (await app.inject({ url: '/api/fleet/overview', headers })).json();
    expect(own.data.servers.map((server: { id: string }) => server.id)).toEqual(['u1-h7']);
    expect((await app.inject({ url: '/api/fleet/overview', headers: { ...headers, 'x-captain-user': '2' } })).json().data.servers).toEqual([]);
  });
  it('does not enable AI or local credential management routes', async () => {
    expect((await app.inject({ method: 'PUT', url: '/api/llm/config', headers, payload: {} })).statusCode).toBe(404);
    expect((await app.inject({ url: '/api/llm/config', headers })).json().data.provider).toBe('none');
    expect((await app.inject({ url: '/api/ssh-keys', headers })).statusCode).toBe(404);
  });
  it('isolates custom wallpaper files and rejects active SVG uploads', async () => {
    const upload = (filename: string) => app.inject({ method: 'POST', url: '/api/wallpapers/upload',
      headers: { ...headers, 'content-type': 'multipart/form-data; boundary=captain-test' },
      payload: `--captain-test\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: image/png\r\n\r\nimage-test-bytes\r\n--captain-test--\r\n` });
    expect((await upload('test.png')).statusCode).toBe(201);
    expect((await app.inject({ url: '/api/wallpapers/user/test.png', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/wallpapers/user/test.png', headers: { ...headers, 'x-captain-user': '2' } })).statusCode).toBe(404);
    expect((await upload('test.svg')).statusCode).toBe(400);
  });
});
