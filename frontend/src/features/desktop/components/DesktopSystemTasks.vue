<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { ElMessageBox } from 'element-plus';
import AppIcon from '@shared/components/AppIcon.vue';
import { formatMonitorBytes } from '@features/hosts/composables/useHostMonitor';
import type { TerminalHost } from '@features/terminal/types';
import { controlDesktopService, getDesktopProcesses, getDesktopServices, terminateDesktopProcess, desktopSystemOperation, type DesktopList, type DesktopProcess, type DesktopService } from '../api/desktop';
import { useDesktopResource } from '../composables/useDesktopResource';

const props = defineProps<{ host: TerminalHost; visible: boolean; kind: 'processes' | 'services' }>();
const emit = defineEmits<{ navigate: [app: 'processes' | 'services' | 'monitor'] }>();
const search = ref('');
const filter = ref('all');
const interval = ref(10);
const busy = ref(false);
const actionError = ref('');
const message = ref('');
const detail = ref('');
const processSort = ref<'cpu' | 'memory' | 'pid'>('cpu');
const isProcess = computed(() => props.kind === 'processes');
const { data, loading, error, updatedAt, refresh } = useDesktopResource<DesktopList<DesktopProcess | DesktopService>>(
  computed(() => props.host.id), computed(() => props.visible),
  (host, options) => isProcess.value ? getDesktopProcesses(host, options) : getDesktopServices(host, options), interval,
);
const processes = computed(() => (data.value?.items as DesktopProcess[] ?? []).filter(item => `${item.name} ${item.pid} ${item.user}`.toLowerCase().includes(search.value.toLowerCase())).sort((a, b) => processSort.value === 'pid' ? a.pid - b.pid : processSort.value === 'memory' ? b.memoryBytes - a.memoryBytes : b.cpuPercent - a.cpuPercent));
const services = computed(() => (data.value?.items as DesktopService[] ?? []).filter(item => `${item.name} ${item.description}`.toLowerCase().includes(search.value.toLowerCase()) && (filter.value === 'all' || item.active === filter.value)));
let disposed = false;
async function showProcess(target: DesktopProcess) {
  if (busy.value || !props.visible) return;
  busy.value = true; actionError.value = ''; detail.value = '';
  const hostId = props.host.id;
  try {
    const result = await desktopSystemOperation(hostId, { action: 'process-info', pid: target.pid, startedAt: target.startedAt });
    if (!disposed && props.host.id === hostId) detail.value = result.text || '';
  } catch (reason) { actionError.value = (reason as Error).message; }
  finally { busy.value = false; }
}
async function execute(target: DesktopProcess | DesktopService, action: 'terminate' | 'kill' | 'start' | 'stop' | 'restart') {
  if (busy.value || !props.visible) return;
  busy.value = true; actionError.value = ''; message.value = '';
  const id = props.host.id;
  const label = { terminate: '终止', kill: '强制结束（SIGKILL）', start: '启动', stop: '停止', restart: '重启' }[action];
  try {
    await ElMessageBox.confirm(`在「${props.host.name}」上${label}「${target.name}」${'pid' in target ? `（PID ${target.pid}）` : ''}？${action === 'start' ? '' : '这可能中断正在运行的业务。'}`, `${label}${isProcess.value ? '进程' : '服务'}`, { type: 'warning', confirmButtonText: `确认${label}`, cancelButtonText: '取消', closeOnClickModal: false });
    if (disposed || !props.visible || props.host.id !== id) return;
    if ((action === 'terminate' || action === 'kill') && 'pid' in target) await terminateDesktopProcess(id, target, action === 'kill' ? 'KILL' : 'TERM');
    else if (action !== 'terminate' && action !== 'kill' && !('pid' in target)) await controlDesktopService(id, target.name, action);
    if (!disposed && props.host.id === id) { message.value = `${label}请求已完成，请查看刷新后的状态`; await refresh(); }
  } catch (reason) {
    if (!disposed && reason !== 'cancel' && reason !== 'close') actionError.value = (reason as Error).message || '操作失败';
  } finally { busy.value = false; }
}
defineExpose({ busy });
onBeforeUnmount(() => { disposed = true; });
</script>

