import { readFileSync } from 'node:fs';
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc';
import * as ts from 'typescript';
import * as Vue from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const scopes: Vue.EffectScope[] = [];
afterEach(() => scopes.splice(0).forEach(scope => scope.stop()));

function setup(kind: 'processes' | 'services' = 'services') {
  const { descriptor } = parse(readFileSync(new URL('../DesktopSystemTasks.vue', import.meta.url), 'utf8'));
  const script = compileScript(descriptor, { id: 'desktop-system-test' });
  expect(compileTemplate({ source: descriptor.template!.content, filename: 'DesktopSystemTasks.vue', id: 'desktop-system-test', compilerOptions: { bindingMetadata: script.bindings } }).errors).toEqual([]);
  const api = { controlDesktopService: vi.fn().mockResolvedValue({}), terminateDesktopProcess: vi.fn().mockResolvedValue({}) };
  const confirm = vi.fn().mockResolvedValue(undefined);
  const resource = { data: Vue.ref({ items: [], truncated: false }), loading: Vue.ref(false), error: Vue.ref(''), updatedAt: Vue.ref(null), refresh: vi.fn().mockResolvedValue(undefined) };
  let unmount = () => {};
  const require = (path: string) => {
    if (path === 'vue') return { ...Vue, onBeforeUnmount: (fn: () => void) => { unmount = fn; } };
    if (path === 'element-plus') return { ElMessageBox: { confirm } };
    if (path.endsWith('/api/desktop')) return api;
    if (path.endsWith('/useDesktopResource')) return { useDesktopResource: () => resource };
    return {};
  };
  const js = ts.transpileModule(script.content, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports: any = {};
  new Function('require', 'exports', js)(require, exports);
  const props = Vue.reactive({ host: { id: 10, name: 'test-host' }, visible: true, kind });
  const scope = Vue.effectScope(); scopes.push(scope);
  const state: any = scope.run(() => exports.default.setup(props, { expose: vi.fn(), emit: vi.fn() }));
  return { state, api, props, confirm, resource, unmount: () => unmount() };
}

describe('desktop host action confirmation', () => {
  it('waits for confirmation and blocks repeated submissions', async () => {
    const { state, api, confirm, resource } = setup();
    let approve!: () => void;
    confirm.mockReturnValue(new Promise<void>(resolve => { approve = resolve; }));
    const pending = state.execute({ name: 'test.service' }, 'restart');
    await state.execute({ name: 'test.service' }, 'restart');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(api.controlDesktopService).not.toHaveBeenCalled();
    approve(); await pending;
    expect(api.controlDesktopService).toHaveBeenCalledWith(10, 'test.service', 'restart');
    expect(resource.refresh).toHaveBeenCalledOnce();
    expect(state.busy.value).toBe(false);
  });

  it('cancelling the dialog makes no remote changes', async () => {
    const { state, api, confirm, resource } = setup();
    confirm.mockRejectedValue('cancel');
    await state.execute({ name: 'test.service' }, 'stop');
    expect(api.controlDesktopService).not.toHaveBeenCalled();
    expect(resource.refresh).not.toHaveBeenCalled();
    expect(state.actionError.value).toBe('');
    expect(state.busy.value).toBe(false);
  });

  it('does not execute after the host changes, the window hides or the component unmounts', async () => {
    for (const change of ['host', 'hidden', 'unmount']) {
      const { state, api, confirm, props, unmount } = setup();
      let approve!: () => void;
      confirm.mockReturnValue(new Promise<void>(resolve => { approve = resolve; }));
      const pending = state.execute({ name: 'test.service' }, 'stop');
      if (change === 'host') props.host.id = 20;
      else if (change === 'hidden') props.visible = false;
      else unmount();
      approve(); await pending;
      expect(api.controlDesktopService).not.toHaveBeenCalled();
      expect(state.busy.value).toBe(false);
    }
  });

  it('preserves process identity and presents remote failures', async () => {
    const { state, api } = setup('processes');
    const process = { pid: 42, name: 'worker', startedAt: 'Wed Dec 16 10:20:00 2026' };
    api.terminateDesktopProcess.mockRejectedValue(new Error('Process has changed; refresh the list'));
    await state.execute(process, 'terminate');
    expect(api.terminateDesktopProcess).toHaveBeenCalledWith(10, process, 'TERM');
    expect(state.actionError.value).toContain('Process has changed');
    expect(state.busy.value).toBe(false);
  });
});
