<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import type { TerminalHost } from '@features/terminal/types';
import { formatMonitorBytes } from '@features/hosts/composables/useHostMonitor';
import { desktopSystemOperation, type DesktopBlockDevice, type DesktopSystemResult } from '../api/desktop';
const props = defineProps<{ host: TerminalHost; visible: boolean; initialTab?: string }>();
const tab = ref(props.initialTab || 'overview');
const data = ref<DesktopSystemResult>({}); const output = ref(''); const error = ref(''); const busy = ref(false); const search = ref('');
const form = ref({ interface: '', dns: '', zone: 'Asia/Shanghai', domain: 'example.com', service: '', device: '', target: '/mnt/data', size: 512, operation: 'mount' });
let disposed = false;
const tabs: Record<string, string> = { overview: '系统概览', network: 'DNS', clock: '时间与时区', storage: '磁盘与挂载', swap: 'Swap / 内存盘', 'startup-list': '启动项', journal: '系统日志' };
const actions: Record<string, string> = { 'dns-set': '应用 DNS', 'timezone-set': '设置时区', 'ntp-enable': '启用网络校时', 'memory-release': '释放文件缓存', 'startup-enable': '启用开机启动', 'startup-disable': '禁用开机启动', mount: '挂载分区', unmount: '卸载挂载点', 'tmpfs-create': '创建内存盘', 'swap-create': '创建并启用 Swap', 'swap-enable': '启用桌面 Swap', 'swap-disable': '停用桌面 Swap', 'format-partition': '初始化新分区（ext4）', 'expand-ext4': '扩展 ext4 文件系统' };
const devices = computed(() => {
  const flatten = (items: DesktopBlockDevice[]): DesktopBlockDevice[] => items.flatMap(item => [item, ...flatten(item.children ?? [])]);
  return flatten(data.value.devices ?? []);
});
const units = computed(() => (data.value.items ?? []).filter(item => item.name.toLowerCase().includes(search.value.toLowerCase())));
function readAction() { return ['network', 'clock', 'swap'].includes(tab.value) ? 'overview' : tab.value; }
async function load() {
  if (busy.value || !props.visible) return;
  busy.value = true; error.value = ''; output.value = '';
  const hostId = props.host.id;
  try {
    const result = await desktopSystemOperation(hostId, { action: readAction(), service: form.value.service });
    if (!disposed && props.host.id === hostId) { data.value = result; if (result.timezone) form.value.zone = result.timezone; }
  } catch (reason) { if (!disposed) error.value = (reason as Error).message; }
  finally { busy.value = false; }
}
async function execute(action: string, service = form.value.service) {
  if (busy.value || !props.visible) return;
  const hostId = props.host.id;
  const payload: Record<string, unknown> = { action, interface: form.value.interface, addresses: form.value.dns.split(/[\s,]+/).filter(Boolean), zone: form.value.zone, name: form.value.domain, service, device: form.value.device, target: form.value.target, size: Number(form.value.size) };
  const details = action === 'dns-set' ? `${payload.interface} → ${(payload.addresses as string[]).join(', ')}` : action === 'timezone-set' ? String(payload.zone) : action.startsWith('startup-') ? service : ['mount', 'unmount', 'tmpfs-create'].includes(action) ? `${payload.device || ''} → ${payload.target}` : action.includes('swap') ? `/var/lib/devops-captain/desktop.swap · ${payload.size} MiB` : String(payload.device || '');
  busy.value = true; error.value = ''; output.value = '';
  try {
    if (action !== 'dns-test') {
      if (['format-partition', 'expand-ext4'].includes(action)) {
        const confirmation = await ElMessageBox.prompt(`主机：${props.host.name}\n${actions[action]}：${payload.device}\n输入完整设备路径确认。初始化仅接受没有文件系统且未挂载的新分区。`, actions[action], { inputPlaceholder: '/dev/…', confirmButtonText: '确认操作', cancelButtonText: '取消', closeOnClickModal: false });
        payload.confirmDevice = confirmation.value;
      } else await ElMessageBox.confirm(`主机：${props.host.name}\n${actions[action]}\n${details}\n使用当前 SSH 用户权限执行，可能影响正在运行的服务。`, actions[action], { type: 'warning', confirmButtonText: '确认操作', cancelButtonText: '取消', closeOnClickModal: false });
    }
    if (disposed || !props.visible || props.host.id !== hostId) return;
    const result = await desktopSystemOperation(hostId, payload);
    if (!disposed && props.host.id === hostId) output.value = result.text || '操作完成，请刷新查看状态';
  } catch (reason) { if (!disposed && reason !== 'cancel' && reason !== 'close') error.value = (reason as Error).message || '操作失败'; }
  finally { busy.value = false; }
}
function downloadLog() {
  const url = URL.createObjectURL(new Blob([data.value.text || ''], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `host-${props.host.id}-journal.txt`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
watch([tab, () => props.visible], () => { if (props.visible) void load(); }, { immediate: true });
defineExpose({ busy });
onBeforeUnmount(() => { disposed = true; });
</script>
<template>
  <section class="desktop-resource-panel">
    <header class="desktop-panel-heading"><div><h2>系统管理</h2><p>{{ host.name }} · 使用当前 SSH 用户权限，不自动提权</p></div><button :disabled="busy" @click="load">刷新</button></header>
    <nav class="desktop-resource-tabs"><button v-for="(label, key) in tabs" :key="key" :disabled="busy" :class="{ active: tab === key }" @click="tab = key">{{ label }}</button></nav>
    <p v-if="error" class="desktop-error" role="alert">{{ error }}</p><pre v-if="output" class="desktop-command-output" role="status">{{ output }}</pre>
    <template v-if="tab === 'overview'"><dl class="desktop-info-list"><dt>主机时间</dt><dd>{{ data.time || '—' }}</dd><dt>时区</dt><dd>{{ data.timezone || '—' }}</dd><dt>GPU</dt><dd>{{ data.gpu || '未检测到 NVIDIA GPU 或 nvidia-smi' }}</dd></dl><h3>Swap</h3><pre class="desktop-command-output">{{ data.swap || '未启用 Swap' }}</pre><button :disabled="busy" @click="execute('memory-release')">释放文件缓存</button></template>
    <form v-if="tab === 'network'" class="desktop-tool-form" @submit.prevent="execute('dns-set')"><pre class="desktop-command-output">{{ data.dns || '未检测到 systemd-resolved' }}</pre><label>网卡<select v-model="form.interface" required><option value="" disabled>选择网卡</option><option v-for="item in data.interfaces || []" :key="item.ifname">{{ item.ifname }}</option></select></label><label>DNS 地址（空格分隔）<input v-model="form.dns" required placeholder="1.1.1.1 8.8.8.8" /></label><p class="desktop-muted">使用 resolvectl 设置运行时 DNS；网络重连或重启后可能由网络管理器恢复。</p><button :disabled="busy">应用 DNS</button><label>测试域名<input v-model="form.domain" /></label><button type="button" :disabled="busy" @click="execute('dns-test')">测试解析</button></form>
    <form v-if="tab === 'clock'" class="desktop-tool-form" @submit.prevent="execute('timezone-set')"><p>当前时间：{{ data.time }}</p><label>IANA 时区<input v-model="form.zone" required placeholder="Asia/Shanghai" /></label><button :disabled="busy">应用时区</button><button type="button" :disabled="busy" @click="execute('ntp-enable')">启用 NTP 自动校时</button></form>
    <template v-if="tab === 'storage'"><div class="desktop-table-scroll"><table class="desktop-data-table"><thead><tr><th>设备</th><th>类型</th><th>容量</th><th>文件系统</th><th>挂载点</th></tr></thead><tbody><tr v-for="item in devices" :key="item.path" @click="form.device = item.path"><td>{{ item.path }}</td><td>{{ item.type }}{{ item.ro ? ' · 只读' : '' }}</td><td>{{ formatMonitorBytes(Number(item.size)) }}</td><td>{{ item.fstype || '未格式化' }}</td><td>{{ item.mountpoint || '未挂载' }}</td></tr></tbody></table></div><form class="desktop-tool-form" @submit.prevent="execute(form.operation)"><div class="desktop-form-grid"><label>操作<select v-model="form.operation"><option v-for="action in ['mount', 'unmount', 'format-partition', 'expand-ext4']" :key="action" :value="action">{{ actions[action] }}</option></select></label><label>设备<input v-model="form.device" placeholder="/dev/sdb1" :required="form.operation !== 'unmount'" /></label><label>挂载点<input v-model="form.target" placeholder="/mnt/data" /></label></div><p class="desktop-muted">挂载为运行时设置；不修改 fstab。初始化仅支持空白分区；扩容仅调整已有 ext4 文件系统，不修改分区表。</p><button :disabled="busy">{{ actions[form.operation] }}</button></form><details><summary>完整挂载信息</summary><pre class="desktop-command-output">{{ data.mounts }}</pre></details></template>
    <template v-if="tab === 'swap'"><pre class="desktop-command-output">{{ data.swap || '未启用 Swap' }}</pre><form class="desktop-tool-form" @submit.prevent="execute('swap-create')"><label>容量（MiB）<input v-model.number="form.size" type="number" min="64" max="8192" required /></label><p class="desktop-muted">使用固定文件 /var/lib/devops-captain/desktop.swap；不会覆盖已有文件，不修改开机配置。</p><div class="desktop-row-actions"><button :disabled="busy">创建 Swap</button><button type="button" :disabled="busy" @click="execute('swap-enable')">启用已有 Swap</button><button type="button" :disabled="busy" @click="execute('swap-disable')">停用 Swap</button></div><label>内存盘挂载点<input v-model="form.target" /></label><button type="button" :disabled="busy" @click="execute('tmpfs-create')">创建 tmpfs 内存盘</button></form></template>
    <template v-if="tab === 'startup-list'"><input class="desktop-app-search" v-model="search" placeholder="搜索服务" /><div class="desktop-table-scroll"><table class="desktop-data-table"><thead><tr><th>服务</th><th>启动状态</th><th>操作</th></tr></thead><tbody><tr v-for="item in units" :key="item.name"><td>{{ item.name }}</td><td>{{ item.state }}</td><td class="desktop-row-actions"><button :disabled="busy" @click="execute('startup-enable', item.name)">启用</button><button :disabled="busy" @click="execute('startup-disable', item.name)">禁用</button></td></tr></tbody></table></div><small>调整开机启动设置，不立即启动或停止服务。</small></template>
    <template v-if="tab === 'journal'"><form class="desktop-resource-toolbar" @submit.prevent="load"><input v-model="form.service" placeholder="服务名称（可空，如 ssh.service）" /><button :disabled="busy">读取最近 300 行</button><button type="button" :disabled="!data.text" @click="downloadLog">导出当前日志</button></form><pre class="desktop-command-output">{{ data.text || '暂无日志' }}</pre></template>
  </section>
</template>
