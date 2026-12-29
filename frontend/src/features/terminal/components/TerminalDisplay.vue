<script setup lang="ts">
import { computed, ref } from 'vue';
import type { TerminalPreferences } from '../../../types';
import { themes, themeColors, terminalFont } from '../themes/terminalAppearance';
import AppIcon from '@shared/components/AppIcon.vue';

const prefs = defineModel<TerminalPreferences>({ required: true });
const fontSize = defineModel<number>('fontSize', { required: true });
defineProps<{ disabled: boolean }>();
const mode = ref<'lightTheme' | 'darkTheme'>(localStorage.getItem('ops-tool.workspace-theme') === 'dark' ? 'darkTheme' : 'lightTheme');
const selected = computed(() => prefs.value[mode.value]);
const featured = ['默认', 'Windows Terminal', 'Dracula', 'Nord', 'One Dark', 'Tokyo Night', 'Gruvbox Dark', 'Rose Pine Moon'];
const fonts = ['Consolas', 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Menlo', 'Monaco', 'Courier New'];
const expanded = ref(false);
const query = ref('');
const editing = ref(false);
const name = ref('');
const colors = ref<string[]>([]);
const labels = ['背景', '文字', '光标', '黑', '红', '绿', '黄', '蓝', '品红', '青', '白', '亮黑', '亮红', '亮绿', '亮黄', '亮蓝', '亮品红', '亮青', '亮白'];
const all = computed(() => ({ ...prefs.value.customThemes, ...themes }));
const preview = computed(() => editing.value ? colors.value : themeColors(prefs.value, selected.value));
const choices = computed(() => {
  if (expanded.value) return Object.keys(all.value).filter(key => key.toLowerCase().includes(query.value.trim().toLowerCase()));
  if (featured.includes(selected.value)) return featured;
  return [selected.value, ...featured.slice(0, 7)];
});
const customName = computed(() => '自定义 · ' + name.value.trim());
function createTheme() {
  colors.value = [...preview.value];
  name.value = '';
  editing.value = true;
}
function addTheme() {
  if (!name.value.trim() || all.value[customName.value]) return;
  prefs.value.customThemes[customName.value] = [...colors.value];
  prefs.value[mode.value] = customName.value;
  expanded.value = false;
  editing.value = false;
}
function removeTheme() {
  const key = selected.value;
  if (!window.confirm('删除配色“' + key + '”？使用该配色的外观将恢复默认。')) return;
  delete prefs.value.customThemes[key];
  if (prefs.value.darkTheme === key) prefs.value.darkTheme = '默认';
  if (prefs.value.lightTheme === key) prefs.value.lightTheme = '默认';
}
</script>

<template>
  <div class="terminal-display">
    <div class="theme-heading">
      <h4>终端配色</h4>
      <el-radio-group v-model="mode" size="small" :disabled="editing">
        <el-radio-button value="lightTheme">浅色外观</el-radio-button>
        <el-radio-button value="darkTheme">深色外观</el-radio-button>
      </el-radio-group>
    </div>
    <template v-if="!editing">
      <div class="theme-heading">
        <strong>{{ expanded ? '全部配色' : '精选配色' }}</strong>
        <div class="theme-tools">
          <el-button v-if="prefs.customThemes[selected]" size="small" title="删除配色" aria-label="删除配色" @click="removeTheme"><AppIcon name="trash" :size="14" /></el-button>
          <el-button size="small" @click="createTheme"><AppIcon name="plus" :size="14" />新建主题</el-button>
          <el-button size="small" @click="expanded = !expanded; query = ''">{{ expanded ? '收起' : '全部配色 (' + Object.keys(all).length + ')' }}</el-button>
        </div>
      </div>
      <el-input v-if="expanded" v-model="query" placeholder="搜索配色" clearable />
      <div class="theme-grid" :class="{ expanded }">
        <button v-for="key in choices" :key="key" type="button" :disabled="disabled" :aria-pressed="key === selected"
          :title="key" :style="{ background: all[key]?.[0], color: all[key]?.[1] }" @click="prefs[mode] = key">
          <span>{{ key }}</span><AppIcon v-if="key === selected" name="check" :size="15" />
          <i><b v-for="index in [12, 13, 14, 15]" :key="index" :style="{ background: all[key]?.[index] }" /></i>
        </button>
        <span v-if="!choices.length">未找到配色</span>
      </div>
    </template>
    <template v-else>
      <el-input v-model="name" placeholder="主题名称" maxlength="60" />
      <div class="color-grid">
        <label v-for="(label, index) in labels" :key="label"><input v-model="colors[index]" type="color" :disabled="disabled" />{{ label }}</label>
      </div>
      <div class="theme-tools">
        <span v-if="all[customName]">名称已存在</span>
        <el-button size="small" @click="editing = false">取消</el-button>
        <el-button size="small" type="primary" :disabled="!name.trim() || !!all[customName]" @click="addTheme">添加并选用</el-button>
      </div>
    </template>
    <div class="shell-preview" :style="{ background: preview[0], color: preview[1], fontFamily: terminalFont(prefs.fontFamily), fontSize: fontSize + 'px', lineHeight: prefs.lineHeight / 100 }">
      <div><span :style="{ color: preview[13] }">ops@captain</span>:<span :style="{ color: preview[15] }">~/app</span>$ ls</div>
      <div><span :style="{ color: preview[15] }">config/　logs/</span>　README.md</div>
      <div>$ <i :class="[prefs.cursorStyle, { blink: prefs.cursorBlink }]" :style="{ background: preview[2] }" /></div>
    </div>
    <h4>字体与光标</h4>
    <div class="terminal-options">
      <label>终端字号<el-input-number v-model="fontSize" :min="10" :max="24" :value-on-clear="17" /></label>
      <label>终端行高<span class="line-slider"><el-slider v-model="prefs.lineHeight" :min="100" :max="200" :step="5" />{{ prefs.lineHeight }}%</span></label>
      <label>终端字体<el-select v-model="prefs.fontFamily" filterable allow-create default-first-option maxlength="80">
        <el-option v-for="font in fonts" :key="font" :label="font" :value="font" />
      </el-select></label>
      <label>光标形状<el-select v-model="prefs.cursorStyle">
        <el-option label="方块" value="block" /><el-option label="竖线" value="bar" /><el-option label="下划线" value="underline" />
      </el-select></label>
      <label>光标闪烁<el-switch v-model="prefs.cursorBlink" /></label>
    </div>
  </div>
</template>
