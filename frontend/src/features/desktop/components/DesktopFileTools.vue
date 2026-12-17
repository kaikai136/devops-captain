<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import type { TerminalHost } from '@features/terminal/types';
import { formatMonitorBytes } from '@features/hosts/composables/useHostMonitor';
import { desktopFileOperation, type DesktopFileResult } from '../api/desktop';
const props = defineProps<{ host: TerminalHost; visible: boolean; mode?: 'trash' | 'tools'; initialPaths?: string[]; initialDirectory?: string }>();
const emit = defineEmits<{ changed: []; open: [entry: DesktopFileResult] }>();
const tab = ref(props.mode === 'trash' ? 'trash-list' : 'search');
const paths = ref(''); const directory = ref('~'); const query = ref(''); const target = ref(''); const url = ref('');
const items = ref<DesktopFileResult[]>([]); const busy = ref(false); const error = ref(''); const message = ref(''); const truncated = ref(false);
let disposed = false;
const labels: Record<string, string> = { search: '递归搜索', 'trash-list': '回收站', trash: '移入回收站', compress: '压缩 ZIP', extract: '解压缩', download: '远程下载', 'trash-restore': '还原', 'trash-delete': '永久删除' };
const selectedPaths = computed(() => paths.value.split('\n').map(value => value.trim()).filter(Boolean));
watch(() => [props.initialPaths, props.initialDirectory], () => { paths.value = (props.initialPaths ?? []).join('\n'); directory.value = props.initialDirectory || '~'; }, { immediate: true });
watch(tab, () => { items.value = []; error.value = ''; message.value = ''; if (tab.value === 'trash-list') void run('trash-list'); });
watch(() => props.visible, visible => { if (visible && tab.value === 'trash-list') void run('trash-list'); }, { immediate: true });
async function run(action = tab.value, entry?: DesktopFileResult) {
  if (busy.value || !props.visible) return;
  const hostId = props.host.id;
  const chosen = [...selectedPaths.value];
  const payload = { action, path: action === 'search' ? directory.value : chosen[0], paths: chosen, query: query.value, target: target.value, url: url.value, id: entry?.id };
  busy.value = true; error.value = ''; message.value = '';
  try {
    const mutation = !['search', 'trash-list'].includes(action);
    if (mutation) {
      const detail = action.startsWith('trash-') ? entry?.path : action === 'download' ? payload.target : chosen.join('\n');
      await ElMessageBox.confirm(`主机：${props.host.name}\n${labels[action]}：${detail || '未选择路径'}${payload.target && ['extract', 'compress'].includes(action) ? `\n目标：${payload.target}` : ''}${action === 'trash-delete' ? '\n此操作不可恢复。' : ''}`, labels[action], { type: 'warning', closeOnClickModal: false, confirmButtonText: '确认操作', cancelButtonText: '取消' });
    }
    if (disposed || !props.visible || props.host.id !== hostId) return;
    if (action === 'trash') {
      if (!chosen.length) throw new Error('请先选择文件');
      let completed = 0;
      try { for (const path of chosen) { await desktopFileOperation(hostId, { action, path }); completed++; } }
      catch (reason) { if (completed) emit('changed'); throw new Error(`已移入 ${completed} 项；${(reason as Error).message}`); }
      message.value = `已移入回收站 ${completed} 项`; emit('changed');
    } else {
      const result = await desktopFileOperation(hostId, payload);
      if (disposed || props.host.id !== hostId) return;
      if (result.items) { items.value = result.items; truncated.value = Boolean(result.truncated); message.value = result.skipped ? `有 ${result.skipped} 个目录无权读取` : ''; }
      if (mutation) { message.value = `${labels[action]}完成${result.path ? `：${result.path}` : ''}`; emit('changed'); }
      if (action === 'trash-restore' || action === 'trash-delete') items.value = (await desktopFileOperation(hostId, { action: 'trash-list' })).items ?? [];
    }
  } catch (reason) { if (!disposed && reason !== 'cancel' && reason !== 'close') error.value = (reason as Error).message || '操作失败'; }
  finally { busy.value = false; }
}
defineExpose({ busy });
onBeforeUnmount(() => { disposed = true; });
</script>
<template>
  <section class="desktop-resource-panel desktop-file-tools">
    <header class="desktop-panel-heading"><div><h2>文件工具</h2><p>{{ host.name }} · 回收站按登录账户隔离</p></div><button v-if="tab === 'trash-list'" :disabled="busy" @click="run()">刷新</button></header>
    <nav class="desktop-resource-tabs"><button v-for="action in ['search', 'trash-list', 'trash', 'compress', 'extract', 'download']" :key="action" :class="{ active: tab === action }" :disabled="busy" @click="tab = action">{{ labels[action] }}</button></nav>
    <form v-if="tab !== 'trash-list'" class="desktop-tool-form" @submit.prevent="run()">
      <template v-if="tab === 'search'"><label>搜索目录<input v-model="directory" required placeholder="/home" /></label><label>文件名包含<input v-model="query" required maxlength="100" /></label></template>
      <label v-else-if="tab !== 'download'">{{ tab === 'extract' ? '压缩包路径' : '源路径（每行一个）' }}<textarea v-model="paths" required rows="3" /></label>
      <label v-if="['compress', 'extract', 'download'].includes(tab)">目标{{ tab === 'extract' ? '新目录' : '新文件' }}<input v-model="target" required :placeholder="tab === 'compress' ? '/home/archive.zip' : '/home/output'" /></label>
      <label v-if="tab === 'download'">下载地址<input v-model="url" type="url" required placeholder="https://…" /></label>
      <p class="desktop-muted" v-if="tab === 'extract'">支持 ZIP / TAR / TAR.GZ；解压到新目录，不覆盖已有文件，不接受链接或越界条目。</p>
      <p class="desktop-muted" v-if="tab === 'compress'">ZIP 压缩上限 1 GiB / 10000 项，不跟随符号链接。</p>
      <p class="desktop-muted" v-if="tab === 'download'">由目标主机下载，单文件上限 100 MiB；支持 HTTP / HTTPS。</p>
      <button class="desktop-primary-button" :disabled="busy">{{ busy ? '处理中…' : labels[tab] }}</button>
    </form>
    <p v-if="error" role="alert" class="desktop-error">{{ error }}</p><p v-if="message" role="status" class="desktop-success">{{ message }}</p>
    <div v-if="['search', 'trash-list'].includes(tab)" class="desktop-table-scroll"><table class="desktop-data-table"><thead><tr><th>名称 / 路径</th><th>大小</th><th v-if="tab === 'trash-list'">删除时间</th><th>操作</th></tr></thead><tbody><tr v-for="item in items" :key="item.id || item.path"><td>{{ item.name }}<small>{{ item.path }}</small></td><td>{{ item.directory ? '目录' : formatMonitorBytes(item.size) }}</td><td v-if="tab === 'trash-list'">{{ new Date(item.deletedAt!).toLocaleString() }}</td><td class="desktop-row-actions"><template v-if="tab === 'trash-list'"><button :disabled="busy" @click="run('trash-restore', item)">还原</button><button :disabled="busy" class="desktop-danger-link" @click="run('trash-delete', item)">永久删除</button></template><button v-else @click="emit('open', item)">打开</button></td></tr></tbody></table><p v-if="!items.length && !busy" class="desktop-empty">暂无记录</p></div>
    <small v-if="truncated" class="desktop-muted">结果已截断，请缩小目录或搜索范围。</small>
  </section>
</template>
