<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '@shared/components/AppIcon.vue';
import SftpPanel from '@features/terminal/components/files/SftpPanel.vue';
import TerminalFileWorkspace from '@features/terminal/components/files/TerminalFileWorkspace.vue';
import { useTerminalFiles, type FileOpenMode, type TerminalFileTab } from '@features/terminal/composables/useTerminalFiles';
import type { TerminalFileEntry, TerminalHost } from '@features/terminal/types';
import { desktopFileOperation } from '../api/desktop';

const props = defineProps<{ host: TerminalHost; visible: boolean; openRequest?: { path: string; directory: boolean; sequence: number }; handleUnauthorized: (error: unknown) => boolean }>();
const emit = defineEmits<{ tools: [paths: string[], directory: string] }>();
const browser = ref<InstanceType<typeof SftpPanel> | null>(null);
const browsing = ref(true);
const files = useTerminalFiles({ onUnauthorized: props.handleUnauthorized, onSaved: () => browser.value?.refresh() });
const busy = computed(() => files.hasUnsaved.value || Boolean(browser.value?.hasPendingTransfers));
async function recycleEntry(hostId: number, payload: { path: string }) {
  await desktopFileOperation(hostId, { action: 'trash', path: payload.path });
  return { deleted: true };
}
function openFile(entry: TerminalFileEntry, mode: FileOpenMode) {
  files.open({ hostId: props.host.id, nodeName: props.host.name, path: entry.path, name: entry.name }, mode);
  browsing.value = false;
}
function closeFile(tab: TerminalFileTab) {
  if (files.close(tab) && !files.tabs.value.length) browsing.value = true;
}
function canClose() {
  if (browser.value?.hasPendingTransfers) {
    window.alert('文件操作仍在进行，请完成后再关闭文件管理窗口。');
    return false;
  }
  if (files.tabs.value.some(tab => tab.saving)) return false;
  return !files.hasUnsaved.value || window.confirm('文件有未保存的修改，确定放弃修改并关闭文件管理吗？');
}
function openPath(path: string, directory: boolean) {
  if (directory) { browsing.value = true; void browser.value?.openPath(path); }
  else { files.open({ hostId: props.host.id, nodeName: props.host.name, path, name: path.split('/').pop() || path }, 'edit'); browsing.value = false; }
}
async function saveAll() { for (const tab of files.tabs.value) if (tab.dirty) await files.save(tab); }
let openedSequence = -1;
watch([() => props.openRequest, browser], () => {
  const request = props.openRequest;
  if (!request || !browser.value || request.sequence === openedSequence) return;
  openedSequence = request.sequence; openPath(request.path, request.directory);
}, { flush: 'post' });
defineExpose({ canClose, busy, openPath, refresh: () => browser.value?.refresh() });
onBeforeUnmount(files.dispose);
</script>

<template>
  <div class="desktop-files">
    <nav class="desktop-file-tabs" aria-label="文件标签">
      <button :class="{ active: browsing }" @click="browsing = true"><AppIcon name="folder" :size="16" /> 文件管理</button>
      <button @click="emit('tools', browser?.selectedFilePaths ?? [], browser?.currentDirectory || '~')">搜索 / 回收站 / 压缩</button>
      <button v-if="files.hasUnsaved.value" @click="saveAll">全部保存</button>
      <div v-for="tab in files.tabs.value" :key="tab.id" class="desktop-file-tab" :class="{ active: !browsing && files.activeId.value === tab.id }">
        <button :title="tab.path" @click="files.activeId.value = tab.id; browsing = false">{{ tab.dirty ? '● ' : '' }}{{ tab.name }}</button>
        <button :aria-label="`关闭 ${tab.name}`" :disabled="tab.saving" @click="closeFile(tab)"><AppIcon name="x" :size="13" /></button>
      </div>
    </nav>
    <div v-show="visible && browsing" class="desktop-files-browser desktop-explorer-layout">
      <aside class="desktop-app-sidebar" aria-label="文件位置">
        <button @click="openPath('~', true)"><AppIcon name="folder" :size="16" />用户目录</button>
        <button @click="emit('tools', [], browser?.currentDirectory || '~')"><AppIcon name="search" :size="16" />搜索文件</button>
        <div class="desktop-sidebar-divider" />
        <small>此电脑</small>
        <button :class="{ active: browser?.currentDirectory === '/' }" @click="openPath('/', true)"><AppIcon name="database" :size="16" />系统盘 · /</button>
        <button :class="{ active: browser?.currentDirectory === '/tmp' }" @click="openPath('/tmp', true)"><AppIcon name="folder" :size="16" />临时文件</button>
        <button :class="{ active: browser?.currentDirectory === '/var/log' }" @click="openPath('/var/log', true)"><AppIcon name="file" :size="16" />系统日志</button>
      </aside>
      <SftpPanel ref="browser" :icon-view="true" :visible="true" :active="true" :terminal-available="false" :session-key="`desktop-${host.id}`" :host-id="host.id" current-cwd="" :node-name="host.name" :handle-unauthorized="handleUnauthorized" :recycle-entry="recycleEntry" @open-file="openFile" />
    </div>
    <TerminalFileWorkspace v-for="tab in files.tabs.value" :key="tab.id" :tab="tab" :active="visible && !browsing && files.activeId.value === tab.id"
      @change="files.change(tab, $event)" @save="files.save(tab)" @reload="files.reload(tab)" @edit="tab.mode = 'edit'"
      @cancel-conflict="files.cancelConflict(tab)" @reload-conflict="files.reloadConflict(tab)" @force-save="files.save(tab, true)" />
  </div>
</template>
