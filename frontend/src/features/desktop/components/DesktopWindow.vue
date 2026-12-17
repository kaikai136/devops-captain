<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import AppIcon from '@shared/components/AppIcon.vue';
import { desktopWindowRect, fitDesktopRect, resizeDesktopRect, type ResizeEdge, type DesktopBounds, type DesktopWindow } from '../composables/useDesktopWindows';

const props = defineProps<{ window: DesktopWindow; bounds: DesktopBounds; active: boolean; layer: number }>();
const emit = defineEmits<{ focus: []; close: []; minimize: []; maximize: []; snap: [side: 'left' | 'right' | null]; menu: [event: MouseEvent]; rect: [rect: ReturnType<typeof fitDesktopRect>] }>();
const edges: ResizeEdge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const moving = ref(false);
const style = computed(() => {
  const rect = desktopWindowRect(props.window, props.bounds);
  return { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px`, zIndex: props.layer + 1 };
});
let cleanup: (() => void) | null = null;
function start(event: PointerEvent, edge?: ResizeEdge) {
  if (event.button !== 0 || props.window.maximized || (event.target as Element).closest('button')) return;
  cleanup?.();
  event.preventDefault();
  emit('focus');
  const target = event.currentTarget as HTMLElement;
  target.setPointerCapture(event.pointerId);
  const initial = desktopWindowRect(props.window, props.bounds);
  if (props.window.snapped) { emit('snap', null); emit('rect', initial); }
  moving.value = true;
  function move(next: PointerEvent) {
    const dx = next.clientX - event.clientX;
    const dy = next.clientY - event.clientY;
    const rect = edge
      ? resizeDesktopRect(initial, edge, dx, dy, props.bounds)
      : { ...initial, x: initial.x + dx, y: initial.y + dy };
    emit('rect', fitDesktopRect(rect, props.bounds));
  }
  cleanup = () => {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', stop);
    target.removeEventListener('pointercancel', stop);
    target.removeEventListener('lostpointercapture', stop);
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    moving.value = false;
    cleanup = null;
  };
  function stop() { cleanup?.(); }
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', stop);
  target.addEventListener('pointercancel', stop);
  target.addEventListener('lostpointercapture', stop);
}
onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <section v-show="!window.minimized" class="desktop-window" :class="{ 'is-active': active, 'is-moving': moving, 'is-maximized': window.maximized }" :style="style" :aria-label="window.title" @pointerdown.capture="emit('focus')" @focusin="emit('focus')">
    <header class="desktop-window-title" @pointerdown="start($event)" @dblclick.self="emit('maximize')" @contextmenu.prevent.stop="emit('menu', $event)">
      <span @dblclick="emit('maximize')">{{ window.title }}</span>
      <div class="desktop-window-controls">
        <button type="button" title="靠左分屏" aria-label="靠左分屏" @click="emit('snap', 'left')"><AppIcon name="panelLeft" :size="14" /></button>
        <button type="button" title="靠右分屏" aria-label="靠右分屏" @click="emit('snap', 'right')"><AppIcon name="panelLeft" :size="14" style="transform: rotate(180deg)" /></button>
        <button type="button" title="最小化" aria-label="最小化" @click="emit('minimize')">−</button>
        <button type="button" :title="window.maximized ? '还原' : '最大化'" :aria-label="window.maximized ? '还原' : '最大化'" @click="emit('maximize')"><AppIcon :name="window.maximized ? 'minimize' : 'maximize'" :size="14" /></button>
        <button type="button" class="desktop-window-close" title="关闭窗口" aria-label="关闭窗口" @click="emit('close')"><AppIcon name="x" :size="16" /></button>
      </div>
    </header>
    <div class="desktop-window-content"><slot /></div>
    <div v-if="moving" class="desktop-drag-shield" />
    <template v-if="!window.maximized"><div v-for="edge in edges" :key="edge" class="desktop-resize-edge" :class="`edge-${edge}`" @pointerdown="start($event, edge)" /></template>
  </section>
</template>
