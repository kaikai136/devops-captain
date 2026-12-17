<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '@shared/components/AppIcon.vue';
import { useHostMonitor, formatMonitorBytes, formatUptime, systemDisk } from '@features/hosts/composables/useHostMonitor';
import { getTerminalMonitor } from '@features/terminal/api/terminal';
import type { TerminalHost } from '@features/terminal/types';
import DashboardChart from './DesktopChart.vue';
import { trendOption } from '@features/hosts/utils/monitorCharts';

const props = withDefaults(defineProps<{ host: TerminalHost; visible: boolean; interval?: number; dark?: boolean }>(), { interval: 10, dark: false });
const host = computed(() => ({ id: props.host.id, os: props.host.os || props.host.platformType || '' }));
const { snapshot, history, loading, error, updatedAt, refresh } = useHostMonitor(host, computed(() => props.visible), { monitor: getTerminalMonitor }, computed(() => props.interval));
const resourceChart = computed(() => trendOption(history.value, false, props.dark, true));
const networkChart = computed(() => trendOption(history.value, true, props.dark, true));
const cards = computed(() => [
  { title: 'CPU 使用率', value: snapshot.value?.cpu.usagePercent, detail: `${snapshot.value?.cpu.cores ?? '--'} 核心`, icon: 'cpu' as const },
  { title: '内存使用率', value: snapshot.value?.memory.usagePercent, detail: `${formatMonitorBytes(snapshot.value?.memory.usedBytes)} / ${formatMonitorBytes(snapshot.value?.memory.totalBytes)}`, icon: 'server' as const },
  { title: '系统磁盘', value: systemDisk(snapshot.value)?.usagePercent, detail: `${formatMonitorBytes(systemDisk(snapshot.value)?.usedBytes)} / ${formatMonitorBytes(systemDisk(snapshot.value)?.totalBytes)}`, icon: 'hardDrive' as const },
]);
</script>

<template>
  <section class="desktop-monitor">
    <header class="desktop-panel-heading"><div><h2>主机监控</h2><p>{{ updatedAt ? `更新于 ${new Date(updatedAt).toLocaleTimeString('zh-CN')}` : '正在采集主机状态' }} · 每 {{ interval }} 秒刷新</p></div><button :disabled="loading" @click="refresh"><AppIcon name="refresh" :size="16" /> {{ loading ? '采集中' : '刷新' }}</button></header>
    <p v-if="error" class="desktop-error" role="alert">{{ error }}{{ snapshot ? '（下方保留上次采集数据）' : '' }}</p>
    <div class="desktop-metrics"><article v-for="card in cards" :key="card.title"><AppIcon :name="card.icon" :size="22" /><span>{{ card.title }}</span><strong>{{ card.value == null ? '--' : card.value.toFixed(1) + '%' }}</strong><progress :value="card.value ?? 0" max="100" /><small>{{ card.detail }}</small></article></div>
    <template v-if="snapshot">
      <div class="desktop-monitor-charts"><article><h3>资源使用趋势</h3><DashboardChart :option="resourceChart" /></article><article><h3>网络速率趋势</h3><DashboardChart :option="networkChart" /></article></div>
      <h3>系统信息</h3><dl class="desktop-info-list"><dt>主机名称</dt><dd>{{ snapshot.system.hostname }}</dd><dt>操作系统</dt><dd>{{ snapshot.system.os }}</dd><dt>内核 / 架构</dt><dd>{{ snapshot.system.kernel }} / {{ snapshot.system.arch }}</dd><dt>运行时间</dt><dd>{{ formatUptime(snapshot.system.uptimeSeconds) }}</dd><dt>系统负载</dt><dd>{{ snapshot.cpu.load1 }} / {{ snapshot.cpu.load5 }} / {{ snapshot.cpu.load15 }}</dd></dl>
      <h3>网络流量</h3><table class="desktop-data-table"><thead><tr><th>网卡</th><th>接收 / 秒</th><th>发送 / 秒</th></tr></thead><tbody><tr v-for="item in snapshot.network" :key="item.name"><td>{{ item.name }}</td><td>{{ formatMonitorBytes(item.rxBytesPerSecond) }}</td><td>{{ formatMonitorBytes(item.txBytesPerSecond) }}</td></tr></tbody></table>
      <h3>磁盘空间</h3><table class="desktop-data-table"><thead><tr><th>挂载点</th><th>已用 / 总量</th><th>使用率</th></tr></thead><tbody><tr v-for="item in snapshot.disks" :key="item.mountpoint"><td>{{ item.mountpoint }}</td><td>{{ formatMonitorBytes(item.usedBytes) }} / {{ formatMonitorBytes(item.totalBytes) }}</td><td>{{ item.usagePercent.toFixed(1) }}%</td></tr></tbody></table>
    </template>
  </section>
</template>
