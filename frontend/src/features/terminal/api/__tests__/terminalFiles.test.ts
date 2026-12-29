import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiResponseError } from '../../../../api';
import { updateTerminalFileContent, uploadTerminalFile } from '../terminal';

afterEach(() => vi.unstubAllGlobals());

describe('terminal chunk uploads', () => {
  it('keeps offsets above 4 GiB and sends only one slice per request', async () => {
    const size = 2 ** 32 + 7;
    const slice = vi.fn((start: number, end: number) => new Blob([String(end - start)]));
    const file = { name: 'test.bin', size, slice } as unknown as File;
    let written = 0;
    vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
      expect(url).toContain('/files/upload/chunk/');
      if (options.body instanceof FormData) {
        expect(options.body.get('token')).toBe(String(written));
        written += Number(await (options.body.get('file') as Blob).text());
      }
      return Response.json({ token: String(written), size: written, protocol: 'sftp' });
    });
    const result = await uploadTerminalFile(7, { directory: '/tmp', filename: file.name, relativePath: '', file });
    expect(slice).toHaveBeenCalledTimes(513);
    expect(slice).toHaveBeenLastCalledWith(2 ** 32, size);
    expect(result.size).toBe(size);
  });
});

describe('terminal file saves', () => {
  it('sends the baseline and explicit force flag in multipart form', async () => {
    const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ size: 3 }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    for (const force of [false, true]) {
      await updateTerminalFileContent(7, '/srv/test.txt', 'new', { expectedHash: 'a'.repeat(64), force });
      const [url, options] = fetch.mock.lastCall!;
      expect(url).toContain('/hosts/7/files/content/update/');
      expect(options.method).toBe('POST');
      expect(options.body.get('path')).toBe('/srv/test.txt');
      expect(options.body.get('expected_hash')).toBe('a'.repeat(64));
      expect(options.body.get('force')).toBe(String(force));
      expect(await options.body.get('file').text()).toBe('new');
    }
  });

  it('preserves the conflict status and machine-readable code', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'file_changed', error: 'changed' }), { status: 409 })));
    const saving = updateTerminalFileContent(7, '/srv/test.txt', 'new', { expectedHash: 'a'.repeat(64) });
    await expect(saving).rejects.toBeInstanceOf(ApiResponseError);
    await expect(saving).rejects.toMatchObject({ status: 409, payload: { code: 'file_changed' } });
  });
});