<template>
  <div class="desktop-task-manager">
    <aside class="desktop-app-sidebar" aria-label="任务管理器导航">
      <button :class="{ active: isProcess }" @click="emit('navigate', 'processes')"><AppIcon name="cpu" :size="19" />进程</button>
      <button @click="emit('navigate', 'monitor')"><AppIcon name="gauge" :size="19" />性能</button>
      <button :class="{ active: !isProcess }" @click="emit('navigate', 'services')"><AppIcon name="settings" :size="19" />服务</button>
    </aside>
    <section class="desktop-resource-panel">
    <header class="desktop-panel-heading"><div><h2>{{ isProcess ? '进程管理' : '服务管理' }}</h2><p>{{ isProcess ? '按 CPU 或内存排序查看进程；终止时发送 SIGTERM' : '查看已加载的 systemd 服务；操作使用当前 SSH 用户权限' }}</p></div><button :disabled="loading || busy" @click="refresh"><AppIcon name="refresh" :size="16" />{{ loading ? '读取中' : '刷新' }}</button></header>
    <div class="desktop-resource-toolbar"><input v-model="search" :aria-label="isProcess ? '搜索进程' : '搜索服务'" :placeholder="isProcess ? '搜索进程名称、PID 或用户' : '搜索服务名称或描述'" />
      <select v-if="isProcess" v-model="processSort" aria-label="进程排序"><option value="cpu">CPU 占用</option><option value="memory">内存占用</option><option value="pid">PID</option></select>
      <select v-else v-model="filter" aria-label="服务状态"><option value="all">全部状态</option><option value="active">运行中</option><option value="inactive">未运行</option><option value="failed">失败</option></select>
      <select v-model.number="interval" aria-label="自动刷新"><option :value="0">手动刷新</option><option :value="10">每 10 秒</option><option :value="30">每 30 秒</option><option :value="60">每 60 秒</option></select>
    </div>
    <p v-if="error || actionError" class="desktop-error" role="alert">{{ actionError || error }}{{ error && data ? '（保留上次数据）' : '' }}</p><p v-if="message" class="desktop-success" role="status">{{ message }}</p>
    <div class="desktop-table-scroll"><table class="desktop-data-table" v-if="isProcess"><thead><tr><th>PID / 父进程</th><th>进程</th><th>用户</th><th>CPU</th><th>内存</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="item in processes" :key="`${item.pid}-${item.startedAt}`"><td>{{ item.pid }} / {{ item.ppid }}</td><td :title="`启动于 ${item.startedAt}`">{{ item.name }}</td><td>{{ item.user }}</td><td>{{ item.cpuPercent.toFixed(1) }}%</td><td>{{ formatMonitorBytes(item.memoryBytes) }}<small>{{ item.memoryPercent.toFixed(1) }}%</small></td><td>{{ item.state }}</td><td class="desktop-row-actions"><button :disabled="busy" @click="showProcess(item)">详情</button><button class="desktop-danger-link" :disabled="busy || item.pid <= 1" @click="execute(item, 'terminate')">终止</button><button class="desktop-danger-link" :disabled="busy || item.pid <= 1" @click="execute(item, 'kill')">强制结束</button></td></tr></tbody></table>
    <table v-else class="desktop-data-table"><thead><tr><th>服务名称</th><th>状态</th><th>描述</th><th>操作</th></tr></thead><tbody><tr v-for="item in services" :key="item.name"><td>{{ item.name }}<small>{{ item.load }}</small></td><td><span class="desktop-state-badge" :class="item.active">{{ item.active }}</span><small>{{ item.state }}</small></td><td>{{ item.description }}</td><td class="desktop-row-actions"><button :disabled="busy || item.active === 'active'" @click="execute(item, 'start')">启动</button><button :disabled="busy || item.active !== 'active'" @click="execute(item, 'stop')">停止</button><button :disabled="busy" @click="execute(item, 'restart')">重启</button></td></tr></tbody></table>
    <p v-if="!loading && !(isProcess ? processes.length : services.length)" class="desktop-empty">{{ error && !data ? '数据未能加载，请重试' : '没有匹配的记录' }}</p></div>
    <details v-if="detail" open><summary>进程详情</summary><pre class="desktop-command-output">{{ detail }}</pre></details><footer class="desktop-resource-footer"><span>{{ isProcess ? processes.length : services.length }} 条{{ data?.truncated ? ' · 仅显示前 500 条' : '' }}</span><span>{{ updatedAt ? `更新于 ${new Date(updatedAt).toLocaleTimeString('zh-CN')}` : '等待加载' }}</span></footer>
  </section>
  </div>
</template>
