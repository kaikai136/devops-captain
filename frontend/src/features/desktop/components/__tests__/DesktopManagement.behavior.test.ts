import { readFileSync } from 'node:fs';
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc';
import * as ts from 'typescript';
import * as Vue from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const scopes: Vue.EffectScope[] = [];
afterEach(() => scopes.splice(0).forEach(scope => scope.stop()));
async function setup(name: 'DesktopFileTools' | 'DesktopSystem') {
  const { descriptor } = parse(readFileSync(new URL(`../${name}.vue`, import.meta.url), 'utf8'));
  const script = compileScript(descriptor, { id: name });
  expect(compileTemplate({ source: descriptor.template!.content, filename: name, id: name, compilerOptions: { bindingMetadata: script.bindings } }).errors).toEqual([]);
  const api = { desktopFileOperation: vi.fn().mockResolvedValue({ items: [] }), desktopSystemOperation: vi.fn().mockResolvedValue({}) };
  const confirm = vi.fn().mockResolvedValue(undefined); const prompt = vi.fn().mockResolvedValue({ value: '/dev/sdb1' });
  let unmount = () => {};
  const require = (path: string) => {
    if (path === 'vue') return { ...Vue, onBeforeUnmount: (fn: () => void) => { unmount = fn; } };
    if (path === 'element-plus') return { ElMessageBox: { confirm, prompt } };
    if (path.endsWith('/api/desktop')) return api;
    return {};
  };
  const exports: any = {};
  new Function('require', 'exports', ts.transpileModule(script.content, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText)(require, exports);
  const props = Vue.reactive({ host: { id: 10, name: 'host-ten' }, visible: true, initialPaths: ['/data/a'], initialDirectory: '/data', mode: 'tools' });
  const scope = Vue.effectScope(); scopes.push(scope); const emit = vi.fn();
  const state: any = scope.run(() => exports.default.setup(props, { expose: vi.fn(), emit }));
  await Vue.nextTick(); await Promise.resolve();
  api.desktopSystemOperation.mockClear();
  return { state, props, api, confirm, prompt, emit, unmount: () => unmount() };
}
describe('desktop management actions', () => {
  it('uses the exact file selection shown in the confirmation and prevents double submit', async () => {
    const { state, api, confirm } = await setup('DesktopFileTools');
    let approve!: () => void;
    confirm.mockReturnValue(new Promise<void>(resolve => { approve = resolve; }));
    const pending = state.run('trash');
    state.paths.value = '/data/changed';
    await state.run('trash');
    expect(confirm).toHaveBeenCalledTimes(1); expect(api.desktopFileOperation).not.toHaveBeenCalled();
    approve(); await pending;
    expect(api.desktopFileOperation).toHaveBeenCalledWith(10, { action: 'trash', path: '/data/a' });
  });
  it('cancelling does not mutate and a closed window cannot execute a pending confirmation', async () => {
    const { state, api, confirm, unmount } = await setup('DesktopFileTools');
    confirm.mockRejectedValueOnce('cancel'); await state.run('trash');
    expect(api.desktopFileOperation).not.toHaveBeenCalled(); expect(state.error.value).toBe('');
    let approve!: () => void;
    confirm.mockReturnValue(new Promise<void>(resolve => { approve = resolve; }));
    const pending = state.run('trash'); unmount(); approve(); await pending;
    expect(api.desktopFileOperation).not.toHaveBeenCalled();
  });
  it('refreshes the file list after a partially successful batch and exposes failure', async () => {
    const { state, api, emit } = await setup('DesktopFileTools');
    state.paths.value = '/data/a\n/data/b';
    api.desktopFileOperation.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('Permission denied'));
    await state.run('trash');
    expect(emit).toHaveBeenCalledWith('changed'); expect(state.error.value).toContain('已移入 1 项');
  });
  it('sends device confirmation and retains the exact selected device', async () => {
    const { state, api, prompt } = await setup('DesktopSystem');
    state.form.value.device = '/dev/sdb1';
    await state.execute('format-partition');
    expect(prompt).toHaveBeenCalledOnce();
    expect(api.desktopSystemOperation).toHaveBeenCalledWith(10, expect.objectContaining({ action: 'format-partition', device: '/dev/sdb1', confirmDevice: '/dev/sdb1' }));
  });
  it('does not issue system changes after switching hosts', async () => {
    const { state, props, api, confirm } = await setup('DesktopSystem');
    let approve!: () => void;
    confirm.mockReturnValue(new Promise<void>(resolve => { approve = resolve; }));
    const pending = state.execute('ntp-enable'); props.host.id = 20; approve(); await pending;
    expect(api.desktopSystemOperation).not.toHaveBeenCalled(); expect(state.busy.value).toBe(false);
  });
});
