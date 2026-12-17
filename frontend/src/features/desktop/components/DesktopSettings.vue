<script setup lang="ts">
import type { DesktopPreferences } from '../composables/useDesktopPreferences';
import { desktopApplications, type DesktopApp } from '../utils/apps';
const props = defineProps<{ preferences: DesktopPreferences }>();
const emit = defineEmits<{ update: [value: DesktopPreferences]; pin: [id: DesktopApp]; reset: [] }>();
function update<K extends keyof DesktopPreferences>(key: K, value: DesktopPreferences[K]) { emit('update', { ...props.preferences, [key]: value }); }
const wallpapers = [{ id: 'aurora' as const, label: '极光' }, { id: 'ocean' as const, label: '海洋' }, { id: 'sunset' as const, label: '日落' }, { id: 'graphite' as const, label: '石墨' }];
</script>
<template>
  <section class="desktop-settings desktop-resource-panel">
    <header class="desktop-panel-heading"><div><h2>桌面设置</h2><p>外观设置仅保存在当前浏览器</p></div><button @click="emit('reset')">恢复默认</button></header>
    <h3>桌面壁纸</h3><div class="desktop-wallpaper-options"><button v-for="wallpaper in wallpapers" :key="wallpaper.id" :class="[`wallpaper-${wallpaper.id}`, { selected: preferences.wallpaper === wallpaper.id }]" :aria-pressed="preferences.wallpaper === wallpaper.id" @click="update('wallpaper', wallpaper.id)"><span>{{ wallpaper.label }}</span></button></div>
    <h3>主题与显示</h3><div class="desktop-settings-rows"><label>窗口主题<select :value="preferences.theme" @change="update('theme', ($event.target as HTMLSelectElement).value as 'light' | 'dark')"><option value="light">浅色</option><option value="dark">深色</option></select></label><label>显示时钟秒数<input type="checkbox" :checked="preferences.showSeconds" @change="update('showSeconds', ($event.target as HTMLInputElement).checked)" /></label><label>紧凑桌面图标<input type="checkbox" :checked="preferences.compactIcons" @change="update('compactIcons', ($event.target as HTMLInputElement).checked)" /></label><label>监控刷新间隔<select :value="preferences.monitorInterval" @change="update('monitorInterval', Number(($event.target as HTMLSelectElement).value))"><option v-for="seconds in [5, 10, 15, 30, 60]" :key="seconds" :value="seconds">{{ seconds }} 秒</option></select></label></div>
    <h3>桌面快捷图标</h3><div class="desktop-pin-options"><label v-for="app in desktopApplications" :key="app.id"><input type="checkbox" :checked="preferences.pinnedApps.includes(app.id)" @change="emit('pin', app.id)" />{{ app.label }}</label></div><p class="desktop-muted">取消快捷图标后，仍可从左下角应用菜单打开应用。</p>
  </section>
</template>
