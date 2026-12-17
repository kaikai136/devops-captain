<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { init, use, type EChartsType } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);
const props = defineProps<{ option: Record<string, unknown> }>();
const element = ref<HTMLElement | null>(null);
let chart: EChartsType | null = null;
let observer: ResizeObserver | null = null;
onMounted(() => {
  if (!element.value) return;
  chart = init(element.value);
  chart.setOption(props.option);
  observer = new ResizeObserver(() => { if (element.value?.clientWidth) chart?.resize(); });
  observer.observe(element.value);
});
watch(() => props.option, option => chart?.setOption(option, { notMerge: true }));
onBeforeUnmount(() => { observer?.disconnect(); chart?.dispose(); });
</script>
<template><div ref="element" class="desktop-chart" role="img" aria-label="主机资源趋势图" /></template>
