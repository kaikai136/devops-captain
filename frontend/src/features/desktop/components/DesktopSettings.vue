<script setup lang="ts">
import { ref } from 'vue';
import type { DesktopPreferences } from '../composables/useDesktopPreferences';
import { desktopApplications, type DesktopApp } from '../utils/apps';
const props = defineProps<{ preferences: DesktopPreferences }>();
const emit = defineEmits<{ update: [value: DesktopPreferences]; pin: [id: DesktopApp]; reset: [] }>();
function update<K extends keyof DesktopPreferences>(key: K, value: DesktopPreferences[K]) { emit('update', { ...props.preferences, [key]: value }); }
const wallpapers = [{ id: 'aurora' as const, label: '蓝紫极光' }, { id: 'ocean' as const, label: '海洋' }, { id: 'sunset' as const, label: '日落' }, { id: 'graphite' as const, label: '石墨' }];
const wallpaperError = ref('');
async function uploadWallpaper(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0]; input.value = ''; wallpaperError.value = '';
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) { wallpaperError.value = '请选择不超过 1 MiB 的 PNG、JPEG 或 WebP 图片'; return; }
  const reader = new FileReader();
  reader.onload = async () => {
    const value = String(reader.result);
    try {
      const picture = new Image(); picture.src = value; await picture.decode();
      update('customWallpaper', value);
    } catch { wallpaperError.value = '图片无法读取'; }
  };
  reader.onerror = () => { wallpaperError.value = '图片读取失败'; };
  reader.readAsDataURL(file);
}
function movePin(id: DesktopApp, offset: number) {
  const items = [...props.preferences.pinnedApps]; const index = items.indexOf(id); const target = index + offset;
  if (index < 0 || target < 0 || target >= items.length) return;
  [items[index], items[target]] = [items[target], items[index]]; update('pinnedApps', items);
}
</script>
<template>
  <section class="desktop-settings desktop-resource-panel">
    <header class="desktop-panel-heading"><div><h2>桌面设置</h2><p>外观设置仅保存在当前浏览器</p></div><button @click="emit('reset')">恢复默认</button></header>
    <h3>桌面壁纸</h3><div class="desktop-wallpaper-options"><button v-for="wallpaper in wallpapers" :key="wallpaper.id" :class="[`wallpaper-${wallpaper.id}`, { selected: preferences.wallpaper === wallpaper.id }]" :aria-pressed="preferences.wallpaper === wallpaper.id" @click="update('wallpaper', wallpaper.id)"><span>{{ wallpaper.label }}</span></button></div>
    <h3>主题与显示</h3><div class="desktop-settings-rows"><label>窗口主题<select :value="preferences.theme" @change="update('theme', ($event.target as HTMLSelectElement).value as 'light' | 'dark')"><option value="light">浅色</option><option value="dark">深色</option></select></label><label>显示时钟秒数<input type="checkbox" :checked="preferences.showSeconds" @change="update('showSeconds', ($event.target as HTMLInputElement).checked)" /></label><label>紧凑桌面图标<input type="checkbox" :checked="preferences.compactIcons" @change="update('compactIcons', ($event.target as HTMLInputElement).checked)" /></label><label>监控刷新间隔<select :value="preferences.monitorInterval" @change="update('monitorInterval', Number(($event.target as HTMLSelectElement).value))"><option v-for="seconds in [5, 10, 15, 30, 60]" :key="seconds" :value="seconds">{{ seconds }} 秒</option></select></label></div>
    <h3>桌面快捷图标</h3><div class="desktop-pin-options"><label v-for="app in desktopApplications" :key="app.id"><input type="checkbox" :checked="preferences.pinnedApps.includes(app.id)" @change="emit('pin', app.id)" />{{ app.label }}</label></div><p class="desktop-muted">快捷图标同步显示在底部 Dock；取消后仍可从应用菜单打开。</p>
    <h3>操作习惯</h3><div class="desktop-settings-rows"><label>打开桌面图标<select :value="preferences.clickMode" @change="update('clickMode', ($event.target as HTMLSelectElement).value as 'single' | 'double')"><option value="single">单击</option><option value="double">双击</option></select></label><label>按类别分组图标<input type="checkbox" :checked="preferences.groupIcons" @change="update('groupIcons', ($event.target as HTMLInputElement).checked)" /></label><label>自动隐藏 Dock<input type="checkbox" :checked="preferences.immersiveDock" @change="update('immersiveDock', ($event.target as HTMLInputElement).checked)" /></label></div>
    <h3>快捷图标 / Dock 排序</h3><ol class="desktop-pin-order"><li v-for="(id, index) in preferences.pinnedApps" :key="id"><span>{{ desktopApplications.find(app => app.id === id)?.label }}</span><button :disabled="index === 0" @click="movePin(id, -1)" :aria-label="`前移 ${id}`">↑</button><button :disabled="index === preferences.pinnedApps.length - 1" @click="movePin(id, 1)" :aria-label="`后移 ${id}`">↓</button></li></ol>
    <h3>自定义壁纸</h3><input type="file" accept="image/png,image/jpeg,image/webp" @change="uploadWallpaper" /><button v-if="preferences.customWallpaper" @click="update('customWallpaper', '')">恢复预设壁纸</button><p class="desktop-muted">图片仅保存在当前浏览器，上限 1 MiB。</p><p v-if="wallpaperError" class="desktop-error" role="alert">{{ wallpaperError }}</p>
  </section>
</template>
