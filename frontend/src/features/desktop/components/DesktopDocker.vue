<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessageBox } from 'element-plus';
import AppIcon from '@shared/components/AppIcon.vue';
import { useDockerResources, type DockerResourceTab } from '@features/hosts/composables/useDockerResources';
import { containerActionLabels, useHostContainerOperations } from '@features/hosts/composables/useHostContainerOperations';
import { formatMonitorBytes } from '@features/hosts/composables/useHostMonitor';
import type { TerminalHost } from '@features/terminal/types';

const props = defineProps<{ host: TerminalHost; visible: boolean }>();
const emit = defineEmits<{ terminal: [id: string, name: string] }>();
const search = ref('');
const docker = reactive(useDockerResources(computed(() => props.host.id), computed(() => props.visible)));
const tabs: { id: DockerResourceTab; label: string }[] = [{ id: 'containers', label: '容器' }, { id: 'images', label: '镜像' }, { id: 'networks', label: '网络' }, { id: 'volumes', label: '存储卷' }];
const actions = reactive(useHostContainerOperations(computed(() => props.host), computed(() => props.visible), docker.refreshContainers,
  (container, action) => ElMessageBox.confirm(`在「${props.host.name}」上${containerActionLabels[action]}容器「${container.name}」？${action === 'start' ? '' : '这可能中断容器内的业务。'}`, `${containerActionLabels[action]}容器`, { type: 'warning', confirmButtonText: `确认${containerActionLabels[action]}`, cancelButtonText: '取消', closeOnClickModal: false }),
));
const containers = computed(() => docker.data.containers?.containers.filter(item => `${item.name} ${item.image} ${item.id}`.toLowerCase().includes(search.value.toLowerCase())) ?? []);
const resources = computed(() => {
  const tab = docker.activeTab;
  const rows = tab === 'images' ? docker.data.images?.images : tab === 'networks' ? docker.data.networks?.networks : tab === 'volumes' ? docker.data.volumes?.volumes : [];
  return rows?.filter(item => JSON.stringify(item).toLowerCase().includes(search.value.toLowerCase())) ?? [];
});
const busy = computed(() => actions.operationBusy);
defineExpose({ busy });
function resourceText(item: unknown, field: string) {
  const value = (item as Record<string, unknown>)[field];
  return Array.isArray(value) ? value.join(', ') : String(value ?? '—');
}
</script>

<template>
  <section class="desktop-resource-panel">
    <header class="desktop-panel-heading"><div><h2>Docker 管理</h2><p>按需读取资源，容器操作会记录审计</p></div><button :disabled="docker.loading[docker.activeTab] || actions.operationBusy" @click="docker.select(docker.activeTab)"><AppIcon name="refresh" :size="16" />刷新</button></header>
    <nav class="desktop-resource-tabs" aria-label="Docker 资源"><button v-for="tab in tabs" :key="tab.id" :class="{ active: docker.activeTab === tab.id }" @click="docker.select(tab.id); search = ''">{{ tab.label }} <small>{{ docker.counts[tab.id] }}</small></button></nav>
    <div class="desktop-resource-toolbar"><input v-model="search" placeholder="搜索当前资源" aria-label="搜索 Docker 资源" /></div>
    <p v-if="docker.errors[docker.activeTab] || actions.operationError" class="desktop-error" role="alert">{{ actions.operationError || docker.errors[docker.activeTab] }}</p><p v-if="actions.operationMessage" class="desktop-success" role="status">{{ actions.operationMessage }}</p>
    <div v-if="actions.logsOpen" class="desktop-log-view"><header><strong>{{ actions.logsName }} · 最近 200 行日志</strong><button aria-label="关闭日志" @click="actions.logsOpen = false; actions.closeLogs()"><AppIcon name="x" :size="16" /></button></header><p v-if="actions.logsError" class="desktop-error">{{ actions.logsError }}</p><pre>{{ actions.logsLoading ? '正在读取日志…' : actions.logs || '暂无日志' }}</pre><small v-if="actions.logsTruncated">日志已截断至 1 MiB</small></div>
    <div v-else class="desktop-table-scroll">
      <table v-if="docker.activeTab === 'containers'" class="desktop-data-table"><thead><tr><th>容器 / 镜像</th><th>状态 / 端口</th><th>资源占用</th><th>操作</th></tr></thead><tbody><tr v-for="item in containers" :key="item.id"><td>{{ item.name }}<small>{{ item.image }}</small><small>{{ item.id.slice(0, 12) }}</small></td><td><span class="desktop-state-badge" :class="item.state">{{ item.status }}</span><small>{{ item.ports || '未映射端口' }}</small></td><td>CPU {{ item.cpuPercent == null ? '—' : item.cpuPercent.toFixed(1) + '%' }}<small>{{ formatMonitorBytes(item.memoryUsageBytes) }} / {{ formatMonitorBytes(item.memoryLimitBytes) }}</small></td><td><div class="desktop-row-actions"><button :disabled="actions.operationBusy || item.state === 'running' || item.state === 'paused'" @click="actions.control(item, 'start')">启动</button><button :disabled="actions.operationBusy || item.state !== 'running'" @click="actions.control(item, 'stop')">停止</button><button :disabled="actions.operationBusy" @click="actions.control(item, 'restart')">重启</button><button :disabled="actions.logsLoading" @click="actions.showLogs(item)">日志</button><button :disabled="item.state !== 'running'" @click="emit('terminal', item.id, item.name)">终端</button></div></td></tr></tbody></table>
      <table v-else class="desktop-data-table"><thead><tr><th>{{ docker.activeTab === 'images' ? '镜像 ID' : '名称' }}</th><th>{{ docker.activeTab === 'images' ? '仓库 / 标签' : '驱动' }}</th><th>{{ docker.activeTab === 'images' ? '大小 / 创建时间' : docker.activeTab === 'networks' ? '范围 / ID' : '存储卷' }}</th></tr></thead><tbody><tr v-for="(item, index) in resources" :key="index"><td>{{ resourceText(item, docker.activeTab === 'images' ? 'id' : 'name') }}</td><td>{{ resourceText(item, docker.activeTab === 'images' ? 'references' : 'driver') }}</td><td v-if="docker.activeTab === 'images'">{{ resourceText(item, 'size') }}<small>{{ resourceText(item, 'createdAt') }}</small></td><td v-else-if="docker.activeTab === 'networks'">{{ resourceText(item, 'scope') }}<small>{{ resourceText(item, 'id') }}</small></td><td v-else>{{ resourceText(item, 'name') }}</td></tr></tbody></table>
      <p v-if="docker.loading[docker.activeTab]" class="desktop-empty" role="status">正在读取资源…</p><p v-else-if="!(docker.activeTab === 'containers' ? containers.length : resources.length)" class="desktop-empty">{{ docker.errors[docker.activeTab] ? '资源未能加载，请重试' : '没有匹配的资源' }}</p>
    </div>
  </section>
</template>
