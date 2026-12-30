<script setup lang="ts">
import { ref } from 'vue';
import type { InputInstance } from 'element-plus';
import AppIcon from '@shared/components/AppIcon.vue';

const query = defineModel<string>({ required: true });
const props = defineProps<{ count: number; result: string }>();
const emit = defineEmits<{ navigate: [direction: 'next' | 'previous']; close: [] }>();
const input = ref<InputInstance>();

function focus(select = false) {
  input.value?.focus();
  if (select) input.value?.select();
}

function handleKey(event: KeyboardEvent) {
  if (event.isComposing || !['Enter', 'ArrowUp', 'ArrowDown', 'Escape'].includes(event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.key === 'Escape') emit('close');
  else if (props.count) {
    const previous = event.key === 'ArrowUp' || (event.key === 'Enter' && event.shiftKey);
    emit('navigate', previous ? 'previous' : 'next');
  }
}

defineExpose({ focus });
</script>

<template>
  <div class="terminal-find" role="search" aria-label="终端搜索" @click.stop @mousedown.stop @contextmenu.stop>
    <el-input ref="input" v-model="query" clearable placeholder="查找当前终端" aria-label="查找当前终端"
      @keydown="handleKey" @clear="focus()">
      <template #prefix><AppIcon name="search" :size="15" /></template>
    </el-input>
    <span class="result" :class="{ empty: query.trim() && !count }" role="status">{{ result }}</span>
    <el-button class="previous" title="上一个 (Shift+Enter)" aria-label="上一个" :disabled="!count"
      @mousedown.prevent @click="emit('navigate', 'previous')"><AppIcon name="chevronDown" :size="16" /></el-button>
    <el-button title="下一个 (Enter)" aria-label="下一个" :disabled="!count"
      @mousedown.prevent @click="emit('navigate', 'next')"><AppIcon name="chevronDown" :size="16" /></el-button>
    <el-button title="关闭 (Esc)" aria-label="关闭" @click="emit('close')"><AppIcon name="x" :size="16" /></el-button>
  </div>
</template>

<style scoped>
.terminal-find {
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 8;
  display: flex;
  align-items: center;
  gap: 3px;
  box-sizing: border-box;
  width: min(360px, calc(100% - 24px));
  padding: 5px;
  background: #192231;
  border: 1px solid #39485d;
  border-radius: 9px;
  box-shadow: 0 6px 20px rgb(0 0 0 / 32%);
  color: #dbe5f3;
  font: 13px/1.4 system-ui, sans-serif;
}
.terminal-find .el-input {
  min-width: 0;
  flex: 1;
  --el-input-text-color: #f1f5f9;
  --el-input-placeholder-color: #94a3b8;
  --el-input-icon-color: #a5b4ca;
}
.terminal-find :deep(.el-input__wrapper) {
  min-height: 30px;
  padding: 0 8px;
  background: #0d1521;
  border-radius: 5px;
  box-shadow: inset 0 0 0 1px #39485d;
}
.terminal-find :deep(.el-input__wrapper.is-focus) { box-shadow: inset 0 0 0 1px #709de0; }
.terminal-find :deep(.el-input__inner) { height: 30px; font-size: 13px; }
.terminal-find .result {
  white-space: nowrap;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  padding: 0 6px;
  color: #becde0;
}
.terminal-find .result.empty { color: #fca5a5; }
.terminal-find .el-button {
  flex: none;
  width: 27px;
  height: 28px;
  padding: 0;
  margin: 0;
  background: transparent;
  color: inherit;
  border: 0;
  border-radius: 5px;
}
.terminal-find .previous :deep(.app-icon) { transform: rotate(180deg); }
.terminal-find .el-button:hover:not(:disabled) { background: #334155; color: white; }
.terminal-find .el-button:disabled { color: #697a90; }
</style>
