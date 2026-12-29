<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import type { Terminal } from '@xterm/xterm';
import AppIcon from '@shared/components/AppIcon.vue';
import { listTerminalFiles } from '../api/terminal';
import type { TerminalFileEntry } from '../types';
import { pathCandidates, pathTarget } from '../utils/pathCompletion';
import { matchCommand, parseCatalog, type Catalog } from '../utils/carapace';

const props = defineProps<{ terminal: Terminal | null; disabled?: boolean; cwd?: string; hostId?: number }>();
const storageKey = 'ops-tool.carapace.enabled';
const enabled = ref(localStorage.getItem(storageKey) === '1');
const catalog = shallowRef<Catalog>();
const failed = ref(false);
const title = computed(() => failed.value ? '词库加载失败，点击重试' : enabled.value ? '关闭命令补全' : '开启命令补全');
type Suggestion = ReturnType<typeof matchCommand>[number] & { type?: TerminalFileEntry['type'] };
const items = shallowRef<Suggestion[]>([]);
const selected = ref(-1);
const popup = ref<HTMLElement>();
const position = ref({ left: '0px', top: '0px', maxHeight: '250px' });
let editing = false;
let awaitingEcho = false;
let currentLine = '';
let listing: { path: string; expires: number; request: AbortController; entries: Promise<TerminalFileEntry[]> } | undefined;
let timer: number | undefined;
let revision = 0;

function directoryEntries(hostId: number, path: string) {
  if (listing?.path === path && listing.expires > Date.now()) return listing.entries;
  listing?.request.abort();
  const request = new AbortController();
  const entries = listTerminalFiles(hostId, { path }, { signal: request.signal })
    .then(response => response.entries)
    .catch(() => {
      if (listing?.request === request) listing = undefined;
      return [];
    });
  listing = { path, request, entries, expires: Date.now() + 5000 };
  return entries;
}

function clearDirectory() {
  listing?.request.abort();
  listing = undefined;
}

watch(enabled, async (active, _, cleanup) => {
  if (!active || catalog.value) return;
  const request = new AbortController();
  cleanup(() => request.abort());
  failed.value = false;
  try {
    const response = await fetch('/carapace-v1.8.1.txt', { signal: request.signal });
    if (!response.ok) throw new Error('Carapace');
    catalog.value = parseCatalog(await response.text());
    if (props.terminal) suggest(props.terminal);
  } catch {
    if (request.signal.aborted) return;
    failed.value = true;
    enabled.value = false;
    localStorage.removeItem(storageKey);
  }
}, { immediate: true });

function toggle() {
  enabled.value = !enabled.value;
  localStorage.setItem(storageKey, enabled.value ? '1' : '0');
  props.terminal?.focus();
}
function sync(event: StorageEvent) {
  if (event.key === storageKey) enabled.value = event.newValue === '1';
}
window.addEventListener('storage', sync);
onBeforeUnmount(() => window.removeEventListener('storage', sync));

function cancelDirectoryUpdate() {
  revision++;
  window.clearTimeout(timer);
}

function close() {
  cancelDirectoryUpdate();
  editing = false;
  awaitingEcho = false;
  currentLine = '';
  items.value = [];
}

