import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue';

export function useDesktopResource<T>(hostId: Ref<number>, visible: Ref<boolean>, loader: (hostId: number, options: RequestInit) => Promise<T>, interval: Ref<number>) {
  const data = shallowRef<T | null>(null);
  const loading = ref(false);
  const error = ref('');
  const updatedAt = ref<number | null>(null);
  let controller: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  let disposed = false;
  function stop() { generation += 1; clearTimeout(timer); controller?.abort(); controller = null; loading.value = false; }
  async function refresh() {
    if (disposed || !visible.value) return;
    stop();
    const token = generation;
    const request = new AbortController();
    controller = request;
    loading.value = true;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; request.abort(); }, 30000);
    request.signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    try {
      const result = await loader(hostId.value, { signal: request.signal });
      if (token !== generation || disposed || request.signal.aborted) return;
      data.value = result; updatedAt.value = Date.now(); error.value = '';
    } catch (reason) {
      if (token === generation && !disposed) error.value = timedOut ? '读取超时，请重试' : (reason as Error).message || '读取失败';
    } finally {
      clearTimeout(timeout);
      if (token === generation && !disposed) {
        loading.value = false; controller = null;
        if (visible.value && interval.value > 0) timer = setTimeout(refresh, interval.value * 1000);
      }
    }
  }
  watch([hostId, visible, interval], ([id, enabled], previous) => {
    stop();
    if (!previous || id !== previous[0]) { data.value = null; error.value = ''; updatedAt.value = null; }
    if (enabled) void refresh();
  }, { immediate: true });
  onScopeDispose(() => { disposed = true; stop(); });
  return { data, loading, error, updatedAt, refresh };
}
