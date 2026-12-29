<script setup lang="ts">
import type { TerminalPreferences } from '../../../types';

const prefs = defineModel<TerminalPreferences>({ required: true });
const scrollback = defineModel<number>('scrollback', { required: true });
const gutters = [
  { value: 'off', label: '关闭' },
  { value: 'number', label: '行号' },
  { value: 'time', label: '时间' },
  { value: 'both', label: '行号+时间' },
] as const;
</script>

<template>
  <section class="layout-settings">
    <h4>布局与滚动</h4>
    <div class="terminal-options">
      <div class="terminal-setting-row">
        终端边距
        <el-radio-group v-model="prefs.padding" aria-label="终端边距">
          <el-radio-button value="compact">紧凑</el-radio-button>
          <el-radio-button value="standard">标准</el-radio-button>
          <el-radio-button value="relaxed">宽松</el-radio-button>
        </el-radio-group>
      </div>
      <div class="gutter-section">
        行号栏
        <el-radio-group v-model="prefs.gutter" aria-label="行号栏" class="gutter-choices">
          <el-radio-button v-for="item in gutters" :key="item.value" :value="item.value">
            <span class="mini-terminal" aria-hidden="true">
              <span v-for="line in 3" :key="line">
                <span v-if="item.value === 'number' || item.value === 'both'">{{ line }}</span>
                <span v-if="item.value === 'time' || item.value === 'both'">09:1{{ line }}</span>
                <i />
              </span>
            </span>
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
      </div>
      <label>毫秒时间戳<el-switch v-model="prefs.milliseconds" :disabled="prefs.gutter !== 'time' && prefs.gutter !== 'both'" /></label>
      <div class="terminal-setting-row">
        <span>回滚行数<small>保留的历史行数（100–100,000）</small></span>
        <el-input-number v-model="scrollback" aria-label="回滚行数" :disabled="prefs.unlimitedScrollback" :min="100" :max="100000" :step="1000" :value-on-clear="5000" />
      </div>
      <label><span>不限制回滚行数<small>长会话会占用更多内存。</small></span><el-switch v-model="prefs.unlimitedScrollback" /></label>
      <div class="terminal-setting-row">
        终端滚动条宽度
        <el-radio-group v-model="prefs.scrollbarWidth" aria-label="终端滚动条宽度">
          <el-radio-button :value="6">细</el-radio-button>
          <el-radio-button :value="10">适中</el-radio-button>
          <el-radio-button :value="16">宽</el-radio-button>
        </el-radio-group>
      </div>
      <label><span>自动换行<small>关闭后使用 300 列宽屏，可横向滚动。</small></span><el-switch v-model="prefs.autoWrap" /></label>
      <div class="terminal-setting-row">
        SSH 终端底部保留行数
        <el-radio-group v-model="prefs.bottomRows" aria-label="SSH 终端底部保留行数">
          <el-radio-button v-for="rows in [0, 1, 2, 3, 5, 8]" :key="rows" :value="rows">{{ rows }}</el-radio-button>
        </el-radio-group>
      </div>
      <label><span>兼容模式（不宣告 Sixel）<small>适用于与 Sixel 图形协议不兼容的登录程序。</small></span><el-switch v-model="prefs.compatibilityMode" /></label>
    </div>
  </section>
</template>

<style scoped>
.layout-settings { display: grid; gap: 10px; min-width: 0; }
.layout-settings .terminal-options { grid-template-columns: minmax(0, 1fr); }
.terminal-options > * + * { border-top: 1px solid var(--settings-line); }
.gutter-section { padding: 14px 16px; }
.gutter-section .gutter-choices {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 80px));
  gap: 8px;
  width: 100%;
  margin-top: 10px;
  padding: 0;
  background: transparent;
  border: 0;
}
.layout-settings .gutter-choices :deep(.el-radio-button .el-radio-button__inner) {
  display: grid;
  gap: 6px;
  padding: 8px 5px;
  height: auto;
  font-size: 12px;
  line-height: 16px;
  border: 1px solid var(--settings-line);
  border-radius: 6px;
}
.layout-settings .gutter-choices :deep(.el-radio-button.is-active .el-radio-button__inner) {
  border-color: var(--ui-primary);
  box-shadow: inset 0 0 0 1px var(--ui-primary);
  color: var(--ui-primary);
}
.mini-terminal {
  display: grid;
  align-content: center;
  gap: 2px;
  height: 34px;
  background: #22232a;
  border-radius: 3px;
  padding: 4px;
  font: 6px/7px monospace;
  color: #acaebe;
}
.mini-terminal > span { display: flex; align-items: center; gap: 2px; }
.mini-terminal i { height: 3px; flex: 1; background: #a0a2ae; }
.mini-terminal > span:first-child { padding-right: 15%; }
.mini-terminal > span:last-child { padding-right: 26%; }
@container settings-content (max-width: 350px) {
  .gutter-section .gutter-choices { grid-template-columns: repeat(2, 80px); }
}
</style>