// Only inspect echoed text at the end of a shell prompt, never raw keystrokes.
function commandLine(term: Terminal) {
  const buffer = term.buffer.active;
  if (buffer.type !== 'normal' || buffer.viewportY !== buffer.baseY) return '';
  const row = buffer.getLine(buffer.baseY + buffer.cursorY);
  if (!row || row.isWrapped || row.translateToString(true, buffer.cursorX)) return '';
  const text = row.translateToString(false, 0, buffer.cursorX);
  return text.match(/[$#%>❯➜]\s+([\p{L}\p{N}_~./:=@ +\-]*)$/u)?.[1] ?? '';
}

function suggest(term: Terminal) {
  // SSH may echo a burst of keystrokes over multiple independently parsed writes.
  if (!editing || !catalog.value) return;
  const line = commandLine(term);
  if (line === currentLine && !awaitingEcho) return;
  cancelDirectoryUpdate();
  currentLine = line;
  if (!line) {
    items.value = [];
    return;
  }
  awaitingEcho = false;
  const commands = matchCommand(catalog.value, currentLine);
  selected.value = -1;
  const hostId = props.hostId;
  const target = pathTarget(currentLine, props.cwd ?? '');
  if (!hostId || !target) return show(term, commands);
  const generation = revision;
  const updatePaths = async () => {
    const entries = await directoryEntries(hostId, target.path);
    if (generation !== revision || currentLine !== commandLine(term)) return;
    const paths = pathCandidates(target, entries);
    show(term, [...paths, ...commands]);
  };
  show(term, commands);
  if (listing?.path === target.path && listing.expires > Date.now()) void updatePaths();
  else timer = window.setTimeout(updatePaths, 90);
}

function show(term: Terminal, choices: Suggestion[]) {
  const grid = term.element?.querySelector('.xterm-screen')?.getBoundingClientRect();
  if (!grid?.width) return close();
  items.value = choices;
  const { cursorX, cursorY } = term.buffer.active;
  const rowHeight = grid.height / term.rows;
  const x = grid.left + grid.width * cursorX / term.cols;
  const y = grid.top + rowHeight * cursorY;
  const height = Math.min(items.value.length, 10) * 24 + 10;
  const below = innerHeight - y - rowHeight - 8;
  const above = below < height && y > below;
  const maxHeight = Math.min(height, above ? y - 8 : below);
  const top = above ? y - maxHeight - 4 : y + rowHeight + 4;
  position.value = { left: Math.max(6, Math.min(x, innerWidth - 566)) + 'px', top: top + 'px', maxHeight: maxHeight + 'px' };
  nextTick(() => { if (popup.value) popup.value.scrollTop = 0; });
}

function accept(index: number) {
  const term = props.terminal;
  const choice = items.value[index];
  if (!term || !choice || awaitingEcho || currentLine !== commandLine(term)) return close();
  close();
  term.input(choice.suffix, true);
  term.focus();
}

function intercept(event: KeyboardEvent) {
  if (!items.value.length || awaitingEcho) return;
  if (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Shift') return;
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return close();
  if (event.key === 'Enter' && selected.value < 0) return close();
  if (!['Escape', 'Tab', 'Enter', 'ArrowUp', 'ArrowDown'].includes(event.key)) return close();
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.key === 'Escape') return close();
  if (event.key === 'Tab') return accept(Math.max(0, selected.value));
  if (event.key === 'Enter') return accept(selected.value);
  cancelDirectoryUpdate();
  const count = items.value.length;
  const step = event.key === 'ArrowUp' ? -1 : 1;
  selected.value = selected.value < 0 ? 0 : (selected.value + step + count) % count;
  popup.value?.children[selected.value]?.scrollIntoView({ block: 'nearest' });
}

watch([() => props.terminal, enabled, () => props.hostId, () => props.cwd], ([term, active], _, cleanup) => {
  const root = term?.element;
  if (!term || !root || !active) return;
  const listeners = [
    term.onKey(({ domEvent }) => {
      if (domEvent.key === 'Enter') clearDirectory();
      const edit = !domEvent.isComposing && !domEvent.ctrlKey && !domEvent.altKey && !domEvent.metaKey &&
        (domEvent.key.length === 1 || domEvent.key === 'Backspace');
      if (!edit) return close();
      cancelDirectoryUpdate();
      editing = true;
      awaitingEcho = true;
    }),
    term.onWriteParsed(() => suggest(term)),
    term.onResize(close),
  ];
  root.addEventListener('keydown', intercept, true);
  root.addEventListener('focusout', close);
  root.addEventListener('mousedown', close);
  root.addEventListener('wheel', close);
  cleanup(() => {
    close();
    clearDirectory();
    listeners.forEach(listener => listener.dispose());
    root.removeEventListener('keydown', intercept, true);
    root.removeEventListener('focusout', close);
    root.removeEventListener('mousedown', close);
    root.removeEventListener('wheel', close);
  });
}, { immediate: true, flush: 'post' });
</script>

<template>
  <el-button class="terminal-search-toggle completion-toggle" :class="{ active: enabled }" native-type="button"
    :disabled="disabled" :aria-label="title" :title="title" :aria-pressed="enabled" @click="toggle">
    <AppIcon :name="failed ? 'alert' : 'sparkles'" :size="15" />
  </el-button>
  <Teleport to="body">
    <div v-if="items.length" ref="popup" class="command-suggestions" :style="position" role="listbox" aria-label="命令补全">
      <div v-for="(item, index) in items" :key="item.suffix" role="option" :aria-selected="index === selected"
        :title="item.original || item.description" @mousedown.prevent @click="accept(index)">
        <AppIcon v-if="item.type" :name="item.type === 'directory' ? 'folderOpen' : 'file'" :size="14" />
        <code>{{ item.token }}</code><span v-if="item.description">{{ item.description }}</span>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.simple-host-terminal-header .completion-toggle {
  width: 32px;
  padding: 0;
}
.simple-host-terminal-header .completion-toggle.active {
  color: var(--ui-primary);
  background: var(--ui-primary-muted);
  border-color: var(--ui-primary-border);
}
.command-suggestions {
  position: fixed;
  z-index: 4000;
  width: min(560px, calc(100vw - 12px));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  box-sizing: border-box;
  background: var(--ui-card, white);
  color: var(--ui-foreground, #172237);
  border: 1px solid var(--ui-border, #cbd5e1);
  border-radius: 6px;
  box-shadow: 0 5px 18px rgb(0 0 0 / 20%);
  scrollbar-width: thin;
}
.command-suggestions [role=option] {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 24px;
  padding: 0 6px;
  cursor: pointer;
  border-radius: 4px;
}
.command-suggestions [aria-selected=true], .command-suggestions [role=option]:hover {
  background: var(--ui-primary-muted, #e0eaff);
  color: var(--ui-primary, #2563eb);
}
.command-suggestions code, .command-suggestions span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.command-suggestions code { flex: none; max-width: calc(100% - 24px); font: 400 13px/20px system-ui, sans-serif; }
.command-suggestions code:first-child { margin-left: 22px; max-width: 60%; }
.command-suggestions .app-icon { flex: none; color: var(--ui-muted-foreground, #52637a); }
.command-suggestions span { margin-left: auto; font-size: 12px; color: var(--ui-muted-foreground, #52637a); }
</style>
