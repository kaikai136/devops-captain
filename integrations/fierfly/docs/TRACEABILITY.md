# Traceability Matrix

> Links every task to its documentation, code files, and git commits.
> Updated after each task completion to maintain a full audit trail.

## How This Works

Every task has a **Task ID** (format: `M{milestone}.{task}`, e.g., `M1.4`).

This ID is used consistently across:
1. **This file** — records what was built, where, and when
2. **Git commits** — `feat(M1.4): implement command orchestrator`
3. **Code comments** — `// M1.4: Command Orchestrator` (at the top of primary files)
4. **Phase docs** — `docs/phases/phase-{n}.md` (detailed spec per task)
5. **PROGRESS.md** — current status dashboard

### Git Commit Convention

```
feat(M1.4): implement command orchestrator
fix(M2.3): handle SFTP timeout on large directories
refactor(M1.1): extract retry logic into shared utility
docs(M0): update phase-0 after scaffolding complete
test(M4.1): add edge case fixtures for df parser
```

Format: `{type}({taskID}): {description}`

Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`

### Code File Header Convention

Every primary file created by a task includes a comment header:

```typescript
/**
 * M1.4: Command Orchestrator
 * @see docs/phases/phase-1.md#task-14-command-orchestrator
 *
 * Handles multi-command execution, parallel runs, retry with
 * error context, and command fallbacks.
 */
```

---

## Completed Tasks

<!-- 
After completing a task, add an entry here:

### M{x}.{y}: Task Title
- **Status:** ✅ Complete
- **Date:** YYYY-MM-DD
- **Phase Doc:** [phase-{x}.md](phases/phase-{x}.md#task-xy)
- **Files Created:**
  - `path/to/file1.ts`
  - `path/to/file2.ts`
- **Files Modified:**
  - `path/to/existing.ts` — added XYZ
- **Tests:**
  - `server/tests/path/to/test.test.ts`
- **Commits:**
  - `abc1234` feat(M{x}.{y}): description
- **Verification:** All checks passed ✅
- **Notes:** Any deviations from spec, discovered issues, etc.
-->

_No tasks completed yet._

## M11.8: Electron Dynamic Port Signal (PORT=0 fix)

- **Status:** ✅ Complete
- **Date:** 2026-04-26
- **Phase Doc:** M11.2 (Electron Desktop Wrapper)
- **Files Modified:**
  - `server/src/index.ts` — fixed `PORT=0` guard (`!= null` instead of `||`); emits `FIERFLY_PORT:<actualPort>` to stdout after bind so the Electron `utilityProcess` parent can read the OS-assigned port
- **Tests:** Existing server suite unaffected
- **Commits:**
  - `fix(M11.8): emit FIERFLY_PORT signal and fix PORT=0 fallback`
- **Verification:** `electron/main.js` `stdout` handler already parses `FIERFLY_PORT:<n>`; server now emits the signal ✅
- **Notes:** `Number('0') || 3001` evaluated to 3001 (0 is falsy), causing PORT=0 to be silently ignored. Fixed with explicit null check.

## EX6-C.8: Branded Loading Spinner Rollout

- **Status:** ✅ Complete
- **Date:** 2026-04-18
- **Phase Doc:** [phase-ex6.md](phases/phase-ex6.md)
- **Files Created:**
  - `client/src/components/ui/spinner.tsx`
- **Files Modified:**
  - `client/src/components/Login/LoginScreen.tsx`
  - `client/src/components/Login/AddServerForm.tsx`
  - `client/src/components/Terminal/TerminalView.tsx`
  - `client/src/components/Services/ServicesView.tsx`
  - `client/src/components/Agent/AgentPanel.tsx`
  - `client/src/components/Agent/AgentView.tsx`
  - `client/src/components/Agent/UIAgentView.tsx`
  - `client/src/components/ServerAdmin/FirewallSection.tsx`
  - `client/src/components/ServerAdmin/LogsSection.tsx`
  - `client/src/components/ServerAdmin/PackagesSection.tsx`
  - `client/src/components/ServerAdmin/CronSection.tsx`
  - `client/src/components/ServerAdmin/SecuritySection.tsx`
  - `client/src/components/ServerAdmin/NetworkSection.tsx`
  - `client/src/components/ServerAdmin/StorageSection.tsx`
  - `client/src/components/ServerAdmin/WebServerSection.tsx`
  - `client/src/components/Desktop/WallpaperPicker.tsx`
  - `client/src/components/Desktop/SessionTile.tsx`
  - `client/src/components/FileExplorer/FileSearchDialog.tsx`
  - `client/src/components/FileExplorer/TrashDialog.tsx`
  - `client/src/components/FileExplorer/UploadDropZone.tsx`
  - `client/src/components/DynamicUI/DynamicUITabView.tsx`
  - `client/src/components/Observatory/ObservatoryView.tsx`
- **Verification:**
  - `npm run test:client` passed (36 files, 539 tests) ✅
  - Search check confirmed no `Loader2` usage remains in `client/src/**` ✅
- **Notes:**
  - `npm run build --workspace=client` reports unrelated pre-existing TypeScript errors in Dynamic UI and Command Palette type paths.

## M1.1: SSH Connection Manager

- **Files Created:**
  - `server/src/ssh/connection-manager.ts`
- **Verification:** TypeScript compiles, service registers in container ✅

## M1.2: LLM Provider + OpenAI

- **Files Created:**
  - `server/src/llm/provider.ts` — LLMProvider interface, SYSTEM_PROMPT, buildTextPrompt
  - `server/src/llm/providers/openai.ts` — OpenAIProvider using responses.parse + zodTextFormat
- **Verification:** TypeScript compiles, OpenAI SDK v5.23 API validated ✅

## M1.3: Parsing Pipeline

- **Files Created:**
  - `server/src/parsers/pipeline.ts`
- **Verification:** TypeScript compiles, registers as service ✅

## M1.4: Command Orchestrator

- **Files Created:**
  - `server/src/orchestrator/orchestrator.ts`
- **Verification:** TypeScript compiles, parallel execution + retry logic implemented ✅

## M1.5: Terminal WebSocket Bridge

- **Files Created:**
  - `server/src/routes/terminal.ts`
- **Verification:** TypeScript compiles, WebSocket route registered ✅

## M1.6: Config Store

- **Files Created:**
  - `server/src/config/store.ts`
- **Verification:** CRUD via REST API works, persists to `~/.fierfly/servers.json` ✅

## M1.7: API Routes (Phase 1)

- **Files Created:**
  - `server/src/routes/servers.ts`
- **Modified:**
  - `server/src/index.ts` — wired all services + routes
- **Verification:** `GET/POST/PUT/DELETE /api/servers` all work, connect/disconnect/status endpoints registered ✅

## M1.8: Frontend Shell (Layout)

- **Files Created:**
  - `client/src/store/app-store.ts` — Zustand store with servers, tabs, terminal state
  - `client/src/lib/api.ts` — API client for server CRUD + connection
  - `client/src/components/Shell/Sidebar.tsx` — server list + connection controls
  - `client/src/components/Shell/TabContainer.tsx` — tab bar + content area
  - `client/src/components/Shell/TerminalPanel.tsx` — bottom toggle panel
  - `client/src/components/Shell/Layout.tsx` — main layout composition
- **Modified:**
  - `client/src/App.tsx` — replaced Phase 0 status card with Shell Layout
- **Verification:** TypeScript compiles, UI renders at :3000 ✅

## M1.9: Terminal Component (xterm.js)

- **Files Created:**
  - `client/src/components/Terminal/TerminalView.tsx` — xterm.js + FitAddon + AttachAddon + WebSocket
- **Verification:** TypeScript compiles, component integrated into TerminalPanel ✅

## M2.1: Dashboard Backend

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files Created:**
  - `server/src/parsers/schemas/system.ts` — Zod schemas: SystemInfo, DiskUsage, MemoryInfo, Network, SystemDashboard
  - `server/src/parsers/deterministic/df.ts` — Deterministic parser for `df -h`
  - `server/src/parsers/deterministic/free.ts` — Deterministic parser for `free -m`
  - `server/src/parsers/deterministic/ip.ts` — Deterministic parser for `ip -brief addr`
  - `server/src/parsers/deterministic/system-info.ts` — Combined parser for `uname -a && uptime -p && cat /etc/os-release`
  - `server/src/parsers/deterministic/index.ts` — Barrel export of all parsers
  - `server/src/routes/system.ts` — 3 endpoints: full dashboard, disk-only, memory-only
- **Files Modified:**
  - `server/src/index.ts` — registered deterministic parsers + system routes
- **Verification:** All 3 endpoints return valid JSON via curl, all 4 steps parsed deterministically in ~8ms ✅
- **Notes:** Also satisfies M4.1 (df), M4.2 (free), M4.5 (ip) — these parsers were built as part of the dashboard.

## M2.2: Dashboard Frontend

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files Created:**
  - `client/src/components/Dashboard/DashboardView.tsx` — Main dashboard with auto-refresh, loading/error states
  - `client/src/components/Dashboard/UptimeCard.tsx` — System info card: uptime, OS, kernel, arch
  - `client/src/components/Dashboard/MemoryCard.tsx` — RAM/Swap progress bars with percentages
  - `client/src/components/Dashboard/DiskCard.tsx` — Disk usage bars, color-coded by utilization
  - `client/src/components/Dashboard/NetworkCard.tsx` — Interface list with status and IPs
  - `client/src/lib/apps.ts` — App definitions registry (Dashboard, Files)
- **Files Modified:**
  - `client/src/lib/api.ts` — added SystemDashboard types + fetchSystemDashboard()
  - `client/src/components/Shell/TabContainer.tsx` — renders DashboardView/FileExplorerView by appId
  - `client/src/components/Shell/Sidebar.tsx` — added APPS launcher section
- **Verification:** Chrome DevTools MCP screenshot — dashboard renders with real data (hostname, OS, memory, disk, network) ✅

## M2.3: File Explorer Backend

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files Created:**
  - `server/src/security/validators.ts` — validatePath, shellEscape, validateContainerId, validatePid, validateServiceName
  - `server/src/routes/files.ts` — 7 SFTP endpoints: list, read, write, mkdir, rename, delete, download
- **Files Modified:**
  - `server/src/index.ts` — registered file routes
- **Verification:** curl verified directory listing, file read, path traversal blocked (400 response) ✅
- **Notes:** Also contributes to M5.1/M5.2 — security validators built early.

## M2.4: File Explorer Frontend

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files Created:**
  - `client/src/components/FileExplorer/FileExplorerView.tsx` — Breadcrumb navigation, directory loading, file viewer integration
  - `client/src/components/FileExplorer/FileList.tsx` — Table view with Name/Size/Modified/Permissions, inline rename, delete with confirm
  - `client/src/components/FileExplorer/FileViewer.tsx` — Text file editor with save, modified indicator
  - `client/src/components/FileExplorer/FileActions.tsx` — New File/New Folder buttons with inline input
- **Files Modified:**
  - `client/src/lib/api.ts` — added file CRUD functions (fetchFiles, readFile, writeFile, createDirectory, renameFile, deleteFile)
- **Verification:** Chrome DevTools MCP — root listing displays, directory navigation works, file operations verified ✅

## M2.5: File Operations (CRUD)

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files:** Integrated across M2.3 + M2.4 files
- **Verification:** End-to-end in browser: create file → edit → save (75B) → rename → create folder → delete folder → delete file. All operations confirmed via API ✅

## M2.6: Auto-Refresh

- **Status:** ✅ Complete
- **Date:** 2026-04-04
- **Phase Doc:** [phase-2.md](phases/phase-2.md)
- **Files:** `client/src/components/Dashboard/DashboardView.tsx` — setInterval at 30s, "last updated" timestamp display
- **Verification:** Dashboard shows latency (5ms) and "just now" timestamp, updates on interval ✅

---

## Task Index (Quick Reference)

| Task ID | Title | Phase Doc | Primary Files | Status |
|---------|-------|-----------|---------------|--------|
| M0.1 | Initialize Monorepo | [phase-0](phases/phase-0.md) | `package.json`, `server/`, `client/`, `shared/` | ✅ |
| M0.2 | Service Container | [phase-0](phases/phase-0.md) | `server/src/services/base-service.ts`, `container.ts` | ✅ |
| M0.3 | Shared Types | [phase-0](phases/phase-0.md) | `shared/types.ts` | ✅ |
| M0.4 | Fastify Server Setup | [phase-0](phases/phase-0.md) | `server/src/index.ts` | ✅ |
| M0.5 | React + Vite + Tailwind | [phase-0](phases/phase-0.md) | `client/src/App.tsx`, `vite.config.ts` | ✅ |
| M0.6 | Dev Script | [phase-0](phases/phase-0.md) | root `package.json` | ✅ |
| M1.1 | SSH Connection Manager | [phase-1](phases/phase-1.md) | `server/src/ssh/connection-manager.ts` | ✅ |
| M1.2 | LLM Provider + OpenAI | [phase-1](phases/phase-1.md) | `server/src/llm/provider.ts`, `providers/openai.ts` | ✅ |
| M1.3 | Parsing Pipeline | [phase-1](phases/phase-1.md) | `server/src/parsers/pipeline.ts` | ✅ |
| M1.4 | Command Orchestrator | [phase-1](phases/phase-1.md) | `server/src/orchestrator/orchestrator.ts` | ✅ |
| M1.5 | Terminal WebSocket | [phase-1](phases/phase-1.md) | `server/src/routes/terminal.ts` | ✅ |
| M1.6 | Config Store | [phase-1](phases/phase-1.md) | `server/src/config/store.ts` | ✅ |
| M1.7 | API Routes (Phase 1) | [phase-1](phases/phase-1.md) | `server/src/routes/servers.ts` | ✅ |
| M1.8 | Frontend Shell | [phase-1](phases/phase-1.md) | `client/src/components/Shell/`, `store/app-store.ts`, `lib/api.ts` | ✅ |
| M1.9 | Terminal Component | [phase-1](phases/phase-1.md) | `client/src/components/Terminal/TerminalView.tsx` | ✅ |
| M2.1 | Dashboard Backend | [phase-2](phases/phase-2.md) | `server/src/routes/system.ts`, `parsers/schemas/system.ts`, `parsers/deterministic/*.ts` | ✅ |
| M2.2 | Dashboard Frontend | [phase-2](phases/phase-2.md) | `client/src/components/Dashboard/`, `lib/apps.ts` | ✅ |
| M2.3 | File Explorer Backend | [phase-2](phases/phase-2.md) | `server/src/routes/files.ts`, `security/validators.ts` | ✅ |
| M2.4 | File Explorer Frontend | [phase-2](phases/phase-2.md) | `client/src/components/FileExplorer/` | ✅ |
| M2.5 | File Operations | [phase-2](phases/phase-2.md) | (integration across files routes + frontend) | ✅ |
| M2.6 | Auto-Refresh | [phase-2](phases/phase-2.md) | `client/src/components/Dashboard/DashboardView.tsx` | ✅ |
| M3.1 | Docker Backend | [phase-3](phases/phase-3.md) | `server/src/routes/docker.ts` | ⬜ |
| M3.2 | Docker Frontend | [phase-3](phases/phase-3.md) | `client/src/components/Docker/` | ⬜ |
| M3.3 | Docker Log Streaming | [phase-3](phases/phase-3.md) | WebSocket log handler | ⬜ |
| M3.4 | Process Manager Backend | [phase-3](phases/phase-3.md) | `server/src/routes/processes.ts` | ⬜ |
| M3.5 | Process Manager Frontend | [phase-3](phases/phase-3.md) | `client/src/components/Processes/` | ⬜ |
| M3.6 | Services Manager | [phase-3](phases/phase-3.md) | `server/src/routes/services.ts` | ⬜ |
| M4.1 | Parser: `df -h` | [phase-4](phases/phase-4.md) | `server/src/parsers/deterministic/df.ts` | ✅ |
| M4.2 | Parser: `free -m` | [phase-4](phases/phase-4.md) | `server/src/parsers/deterministic/free.ts` | ✅ |
| M4.3 | Parser: `ps aux` | [phase-4](phases/phase-4.md) | `server/src/parsers/deterministic/ps-aux.ts` (done in M7.1) | ✅ |
| M4.4 | Parser: `ls -la` | [phase-4](phases/phase-4.md) | N/A — skipped (SFTP readdir() used) | ⏭️ |
| M4.5 | Parser: `ip -brief addr` | [phase-4](phases/phase-4.md) | `server/src/parsers/deterministic/ip.ts` | ✅ |
| M4.6 | Parser: `systemctl` | [phase-4](phases/phase-4.md) | `server/src/parsers/deterministic/systemctl.ts`, `schemas/services.ts` | ✅ |
| M4.7 | Caching Layer | [phase-4](phases/phase-4.md) | `server/src/cache/output-cache.ts` | ✅ |
| M4.8 | LLM Usage Stats | [phase-4](phases/phase-4.md) | `server/src/llm/usage-tracker.ts`, `server/src/routes/stats.ts` | ✅ |
| M5.1 | Command Validation | [phase-5](phases/phase-5.md) | `server/src/security/validators.ts` | ✅ |
| M5.2 | Path Validation | [phase-5](phases/phase-5.md) | `server/src/security/validators.ts` | ✅ |
| M5.3 | Credential Encryption | [phase-5](phases/phase-5.md) | `server/src/security/encryption.ts`, `server/src/config/store.ts` | ✅ |
| M5.4 | Error Handling | [phase-5](phases/phase-5.md) | `server/src/security/validators.ts` (sanitizeErrorMessage, shellEscape) | ✅ |
| M5.5 | Test Suite | [phase-5](phases/phase-5.md) | `server/tests/security/` (81 + 22 tests) | ✅ |
| M5.6 | UI Polish | [phase-5](phases/phase-5.md) | `client/src/components/` (Terminal, Desktop, FileViewer, Dashboard, Login) | ✅ |
| M7.1 | Terminal Settings | [phase-7](phases/phase-7.md) | `client/src/store/preferences-store.ts`, `client/src/components/Terminal/TerminalView.tsx` | ✅ |
| M7.2 | Server Admin App | [phase-7](phases/phase-7.md) | See M7.2 detailed entry below | ✅ |
| M6.1 | Desktop & File Icons | [phase-6](phases/phase-6.md) | `client/src/components/ui/FileIcon.tsx` | ✅ |
| M6.2 | Context Menus | [phase-6](phases/phase-6.md) | `client/src/components/ui/context-menu.tsx` | ✅ |
| M6.3 | Wallpaper System | [phase-6](phases/phase-6.md) | `client/src/components/Desktop/Wallpaper.tsx`, `client/src/lib/wallpapers.ts` | ✅ |
| M6.4 | Theme System | [phase-6](phases/phase-6.md) | `client/src/styles.css`, `client/src/store/theme-store.ts` | ✅ |
| M6.5 | Window Chrome Polish | [phase-6](phases/phase-6.md) | `client/src/store/window-store.ts`, `client/src/components/Desktop/Window.tsx` | ✅ |
| M6.6 | Taskbar & Start Menu | [phase-6](phases/phase-6.md) | `client/src/components/Desktop/Taskbar.tsx`, `StartMenu.tsx` | ✅ |
| M6.7 | File Operations | [phase-6](phases/phase-6.md) | `client/src/store/clipboard-store.ts`, `server/src/routes/files.ts`, `FileListNew.tsx` | ✅ |
| M6.8 | Toast System | [phase-6](phases/phase-6.md) | `client/src/components/ui/sonner.tsx` | ✅ |
| M6.9 | Keyboard Shortcuts | [phase-6](phases/phase-6.md) | `client/src/hooks/useKeyboardShortcuts.ts`, `FileListNew.tsx` | ✅ |
| M6.10 | Selection & Multi-Select | [phase-6](phases/phase-6.md) | `client/src/hooks/useSelection.ts`, `FileListNew.tsx`, `FileExplorerView.tsx` | ✅ |
| M6.11 | Login Flow | [phase-6](phases/phase-6.md) | `client/src/components/Desktop/StartMenu.tsx`, `Login/` | ✅ |

---

## M7.4–M7.6: Appearance + General + Notifications

**Status:** ✅ Complete  
**Spec:** [phase-7.md](phases/phase-7.md)  

### Files Modified

| File | Change |
|------|--------|
| `client/src/store/preferences-store.ts` | Added 6 new fields (accentColorIndex, autoRefreshInterval, dateFormat, showToasts, toastPosition + setters), ACCENT_PRESETS (8 oklch entries), applyAccentColor(), resetAllPreferences(), DateFormat/ToastPosition types |
| `client/src/store/theme-store.ts` | Rewrote: Theme = 'dark'\|'light'\|'auto', resolvedTheme, prefers-color-scheme listener, applyTheme re-applies accent color |
| `client/src/components/Desktop/SettingsView.tsx` | 6-page sidebar (General/Appearance/Wallpaper/Terminal/Notifications/About), rewrote AppearancePage (accent swatches + theme auto + icon size), added GeneralPage (clock format + auto-refresh), added NotificationsPage (toast toggle/position + clear cache + reset all) |
| `client/src/components/Desktop/Taskbar.tsx` | Clock uses dateFormat preference (12h/24h), theme icon uses resolvedTheme |
| `client/src/components/ui/sonner.tsx` | Uses resolvedTheme, toastPosition, showToasts suppression |
| `client/src/components/Terminal/TerminalView.tsx` | Uses resolvedTheme instead of theme |
| `client/tests/store/preferences-store.test.ts` | Added 15 new tests for M7.4/M7.5/M7.6 preferences (accent, dateFormat, autoRefresh, toasts, reset) |

### Verification

- TypeScript: Clean compilation, no errors
- Tests: 307 total (228 server + 79 client), all passing
- 15 new preference tests cover all new fields + resetAllPreferences

---

## M7.2: Server Admin App

**Status:** ✅ Complete  
**Spec:** [phase-7.md](phases/phase-7.md)  

### Files Created

| File | Purpose |
|------|---------|
| `server/src/parsers/schemas/serveradmin.ts` | 18+ Zod schemas for all 8 sections |
| `server/src/parsers/deterministic/ss.ts` | parseSsListening, parseSsConnections |
| `server/src/parsers/deterministic/ufw.ts` | parseUfwStatus |
| `server/src/parsers/deterministic/etc-passwd.ts` | parseEtcPasswd |
| `server/src/parsers/deterministic/who.ts` | parseWho, parseLast |
| `server/src/parsers/deterministic/sshd-config.ts` | parseSshdConfig |
| `server/src/parsers/deterministic/nginx.ts` | parseNginxSites, parseNginxConfigTest, parseCertbotCertificates |
| `server/src/parsers/deterministic/apt.ts` | parseAptUpgradable, parseDpkgCount |
| `server/src/parsers/deterministic/crontab.ts` | parseCrontab, parseSystemCrontab |
| `server/src/parsers/deterministic/du.ts` | parseDu |
| `server/src/parsers/deterministic/findmnt.ts` | parseFindmnt, parseSwapon |
| `server/src/parsers/deterministic/ip-route.ts` | parseIpRoute, parseResolvConf |
| `server/src/parsers/deterministic/journalctl.ts` | parseJournalctl, parseDmesg |
| `server/src/routes/serveradmin.ts` | 11 REST endpoints (8 GET, 2 POST, 1 DELETE) |
| `client/src/components/ServerAdmin/ServerAdminView.tsx` | Main shell with sidebar navigation |
| `client/src/components/ServerAdmin/NetworkSection.tsx` | Ports, connections, routes, DNS |
| `client/src/components/ServerAdmin/FirewallSection.tsx` | UFW CRUD + toggle |
| `client/src/components/ServerAdmin/SecuritySection.tsx` | Users, sessions, SSH config, fail2ban |
| `client/src/components/ServerAdmin/WebServerSection.tsx` | Nginx sites, config test, SSL certs |
| `client/src/components/ServerAdmin/PackagesSection.tsx` | Installed count, upgradable packages |
| `client/src/components/ServerAdmin/CronSection.tsx` | Cron job list |
| `client/src/components/ServerAdmin/LogsSection.tsx` | Journal/dmesg/syslog viewer |
| `client/src/components/ServerAdmin/StorageSection.tsx` | Mounts, dir sizes, swap |
| `server/tests/parsers/serveradmin-parsers.test.ts` | 51 parser tests covering all 23 parsers |

### Files Modified

| File | Change |
|------|--------|
| `server/src/parsers/deterministic/index.ts` | Barrel export expanded from 8 to 31 parsers |
| `server/src/index.ts` | Registered serverAdminRoutes |
| `client/src/components/ui/FileIcon.tsx` | Added ServerAdminIcon |
| `client/src/lib/apps.ts` | Added serveradmin AppDefinition |
| `client/src/store/window-store.ts` | Added serveradmin defaults + singleInstance |
| `client/src/components/Desktop/WindowManager.tsx` | Added ServerAdminView case |
| `client/src/components/Desktop/Desktop.tsx` | Added desktop icon + context menu entry |
| `client/src/lib/api.ts` | Added 8 interfaces + 11 API functions |

### Verification

- TypeScript: Clean (only pre-existing FileStatInfo error)
- Tests: 137 total (95 server + 42 client), all passing
- Parser tests: 51 dedicated tests covering all 23 new parsers

---

## M5.1–M5.5: Security Hardening + Test Suite

**Status:** ✅ Complete  
**Spec:** [phase-5.md](phases/phase-5.md)  

### Files Created

| File | Purpose |
|------|---------|
| `server/src/security/encryption.ts` | AES-256-GCM credential encryption: encrypt, decrypt, isEncrypted |
| `server/tests/security/encryption.test.ts` | 22 tests for encryption module (roundtrip, unicode, backward compat) |

### Files Rewritten

| File | Change |
|------|--------|
| `server/src/security/validators.ts` | 53 → 367 lines: ALLOWED_COMMANDS (60+ patterns), BLOCKED_COMMANDS (17 patterns), SecurityError class, enhanced validators (containerId 12-64 hex, PID 1-4194304, signal 1-31), new validators (validateDockerImageRef, validateISODate, validateLogSource, validatePositiveInt), sanitizeErrorMessage |
| `server/tests/security/validators.test.ts` | 16 → 81 tests: full coverage of all validators, allowlist/blocklist, shellEscape, sanitizeErrorMessage, constants integrity |

### Files Modified (Security Hardening)

| File | Change |
|------|--------|
| `server/src/config/store.ts` | Encrypt passwords on save (AES-256-GCM), decrypt on load, auto-migrate plaintext, file perms 0600/0700 |
| `server/src/routes/serveradmin.ts` | Fixed CRITICAL: validate unit with validateServiceName + shellEscape, validate source with validateLogSource |
| `server/src/routes/docker.ts` | Fixed CRITICAL: replaced start-only since regex with validateISODate + shellEscape, removed local isValidDockerRef, shellEscape on docker run args |
| `server/src/routes/services.ts` | Replaced local isValidServiceName with central validateServiceName, added shellEscape to systemctl/journalctl |
| `server/src/routes/taskmanager.ts` | Added validateSignal import and usage for kill endpoint |
| `docs/PROGRESS.md` | M5.1-M5.5 marked ✅, milestone 5/6, changelog entry |

### Security Findings Fixed

| Severity | Location | Issue | Fix |
|----------|----------|-------|-----|
| CRITICAL | serveradmin.ts logs | `unit` param interpolated into journalctl with zero validation | validateServiceName + shellEscape |
| CRITICAL | docker.ts logs | `since` validated with start-only regex `^\d{4}-\d{2}-\d{2}` allowing injection after date | validateISODate (fully anchored) + shellEscape |
| HIGH | docker.ts run | env vars, volumes, command args joined without escaping | shellEscape on all user values |
| MEDIUM | docker.ts, services.ts | Duplicate local validators instead of central | Unified to central validators.ts |
| MEDIUM | docker.ts | isValidDockerRef too permissive | Replaced with isValidContainerIdParam (hex 12-64) |

### Verification

- TypeScript: Clean (only pre-existing FileStatInfo error)
- Tests: 224 total (182 server + 42 client), all passing
- Security validator tests: 81
- Encryption tests: 22
- All 2 CRITICAL + 1 HIGH injection vectors fixed

---

## M5.6: UI Polish

**Status:** ✅ Complete  
**Spec:** [phase-5.md](phases/phase-5.md)  

### Files Modified

| File | Change |
|------|--------|
| `client/src/components/Terminal/TerminalView.tsx` | Added loading overlay, context menu (Copy/Paste/Clear/Select All), reconnect banner, theme-aware dark/light colors, connection status tracking |
| `client/src/components/Desktop/Desktop.tsx` | Wired View submenu (icon sizes), Sort by submenu, Refresh handler, About Fierfly dialog, dynamic icon sizing from preferences |
| `client/src/components/Desktop/DesktopLayout.tsx` | Global keyboard shortcuts: F5 (refresh), Ctrl/Cmd+Shift+Esc (Task Manager) |
| `client/src/components/FileExplorer/FileViewer.tsx` | Replaced `alert()` with `toast()`, added success toast on save, added Retry button on error state |
| `client/src/components/FileExplorer/FileList.tsx` | Replaced `alert()` with `toast()` for delete/rename errors |
| `client/src/components/FileExplorer/FileActions.tsx` | Replaced `alert()` with `toast()` for create errors |
| `client/src/components/Dashboard/DashboardView.tsx` | Added proper empty state with Refresh button (replaced `return null`) |
| `client/src/components/Login/LoginScreen.tsx` | Added loading spinner while fetching servers (`loadingServers` state) |
| `client/src/store/preferences-store.ts` | Added `desktopIconSize` (small/medium/large) and `desktopSortBy` (name/type/date) preferences with persistence |
| `docs/phases/phase-5.md` | Expanded M5.6 spec into 5 detailed subtasks (M5.6a-M5.6e) |
| `docs/PROGRESS.md` | M5.6 marked ✅, M5 milestone 6/6, changelog entry |

### Verification

- TypeScript: Clean compilation (zero errors)
- Tests: 224 total (182 server + 42 client), all passing
- Zero `alert()` calls remaining in codebase
- All desktop context menu items functional
- Terminal has loading, context menu, reconnect UI, theme-aware colors
- Global shortcuts: F5 and Cmd+Shift+Esc working

---

## M4.6–M4.8: Deterministic Parsers + Caching + LLM Stats

**Status:** ✅ Complete  
**Spec:** [phase-4.md](phases/phase-4.md)  

### Context

M4.1, M4.2, M4.5 were already done in M2.1. M4.3 (ps-aux) was done in M7.1. M4.4 (ls-la) skipped — project uses SFTP. This entry covers the remaining M4.6, M4.7, M4.8 tasks.

### Files Created

| File | Purpose |
|------|---------|
| `server/src/parsers/schemas/services.ts` | Zod schema: `ServiceInfoSchema`, `ServiceListSchema` |
| `server/src/parsers/deterministic/systemctl.ts` | `parseSystemctlListUnits` — extracted from services.ts inline parser |
| `server/src/cache/output-cache.ts` | `OutputCache` — hash-based cache with TTL, stats, server invalidation |
| `server/src/llm/usage-tracker.ts` | `LLMUsageTracker` — tracks tokens, cost, latency per LLM call |
| `server/src/routes/stats.ts` | `GET /api/stats/llm` + `POST /api/stats/llm/reset` |
| `server/tests/parsers/systemctl.test.ts` | 11 tests for systemctl parser + Zod validation |
| `server/tests/cache/output-cache.test.ts` | 12 tests for OutputCache (get/set/TTL/invalidate/stats) |
| `server/tests/llm/usage-tracker.test.ts` | 13 tests for LLMUsageTracker (recording, cost, models, reset) |

### Files Modified

| File | Change |
|------|--------|
| `server/src/parsers/deterministic/index.ts` | Added systemctlParser to allParsers[] (31 → 32 parsers) |
| `server/src/routes/services.ts` | Removed inline parseServiceList(), imported parseSystemctlListUnits from deterministic parser |
| `server/src/parsers/pipeline.ts` | Added cache integration (check before parse, store after), usage tracker recording, `parsedBy: 'cache'` variant |
| `server/src/orchestrator/orchestrator.ts` | Pass serverId to pipeline.parse() for cache keying, updated StepResult.parsedBy to include 'cache' |
| `server/src/index.ts` | Created OutputCache + LLMUsageTracker, wired to pipeline, registered statsRoutes, added serveradmin to auto-reconnect, cache stats in /api/v1/status |
| `AGENTS.md` | Added Output Cache + LLM Usage Tracking patterns to §7 Backend Patterns |
| `.github/copilot-instructions.md` | Added Output Cache + LLM Usage Tracking to Key Patterns |
| `docs/phases/phase-4.md` | Complete rewrite with current state: M4.3 done, M4.4 skipped, M4.6-M4.8 detailed specs |
| `docs/PROGRESS.md` | M4 marked ✅ 8/8, all tasks updated, changelog entry |

### Verification

- TypeScript: Clean (only pre-existing FileStatInfo error)
- Tests: 260 total (218 server + 42 client), all passing
- Systemctl parser: 11 tests (typical, failed, mixed states, sorting, filtering, edge cases)
- OutputCache: 12 tests (get/set, TTL expiration, invalidation, stats, reset)
- LLM Usage Tracker: 13 tests (recording, cost estimation, model pricing, reset)
- Pipeline integrates cache and usage tracker seamlessly

---

## M6: Desktop UI System (Complete)

### M6.5: Window Chrome Polish ✅
**Completed:** 2026-04-08

| File | Changes |
|------|---------|
| `client/src/store/window-store.ts` | Added SnapZone type, preSnap field, snapWindow(), setSnapPreview(), restoreWindow() from preSnap |
| `client/src/components/Desktop/Window.tsx` | detectSnapZone() (8px edge), un-maximize on drag (proportional), snap preview during drag, snap commit on mouseup |
| `client/src/components/Desktop/DesktopLayout.tsx` | SnapPreview component (border-primary/40, backdrop-blur), cleaned up to use useKeyboardShortcuts hook |

### M6.7: File Operation UI (Copy/Paste) ✅
**Completed:** 2026-04-08

| File | Changes |
|------|---------|
| `client/src/store/clipboard-store.ts` | **NEW** — Zustand store: ClipboardEntry[], copy/cut/clear/hasEntries |
| `server/src/routes/files.ts` | Added POST /files/copy (cp -r via exec), POST /files/move (SFTP rename), shellEscapeForCopy() |
| `client/src/lib/api.ts` | Added copyFile(), moveFile() API functions |
| `client/src/components/FileExplorer/FileListNew.tsx` | Clipboard integration, handleCopy/Cut/Paste, context menu Cut/Copy/Paste functional |
| `client/tests/store/clipboard-store.test.ts` | **NEW** — 9 tests: copy, cut, clear, hasEntries, switching ops |
| `server/tests/routes/files.test.ts` | **NEW** — 10 tests: shellEscapeForCopy, command construction |

### M6.9: Keyboard Shortcuts ✅
**Completed:** 2026-04-08

| File | Changes |
|------|---------|
| `client/src/hooks/useKeyboardShortcuts.ts` | **NEW** — Global shortcuts: Alt+F4 (close), Ctrl+Space (start menu), Ctrl+Tab (cycle), Ctrl+` (terminal), Ctrl+Shift+Esc (task manager) |
| `client/src/components/Desktop/DesktopLayout.tsx` | Replaced inline keyboard handler with useKeyboardShortcuts() hook, removed unused store imports |
| `client/src/components/FileExplorer/FileListNew.tsx` | File-local shortcuts: Ctrl+C/X/V/A, Delete, F2, F5, Enter, Escape |

### M6.10: Selection & Multi-Select ✅
**Completed:** 2026-04-08

| File | Changes |
|------|---------|
| `client/src/hooks/useSelection.ts` | **NEW** — Generic hook: click/Ctrl+Click/Shift+Click range, selectAll, clearSelection, getSelectedItems |
| `client/src/components/FileExplorer/FileListNew.tsx` | Selection integration in DetailsView/ListView/IconGridView (bg-primary/12 highlight, opacity-50 for cut items), status bar selection count, containerRef for keyboard events |
| `client/src/components/FileExplorer/FileExplorerView.tsx` | selectedCount state, onSelectionChange callback, status bar shows "N selected" |
| `client/tests/hooks/useSelection.test.ts` | **NEW** — 13 tests: click, ctrl+click, shift+click range, selectAll, clearSelection, getSelectedItems |

### M6.11: Login Flow ✅
**Completed:** 2026-04-08

| File | Changes |
|------|---------|
| `client/src/components/Desktop/StartMenu.tsx` | Added Lock + Switch User buttons in footer (lucide Lock, ArrowLeftRight icons) |

### Verification

- TypeScript: Clean (no real errors, only TailwindCSS lint suggestions)
- Tests: 292 total (228 server + 64 client), all passing
- useSelection hook: 13 tests (click, ctrl, shift range, selectAll, clear, getSelectedItems)
- Clipboard store: 9 tests (copy, cut, clear, hasEntries, switching ops)
- File copy/move: 10 tests (shell escaping, command construction)

---

## M8.1: Fail2ban Management

### Files Created

| File | Purpose |
|------|---------|
| `server/src/parsers/deterministic/fail2ban.ts` | Deterministic parser for `fail2ban-client status <jail>` output |
| `docs/phases/phase-8.md` | Phase 8 spec — Server Admin CRUD operations (M8.1–M8.8) |

### Files Modified

| File | Changes |
|------|---------|
| `server/src/security/validators.ts` | Added `validateIpAddress()`, `validateJailName()`, 3 fail2ban commands to allowlist |
| `server/src/parsers/schemas/serveradmin.ts` | Added `Fail2banJailDetailSchema`, `Fail2banJailDetail` type |
| `server/src/routes/serveradmin.ts` | Added 4 endpoints: GET jail detail, POST ban, POST unban, POST reload |
| `client/src/lib/api.ts` | Added `Fail2banJailDetail` interface, `fetchFail2banJailDetail`, `fail2banBanIp`, `fail2banUnbanIp`, `fail2banReload` |
| `client/src/components/ServerAdmin/SecuritySection.tsx` | Interactive fail2ban tab: clickable jails, jail detail, ban/unban IP, reload config |
| `server/tests/security/validators.test.ts` | Added 14 tests for `validateIpAddress` and `validateJailName` |
| `server/tests/parsers/serveradmin-parsers.test.ts` | Added 5 tests for `parseFail2banJailStatus` |

### Verification

- TypeScript: Clean compile (no errors)
- Tests: 321 total (242 server + 79 client), all passing
- New validator tests: 14 (IPv4, IPv6, injection attacks, jail name validation)
- New parser tests: 5 (typical output, no banned IPs, multiple log files, missing fields, Zod validation)

---

## M8.2: Firewall Advanced Rules

### Files Created

| File | Purpose |
|------|---------|
| `server/src/parsers/deterministic/ufw-apps.ts` | Deterministic parser for `sudo ufw app list` output |

### Files Modified

| File | Changes |
|------|---------|
| `server/src/security/validators.ts` | Added `validateCidr()`, `validatePortRange()`, `validateUfwAppName()`; expanded UFW allowlist with deny, advanced (from IP/CIDR), app list, app allow/deny patterns |
| `server/src/parsers/schemas/serveradmin.ts` | Added `AddAdvancedFirewallRuleSchema`, `UfwAppProfileSchema`, `UfwAppListSchema`, `AllowDenyAppSchema` with derived types |
| `server/src/routes/serveradmin.ts` | Added 3 endpoints: POST advanced rule, GET app profiles, POST allow/deny app |
| `client/src/lib/api.ts` | Added `AdvancedFirewallRule`, `UfwAppProfile` interfaces + `addAdvancedFirewallRule()`, `fetchUfwAppProfiles()`, `allowDenyUfwApp()` |
| `client/src/components/ServerAdmin/FirewallSection.tsx` | Tabbed UI: Basic Rules, Advanced Rules (IP/CIDR + port range + comment), App Profiles (list + allow/deny) |
| `server/tests/security/validators.test.ts` | Added 18 tests for `validateCidr`, `validatePortRange`, `validateUfwAppName` |
| `server/tests/parsers/serveradmin-parsers.test.ts` | Added 6 tests for `parseUfwAppList` |

### Verification

- TypeScript: Clean compile (no errors)
- Tests: 339 total (260 server + 79 client), all passing
- New validator tests: 18 (CIDR notation, port ranges, UFW app names, injection attacks)
- New parser tests: 6 (typical output, Zod validation, empty list, blank lines, no header)

---

## M8.3: Nginx Site Management

### Files Created

None (all changes to existing files).

### Files Modified

| File | Changes |
|------|--------|
| `server/src/security/validators.ts` | Added `validateNginxSiteName()`; expanded nginx allowlist with enable/disable/reload/restart/config read commands |
| `server/src/parsers/schemas/serveradmin.ts` | Added `NginxSiteConfigSchema`, `NginxSiteConfig` type |
| `server/src/routes/serveradmin.ts` | Added 6 endpoints: POST enable/disable site, POST reload/restart, GET site config, POST test config |
| `client/src/lib/api.ts` | Added `NginxSiteConfig` interface + `enableNginxSite()`, `disableNginxSite()`, `reloadNginx()`, `restartNginx()`, `fetchNginxSiteConfig()`, `testNginxConfig()` |
| `client/src/components/ServerAdmin/WebServerSection.tsx` | Full rewrite: enable/disable toggles per site, reload/restart/test buttons, config viewer dialog |
| `server/tests/security/validators.test.ts` | Added 6 tests for `validateNginxSiteName` (valid names, path traversal, injection, long names) |

### Verification

- TypeScript: Clean compile (no errors)
- Tests: 345 total (266 server + 79 client), all passing
- New validator tests: 6 (site names, path traversal, command injection, edge cases)

---

## EX3: Smart Layout Engine & Progressive UI — Completed

> 26/26 tasks complete. 12 new templates (27 total), progressive rendering pipeline, entrance animations, 117 QA tests. 2,224 total tests (1,778 server + 446 client).

### EX3-B.3: Expand to 25+ Templates
- **Status:** ✅ Complete
- **Files created:** `server/src/dynamic-ui/templates/docker-images.ts`, `docker-compose.ts`, `memory-analysis.ts`, `network-interfaces.ts`, `system-logs-journal.ts`, `ssl-certificates.ts`, `environment-variables.ts`, `git-repositories.ts`, `database-status.ts`, `backup-status.ts`, `kernel-modules.ts`, `port-scan.ts`
- **Files modified:** `server/src/dynamic-ui/templates/index.ts` (12 new imports, ALL_TEMPLATES expanded to 27)
- **Verification:** All 27 templates pass DynamicViewSchema.safeParse(); 383 dynamic-ui tests passing

### EX3-B.4: FakeLLM Generator
- **Status:** ✅ Complete
- **Files created:** `server/src/dynamic-ui/fake-generator.ts` (FakeLLMGenerator class: generate, generateFromCommand, generateAll, hasTemplate, size)
- **Verification:** Deterministic view generation from all 27 templates; tested in ex3-template-qa.test.ts

### EX3-C.1: WorkingView & Mutation Tools
- **Status:** ✅ Complete
- **Files created:** `server/src/dynamic-ui/working-view.ts` (WorkingView class + createSkeleton helper: addWidget, replaceWidget, updateMetadata, addTab, addSidebarItem, addSection, getSnapshot, getDiff, validate)
- **Verification:** All mutation methods tested; getDiff tracks changes; validate uses DynamicViewSchema

### EX3-C.2: layout_update Event Pipeline
- **Status:** ✅ Complete
- **Files modified:** `server/src/agent/executor.ts` (LayoutUpdatePhase type, layout_update AgentEvent), `client/src/hooks/useUIAgent.ts` (layout_update parseServerMessage + store handler), `client/src/components/Agent/AgentPanel.tsx` (layout_update AgentEventType)
- **Verification:** WebSocket events flow from executor → useUIAgent → store

### EX3-C.3: Early Window Opening
- **Status:** ✅ Complete
- **Files modified:** `client/src/components/Agent/UIAgentView.tsx` (preview opens on isRunning, skeleton loading with animated pulse placeholders)
- **Verification:** Window opens immediately when generation starts; shows skeleton before first partial_view

### EX3-C.4: Multi-Step Executor Prompt
- **Status:** ✅ Complete
- **Files created:** `server/src/dynamic-ui/prompts/multi-step.ts` (buildMultiStepPrompt + formatClassification)
- **Verification:** Generates structured prompt with skeleton, classification, build order, widget selection rules

### EX3-D.1: DynamicUIWindow Component
- **Status:** ✅ Complete
- **Files modified:** `client/src/components/DynamicUI/DynamicAppWindow.tsx` (GenerationPhase type, phase-based rendering, SkeletonBody component, phase-aware footer with generation stats)
- **Verification:** Renders loading/skeleton/progressive/complete phases correctly

### EX3-D.2: View Toolbar
- **Status:** ✅ Complete
- **Files modified:** `client/src/components/DynamicUI/DynamicAppWindow.tsx` (Copy JSON button with clipboard + toast)
- **Verification:** Toolbar: Regenerate, Copy JSON, JSON toggle, Pin, Save as App

### EX3-D.3: Entrance Animations
- **Status:** ✅ Complete
- **Files modified:** `client/src/styles.css` (widgetEnter/tabSlideIn @keyframes, .animate-widget-enter with --stagger-index, prefers-reduced-motion), `client/src/components/DynamicUI/WidgetRenderer.tsx` (index prop, stagger), `client/src/components/DynamicUI/ContentRenderer.tsx` (index prop), `client/src/components/DynamicUI/layouts/StackLayout.tsx`, `GridLayout.tsx`, `TabsLayout.tsx` (pass index, animate-tab-slide-in)
- **Verification:** Widgets enter with staggered fade+translateY; tabs slide in; animations disabled with prefers-reduced-motion

### EX3-D.4: Template QA Tests
- **Status:** ✅ Complete
- **Files created:** `server/tests/dynamic-ui/ex3-template-qa.test.ts` (117 tests: 27 template schema validation, FakeLLMGenerator API, WorkingView mutations, multi-step prompts, layout patterns)
- **Files modified:** `server/tests/dynamic-ui/template-library.test.ts` (assertion updated ≥25), `server/tests/dynamic-ui/generator.test.ts` (cat /var/log/syslog→system-logs-journal)
- **Verification:** All 383 dynamic-ui tests passing; all 2,224 tests passing (1,778 server + 446 client)

---

## EX4: LLM Observatory — Completed

> Phoenix-inspired embedded LLM tracing. 16/16 tasks complete. 133 backend tests + 75 frontend tests = 208 new tests.

### EX4-A.1: Trace & Span Zod Schemas
- **Status:** ✅ Complete
- **Files created:** `shared/schemas/observatory.ts`
- **Files modified:** `shared/schemas/index.ts`
- **Tests:** `server/tests/observatory/schemas.test.ts` — 42 tests
- **Verification:** All schemas validate, reject invalid data, infer correct types

### EX4-A.2: TraceStore (In-Memory Ring Buffer)
- **Status:** ✅ Complete
- **Files created:** `server/src/observatory/trace-store.ts`
- **Tests:** `server/tests/observatory/trace-store.test.ts` — 35 tests
- **Verification:** Ring buffer FIFO eviction, cumulative rollup, tree building, event emission

### EX4-A.3: Instrumentation Context (AsyncLocalStorage)
- **Status:** ✅ Complete
- **Files created:** `server/src/observatory/context.ts`
- **Tests:** `server/tests/observatory/context.test.ts` — 14 tests
- **Verification:** withTrace/withSpan auto parent-child linking, async context propagation

### EX4-B.1: Instrument ModelRouter
- **Status:** ✅ Complete
- **Files modified:** `server/src/llm/model-router.ts`
- **Tests:** `server/tests/llm/model-router-spans.test.ts` — 7 tests
- **Verification:** reason/chat/fast/summarize create LLM spans with model, tokens, content

### EX4-B.2: Instrument Agent Pipeline
- **Status:** ✅ Complete
- **Files modified:** `server/src/agent/ui-agent.ts`, `executor.ts`, `planner.ts`, `reflector.ts`, `investigation-agent.ts`
- **Tests:** `server/tests/agent/agent-spans.test.ts` — 11 tests
- **Verification:** UIAgent/Executor/Planner/Reflector/InvestigationAgent emit spans

### EX4-B.3: Instrument DynamicUIGenerator
- **Status:** ✅ Complete
- **Files modified:** `server/src/dynamic-ui/generator.ts`
- **Tests:** `server/tests/dynamic-ui/generator-spans.test.ts` — 5 tests
- **Verification:** Generator creates traces with CHAIN root and LLMGenerate child span

### EX4-C.1: Observatory REST Routes
- **Status:** ✅ Complete
- **Files created:** `server/src/routes/observatory.ts`
- **Files modified:** `server/src/index.ts`
- **Tests:** `server/tests/routes/observatory.test.ts` — 19 tests (REST + WS)
- **Verification:** GET traces/traceId/spanId/stats, POST clear, content stripping

### EX4-C.2: WebSocket Live Trace Events
- **Status:** ✅ Complete
- **Files modified:** `server/src/routes/observatory.ts`
- **Tests:** Included in `server/tests/routes/observatory.test.ts`
- **Verification:** WS /ws/observatory broadcasts trace:start/end, span:start/end events

### EX4-D.1: Observatory App Registration
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/ObservatoryView.tsx`
- **Files modified:** `client/src/components/ui/FileIcon.tsx` (ObservatoryIcon), `client/src/lib/apps.ts`, `client/src/components/Desktop/WindowManager.tsx`, `client/src/components/Desktop/Window.tsx`, `client/src/store/window-store.ts`, `client/src/components/Desktop/StartMenu.tsx`
- **Tests:** `client/tests/components/Observatory/registration.test.ts` — 3 tests
- **Verification:** Desktop app, Start Menu, Command Palette, lazy loading

### EX4-D.2: Trace List View
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/TraceListView.tsx`, `client/src/store/observatory-store.ts`
- **Tests:** `client/tests/components/Observatory/TraceListView.test.tsx` — 10 tests, `client/tests/store/observatory-store.test.ts` — 17 tests
- **Verification:** Table with status/name/trigger/tokens/cost/latency, filtering, WebSocket updates

### EX4-D.3: Observatory Stats Dashboard
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/StatsPanel.tsx`
- **Tests:** `client/tests/components/Observatory/StatsPanel.test.tsx` — 5 tests
- **Verification:** 6 stat-cards with formatted tokens, cost, latency, model/kind breakdowns

### EX4-E.1: Trace Detail Layout
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/TraceDetailView.tsx`
- **Tests:** `client/tests/components/Observatory/TraceDetailView.test.tsx` — 8 tests
- **Verification:** Two-panel resizable layout (tree 60% + detail 40%), header + footer

### EX4-E.2: Trace Tree Component
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/TraceTree.tsx`
- **Tests:** `client/tests/components/Observatory/TraceTree.test.tsx` — 7 tests
- **Verification:** Recursive tree, color-coded SpanKind icons, expand/collapse, connector lines

### EX4-E.3: Timeline Bars
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/TimelineBar.tsx`
- **Tests:** `client/tests/components/Observatory/TimelineBar.test.tsx` — 7 tests
- **Verification:** Horizontal bars relative to trace total, color-coded by kind, min-width

### EX4-E.4: Span Detail Panel
- **Status:** ✅ Complete
- **Files created:** `client/src/components/Observatory/SpanDetailPanel.tsx`
- **Tests:** `client/tests/components/Observatory/SpanDetailPanel.test.tsx` — 8 tests
- **Verification:** Per-kind detail views, input/output/attributes tabs, error display

### EX4-E.5: Live Trace Updates
- **Status:** ✅ Complete
- **Files created:** `client/src/hooks/useObservatorySocket.ts`
- **Tests:** `client/tests/hooks/useObservatorySocket.test.ts` — 10 tests
- **Verification:** WebSocket hook with auto-reconnect, exponential backoff capped at 30s

---

## EX5: CLI App Generation with Sandbox Discovery — In Progress

### EX5-A.1: CLI Discovery Command Allowlist
- **Status:** ✅ Complete
- **Files modified:** `server/src/agent/command-allowlist.ts` — 22 new regex patterns added (which, command -v, type, --help, -h, help, --version, -v, -V, version, man, apropos, dpkg, rpm, apt list/show, brew info, snap info, flatpak info)
- **Tests:** `server/tests/agent/command-allowlist.test.ts` — 7 new test blocks (60+ assertions), 32 total passing
- **Verification:** All CLI discovery patterns validated; injection attacks rejected

### EX5-B.1: SandboxManager Service
- **Status:** ✅ Complete
- **Files created:** `server/src/agent/sandbox-manager.ts`
- **Tests:** `server/tests/agent/sandbox-manager.test.ts` — 33 tests (detectBaseImage: 8, create: 5, exec: 3, install: 5, destroySandbox: 4, destroyAll: 2, getSandbox/listActive: 3, auto-destroy timer: 2, lifecycle: 1)
- **Verification:** SandboxManager extends BaseService; create/exec/install/destroySandbox/destroyAll with mocked SSH; OS auto-detection; TTL auto-cleanup; resource limits (--memory=256m, --cpus=0.5, --network=none, --pids-limit=100)

### EX5-B.2: sandbox_exec Agent Tool
- **Status:** ✅ Complete
- **Files created:** `server/src/agent/tools/sandbox-exec.ts`
- **Files modified:** `server/src/agent/tools/types.ts` (added `sandboxManager?`, `activeSandboxId?` to ToolContext), `server/src/agent/tools/index.ts` (exported sandboxExecTool)
- **Tests:** `server/tests/agent/sandbox-exec.test.ts` — 17 tests (metadata: 1, success path: 3, guard no-manager: 1, guard no-sandbox: 1, allowlist rejection: 1, sandbox blocks: 4, error handling: 2, allowlist integration: 4)
- **Verification:** Route commands through SandboxManager.exec(); read-only allowlist + sandbox-specific block patterns (curl|bash, apt/pip install); caches output in previousOutputs; graceful error handling

### EX5-A.2: Form CommandTemplate & Submit Wiring
- **Status:** ✅ Complete
- **Files created:** `client/src/lib/command-template.ts` (shellEscape + composeCommand utilities)
- **Files modified:** `shared/schemas/dynamic-view.ts` (added commandTemplate, confirmSubmit, confirmMessage to FormWidgetSchema), `client/src/components/DynamicUI/WidgetRenderer.tsx` (FormCommandWrapper component wiring onSubmit → compose command → execute action), `server/src/agent/tools/types.ts` (added sandboxManager + activeSandboxId to ToolContext)
- **Tests:** `client/tests/lib/command-template.test.ts` — 14 tests (shellEscape: 5, composeCommand: 9 — string values, numbers, boolean flags, omit empty, special chars, complex templates, whitespace cleanup)
- **Verification:** FormWidget onSubmit → composeCommand(template, values) → executeWidgetAction() with optional ConfirmDialog; new schema fields validated by Zod

### EX5-B.3: Two-Phase Agent Flow
- **Status:** ✅ Complete
- **Files modified:** `server/src/agent/ui-agent.ts` (sandbox lifecycle in generateCore: create → install → wire context → try/finally destroy; extractToolName helper; UIAgentOptions extended with sandboxMode/toolName; constructor deps extended with sandboxManager/toolRegistry), `server/src/routes/agent-ui.ts` (SandboxManager import, AgentUIRouteDeps extended, sandboxManager/toolRegistry passed to UIAgent, ClientMessage extended with sandboxMode/toolName, forwarded to agent.generate())
- **Tests:** `server/tests/agent/ui-agent-sandbox.test.ts` — 16 tests (lifecycle: 4 — create/install/destroy/context wiring/tool registration; fallback: 3 — creation failure/install failure/destroy failure; disabled: 3 — sandboxMode false/omitted/no manager; abort: 1 — cleanup on abort; extractToolName: 4 — explicit/pattern/fallback; dedup: 1 — skip duplicate registration)
- **Verification:** Sandbox created before agent loop, destroyed in finally block; graceful fallback on Docker unavailability; sandbox context wired into ToolContext for sandbox_exec tool; tool registry dynamically extended with sandbox_exec

### EX5-B.4: Frontend Sandbox Toggle
- **Status:** ✅ Complete
- **Files modified:** `client/src/components/Agent/UIAgentView.tsx` (Shield icon + Switch toggle + Tooltip with Docker-aware messaging; sandboxEnabled/dockerAvailable state; useEffect Docker check on mount; handleGenerate passes sandboxMode option; disabled when Docker unavailable or running), `client/src/hooks/useUIAgent.ts` (GenerateOptions interface with sandboxMode/toolName; generate signature updated to accept options; WebSocket message conditionally includes sandboxMode/toolName), `client/src/lib/api.ts` (checkDockerAvailable function using fetchDockerContainers)
- **Tests:** `client/tests/components/SandboxToggle.test.tsx` — 12 tests (rendering: 4, Docker availability: 3, toggle interaction: 2, generate with sandbox options: 3)
- **Verification:** Toggle renders with Shield icon and "Sandbox Mode" label; disables when Docker unavailable; sandboxMode passed through WebSocket when enabled; all 2,011 tests passing (1,593 server + 418 client)

### EX5-C.1: User App Persistence (Backend)
- **Status:** ✅ Complete
- **Files created:** `server/src/dynamic-ui/app-store.ts` (AppStore class with CRUD + disk persistence + TemplateRegistry integration; SavedAppSchema/CreateAppSchema/UpdateAppSchema Zod schemas; UUID generation; JSON file storage at ~/.fierfly/user-apps/), `server/src/routes/app-store.ts` (5 REST endpoints: GET/POST /api/dynamic-ui/apps, GET/PUT/DELETE /api/dynamic-ui/apps/:id), `server/tests/dynamic-ui/app-store.test.ts` (28 tests: CRUD 8, disk persistence 5, validation 4, TemplateRegistry integration 5, schema tests 4, misc 2), `server/tests/routes/app-store.test.ts` (9 route logic tests)
- **Files modified:** `server/src/index.ts` (AppStore import, instantiation, init, setTemplateRegistry, appStoreRoutes registration)
- **Verification:** All 2,048 tests passing (1,630 server + 418 client); apps persisted to disk as individual JSON files; reloaded on server restart; auto-registered as UITemplates for command pattern matching

### EX5-C.2: Save As App UI (Frontend)
- **Status:** ✅ Complete
- **Files created:** `client/src/components/DynamicUI/SaveAsAppDialog.tsx` (Save As App dialog with name/icon picker/CLI tool/description/tags fields; Lucide icon grid picker; createSavedApp API call; success/error toast notifications), `client/tests/components/SaveAsAppDialog.test.tsx` (15 tests: rendering 3, pre-fill 4, icon picker 2, save action 3, validation 3)
- **Files modified:** `client/src/lib/api.ts` (added SavedApp/CreateAppInput/UpdateAppInput types + fetchSavedApps/fetchSavedApp/createSavedApp/updateSavedApp/deleteSavedApp API functions), `client/src/components/DynamicUI/DynamicAppWindow.tsx` (added Save as App button in toolbar, showSaveDialog state, SaveAsAppDialog integration with pre-fill from view meta), `client/src/components/DynamicUI/index.ts` (added SaveAsAppDialog barrel export)
- **Verification:** All 2,063 tests passing (1,630 server + 433 client); Save button visible in DynamicAppWindow toolbar; dialog pre-fills from view title/description/meta.tool/icon; icon picker grid with 56 icons; validation prevents save without name/icon/cliTool

### EX5-C.3: App Launcher Integration
- **Status:** ✅ Complete
- **Files created:** `client/src/store/saved-app-store.ts` (Zustand store: apps[], loading, fetched; fetchApps→API, removeApp→API+local filter, openApp→openDynamicUIWindow), `client/tests/store/saved-app-store.test.ts` (8 tests: initial state, fetchApps success/error/loading-guard, removeApp success/API-call/error, openApp)
- **Files modified:** `client/src/components/Desktop/StartMenu.tsx` (added "My Apps" subsection in All Apps list view + compact row in pinned view; fetch saved apps on first open; filteredSavedApps search), `client/src/components/Desktop/CommandPalette.tsx` (added "My Apps" CommandGroup with saved apps; fetch on palette open; handleOpenSavedApp callback), `client/tests/components/CommandPalette.test.tsx` (added saved-app-store mock + icon-helper mock + 5 new tests: fetch on open, skip if fetched, My Apps group visible, hidden when empty, cliTool text)
- **Verification:** All 2,076 tests passing (1,630 server + 446 client); saved apps appear in Start Menu "My Apps" section + Command Palette "My Apps" group; search filters by name/cliTool/tags; opening a saved app launches openDynamicUIWindow with stored view JSON

### EX5-A.3: CLI Introspection Prompt Engineering
- **Status:** ✅ Complete
- **Files modified:** `server/src/agent/planner.ts` (added "CLI Tool UI Pattern" section with examples for restic/nginx, cli-introspection dataSourceHint pattern, guidance for full-management + complex + needsWrite), `server/src/agent/executor.ts` (added buildCLIIntrospectionGuidance() method with 3-phase workflow: Discovery→UI Mapping→Form CommandTemplate Wiring; injected into system prompt when dataSourceHints contains 'cli-introspection'; includes CLI→widget mapping table and meta.tool guidance), `server/tests/agent/planner.test.ts` (5 new tests: CLI Tool UI Pattern section, cli-introspection hint, CLI examples, full-management instruction, complex complexity), `server/tests/agent/executor.test.ts` (2 new tests: CLI guidance included for introspection requests, omitted for non-CLI requests)
- **Verification:** All 2,083 tests passing (1,637 server + 446 client); planner prompt recognizes "build UI for X" patterns; executor adds structured CLI discovery workflow when cli-introspection hint is present

---

## M12: Backend Architecture Refactor

> Domain service layer + CommandPolicy chokepoint. Spec: [phase-12.md](phases/phase-12.md). ADR: [ADR-023](DECISIONS.md#adr-023-domain-service-layer--command-policy-chokepoint).

### M12.1: CommandPolicy Chokepoint
- **Status:** ✅ Complete
- **Files created:** `server/src/services/policy/command-policy.ts` (CommandPolicy class: evaluate, assertAllowed, isAllowed, getRiskLevel, getAuditLog cap 500, getStats, setMode, getMode), `server/tests/services/policy/command-policy.test.ts` (29 tests: allowlist, blocklist, modes enforce/audit/off, audit log, risk levels)
- **Files modified:** `server/src/ssh/connection-manager.ts` (added `policy` field, optional resolution in `_init()`, `assertAllowed()` call inside `exec()` before ssh2; `setPolicy()` for tests bypassing the container), `server/src/index.ts` (registers `command-policy` BEFORE `ssh`)
- **Verification:** 29 tests passing; `FIERFLY_POLICY_MODE` env switches modes at boot; BLOCKED_COMMANDS always wins regardless of mode

### M12.2: DockerService + Slim docker.ts
- **Status:** ✅ Complete
- **Files created:** `server/src/services/domain/base.ts` (DomainService base, ServiceResult<T>, ServiceError, ok/fail/sendResult/tryRoute, helpers requireConnected/exec/safeExec/execAction), `server/src/services/domain/docker-service.ts` (listContainers/listImages/containerAction/runContainer/removeContainer/removeImage/getLogs/inspectContainer; container ID validation 12-64 hex), `server/tests/services/domain/docker-service.test.ts` (6 tests)
- **Files modified:** `server/src/routes/docker.ts` (rewritten as thin HTTP wrappers; `send()` helper un-flattens `{containers, dockerAvailable}` to legacy `{success, data, dockerAvailable}`), `server/src/index.ts` (DockerService instantiation + `app.register(dockerRoutes, { connectionManager, dockerService })`)
- **Verification:** All response shapes preserved (frontend zero changes); 6 unit tests + existing route tests pass

### M12.3: FilesService — Deferred
- **Status:** ⏭️ Deferred with rationale
- **Rationale:** `routes/files.ts` already uses SFTP (readdir/readFile/writeFile/rename/unlink), which bypasses CommandPolicy by design (ADR-007: SFTP for file ops, not shell). `validatePath()` is called at every entry. Wrapping SFTP in a domain service would add a layer without adding a policy gate or eliminating duplication. Revisit if SFTP grows orchestration logic.

### M12.4: Admin Domain Services (8)
- **Status:** ✅ Complete
- **Files created:**
  - `server/src/services/domain/admin/index.ts` (barrel)
  - `server/src/services/domain/admin/network-admin-service.ts` (getNetworkInfo parallel 6 cmds, setHostname, setDns, interfaceUp/Down)
  - `server/src/services/domain/admin/firewall-admin-service.ts` (getStatus, addRule, addAdvancedRule with IP/CIDR/portRange validation, deleteRule, toggle, listApps, allowDenyApp)
  - `server/src/services/domain/admin/security-admin-service.ts` (getSecurityInfo parallel passwd/who/last/sshd/fail2ban, getJailDetail, banIp/unbanIp, reloadFail2ban, createUser with PROTECTED_USERS guard, deleteUser refuses root, setPassword, addToGroup, killSession)
  - `server/src/services/domain/admin/webserver-admin-service.ts` (getWebServerInfo Nginx detection→sites+certs, enableSite/disableSite, reloadNginx/restartNginx, readSiteConfig, testNginxConfig)
  - `server/src/services/domain/admin/packages-admin-service.ts` (getPackageInfo, aptUpdate 120s, upgradeAll 300s, install/remove/upgradeOne, search)
  - `server/src/services/domain/admin/cron-admin-service.ts` (getCronInfo, addJob with optional `# description`, deleteJobByIndex, editJobByIndex)
  - `server/src/services/domain/admin/logs-admin-service.ts` (getLogs cap 1000, exportLogs cap 5000, journalctl/dmesg/tail with regex grep fallback)
  - `server/src/services/domain/admin/storage-admin-service.ts` (getStorageInfo parallel du/findmnt/swapon)
  - `server/tests/services/domain/admin-services.test.ts` (39 tests)
- **Files modified:** `server/src/index.ts` (8 service instantiations + container.register calls)
- **Verification:** 39 admin unit tests passing; all command construction, validator rejection, ServiceResult mapping (404/409/400), parallel exec count, edge cases covered

### M12.5: Decompose serveradmin.ts
- **Status:** ✅ Complete
- **Files modified:** `server/src/routes/serveradmin.ts` (rewritten 1,655 → ~520 lines; 8 sections delegating to admin services; helpers `send<T>(reply, promise)` with ServiceError catch + flatten `{message}` → `{success, message}`, `parseBody<T>` Zod safeParse with 400 reply; logs export endpoint sets text/plain Content-Type and Content-Disposition attachment header), `server/src/index.ts` (`app.register(serverAdminRoutes, { network, firewall, security, webServer, packages, cron, logs, storage })`)
- **Verification:** All response shapes preserved (frontend zero changes); existing serveradmin route integration tests pass

### M12.6: Domain Service Unit Tests
- **Status:** ✅ Complete
- **Files:** `server/tests/services/policy/command-policy.test.ts` (29), `server/tests/services/domain/admin-services.test.ts` (39), `server/tests/services/domain/docker-service.test.ts` (6) — total 74 new tests
- **Test infrastructure:** `bootService<T>()` helper instantiates ServiceContainer with `MockConnection` (vi.fn'd `exec`, default `getState→connected`), stub Orchestrator and ParsingPipeline, registers service-under-test, awaits `container.boot()`. `MockConnection extends BaseService` to satisfy two-phase boot.
- **Verification:** Full server suite **1,895/1,895 passing** (was 1,821 before M12; 74 net new). `cd server && npx tsc --noEmit` shows only the 3 known pre-existing errors (ui-agent.ts:343, generator.ts:262, observatory.ts:91 @types/ws).

### M12.7: Documentation
- **Status:** ✅ Complete
- **Files created:** `docs/phases/phase-12.md` (full task spec)
- **Files modified:** `docs/DECISIONS.md` (ADR-023 added before "Template for New ADRs"), `docs/PROGRESS.md` (M12 milestone row + task table + 2026-05-04 changelog entry), `docs/TRACEABILITY.md` (this entry), `docs/ARCHITECTURE.md` (domain layer note + updated request-flow diagram)
- **Verification:** Cross-references between ADR-023, phase-12, PROGRESS, TRACEABILITY all consistent

---

## EX8: LumenOS v3 Design System

> Glass redesign from a design handoff (kept outside the repository). Spec: [phase-ex8.md](phases/phase-ex8.md).

### EX8.1: Tokens + appearance plumbing
- **Status:** ✅ Complete
- **Files created:** `client/src/lib/lumen-theme.ts`, `client/src/hooks/useLumenAppearance.ts`, `client/tests/lib/lumen-theme.test.ts`, `client/public/icons/fluent/*` (+ LICENSE.txt), six wallpapers in `server/assets/wallpapers/system/`
- **Files modified:** `client/src/styles.css` (Lumen layer, presets, surfaces in `@layer components`), `store/preferences-store.ts` (`glassStrength`, `transparency`; `accentColorIndex` → `LUMEN_ACCENTS`), `store/theme-store.ts`, `App.tsx`, `Desktop/Wallpaper.tsx`, `Desktop/wallpapers.ts` (default Dusk), `client/package.json` (@fontsource)

### EX8.2–EX8.3: Primitives + window chrome
- **Status:** ✅ Complete
- **Files created:** `ui/menu-styles.tsx`, `ui/pane-sidebar.tsx`, `lib/format-shortcut.ts` (+ test)
- **Files modified:** all styled `ui/` primitives, `ui/FileIcon.tsx` (Fluent icons, `AppIcon`), `ui/app-window.tsx`, `Desktop/Window.tsx`, `store/window-store.ts` (`DOCK_RESERVE`), `Desktop/DesktopLayout.tsx`

### EX8.4–EX8.5: Shell, lock and sign-in
- **Status:** ✅ Complete
- **Files created:** `Desktop/QuickSettings.tsx`
- **Files modified:** `Desktop/{Taskbar,StartMenu,NotificationCenter,CommandPalette,Desktop,SessionSwitcher,SessionTile,WindowManager}.tsx`, `ui/sonner.tsx`, `lib/event-bus.ts` (`palette:toggle`), `Login/*`, `ControlCenter/*`; test `tests/components/CommandPalette.test.tsx` (+2)

### EX8.6: Apps
- **Status:** ✅ Complete
- **Files created:** `TaskManager/{parts,ProcessDetailCard}.tsx`, `Dashboard/{parts,ProcessorCard}.tsx`, `ServerAdmin/admin-ui.tsx`, `DynamicUI/widgets/widget-card.tsx`, `Agent/agent-ui.tsx`, `Terminal/lumen-terminal.ts`, `server/src/terminal/control.ts`; tests `client/tests/components/{process-detail,lumen-terminal}.test.tsx`, `server/tests/terminal/control.test.ts`
- **Files modified:** every app folder (FileExplorer, Settings, TaskManager, Dashboard, Terminal, Docker, Services, ServerAdmin, DynamicUI, Agent, Observatory, Fleet); `server/src/routes/{taskmanager,terminal}.ts`, `server/src/services/domain/taskmanager-service.ts`, `server/src/security/validators.ts`, `server/tests/services/domain/taskmanager-service.test.ts`

### EX8.7: Verification
- **Status:** ✅ Complete
- **Verification:** client 564 / server 2010 tests passing, both typechecks clean; Playwright side-by-side vs the prototype (13 screens × 2 themes at 1440×900, plus 1024×768); docs: `UI_DESIGN.md` §5–8, AGENTS.md §19 tokens
- **Commits:** branch `feat/lumen-v3-design` (`feat|fix(EX8.n): …`)

### EX8.8: Code editor (Monaco)
- **Status:** ✅ Complete
- **Files created:** `client/src/components/ui/{code-editor,code-editor-impl}.tsx`, `client/src/lib/{code-language,monaco-setup}.ts`, `client/src/monaco-workers.d.ts`; tests `client/tests/lib/code-language.test.ts`, `client/tests/components/code-editor.test.tsx`
- **Files modified:** `FileExplorer/FileViewer.tsx`, `Docker/ContainerFilesView.tsx`, `client/package.json` (`monaco-editor` 0.57.0, exact)
- **Verification:** Playwright — TS / JSON / nginx.conf in Files (dark + light), container Files editor, JSON worker flags a trailing comma, modified badge + Save; `vite build` emits the lazy editor chunk and per-language workers

### EX8.9: Task Manager — App history, Startup apps, Users, Services
- **Status:** ✅ Complete
- **Files created:** client `TaskManager/{AppHistoryTab,StartupTab,UsersTab,ServicesTab,kit}.tsx`, test `client/tests/components/taskmanager-pages.test.tsx`; server `services/domain/init-system.ts`, `parsers/deterministic/{systemd-analyze,sysv-init,app-usage,user-sessions,startup-items}.ts`, tests `server/tests/parsers/{systemd-analyze,sysv-init,app-usage,user-sessions,startup-items}.test.ts`, `server/tests/services/domain/taskmanager-pages.test.ts`, `server/tests/routes/{taskmanager,services-route}.test.ts`, `server/tests/security/ex89-allowlist.test.ts`
- **Files modified:** `TaskManager/TaskManagerView.tsx`, `client/src/lib/api.ts`; server `services/domain/{taskmanager-service,systemd-service,base}.ts`, `routes/{taskmanager,services}.ts`, `parsers/deterministic/systemctl.ts`, `parsers/schemas/{taskmanager,services}.ts`, `security/validators.ts`, `tests/services/domain/systemd-service.test.ts`
- **Verification:** client 593 / server 2154 tests; Playwright of the four pages on the SysV dev box

### EX8.10: HomeHub
- **Status:** ✅ Complete
- **Files created:** `client/src/components/HomeHub/{HomeHub,cards,hub-ui}.tsx`, `client/public/icons/hub/*` (34 SVG + LICENSE), `client/public/hub/*.jpg`, test `client/tests/components/home-hub.test.tsx`
- **Files modified:** `store/window-store.ts` (`homeHubOpen`, `toggleHomeHub`, `closeHomeHub`), `Desktop/Taskbar.tsx` (well: Launcher `Grip` · Home `House` · Search), `Desktop/DesktopLayout.tsx`, `styles.css` (keyframes)
- **Verification:** pixel diff vs the prototype per card; Playwright interactions (gauge drag 18°→24°, power, play, rooms, Escape and backdrop close)

### EX8.15: HomeHub glance
- **Status:** ✅ Complete
- **Files created:** `server/src/routes/glance.ts`, `server/tests/routes/glance.test.ts`, `client/src/components/HomeHub/glance.tsx`, `client/src/components/Desktop/WeatherCityPicker.tsx`
- **Files modified:** `server/src/index.ts`, `HomeHub/{HomeHub,cards,hub-ui}.tsx`, `Desktop/{DesktopLayout,SettingsView}.tsx`, `lib/api.ts`, `store/preferences-store.ts`, `client/tests/components/home-hub.test.tsx`
- **Verification:** client 611 / server 2159 tests; Playwright of every card on the dev box

### EX8.26: Home hub network card
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files modified:** `client/src/components/HomeHub/cards.tsx` (`NetworkTrafficCard` replaces `PlayerCard`; `addNetSample`, `useNetSeries`, `netStats`, `trafficPaths`, `formatSize`/`formatRate`, `niceRateCeil`, `formatOffset`), `HomeHub/glance.tsx` (`ServerPulse.net`), `HomeHub/HomeHub.tsx`, `client/tests/components/home-hub.test.tsx`
- **Files removed:** `client/public/hub/hub-album.jpg`
- **Tests:** `home-hub.test.tsx` › network series (rates, skipped / reset / gap readings, 15-minute window, stats, scale, paths) and network traffic card (empty states, readout and stats, history across mounts, interface switch, range, hover)
- **Verification:** Playwright on the dev box at 1440×900, measured (card and frame sizes unchanged, stats columns, axis line); palette validated on the measured frame background

### EX8.27: Open apps in the dock
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `client/tests/components/taskbar-open-apps.test.tsx`
- **Files modified:** `client/src/components/Desktop/Taskbar.tsx` (`DockTile` lane; unpinned windows always `running`), `client/src/styles.css` (`--dock-open`, `--dock-front`, `.dock-lane`, `.dock-lane-front`, `.dock-lane-bar`)
- **Verification:** Playwright on the dev box, measured in light and dark, both dock positions, dusk and alpine wallpapers

### EX8.28: Server list when the Fierfly server is down
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `client/tests/components/login-server-list.test.tsx`
- **Files modified:** `client/src/store/app-store.ts` (`serversError`; a failed load keeps the last list), `client/src/components/Login/LoginScreen.tsx` (message, Retry, 3 s retry)
- **Verification:** Playwright against a stopped, then started, backend: message shown, list back without a click

### EX8.29: Fleet overview
- **Status:** ✅ Complete
- **Date:** 2026-10-28
- **Files created:** `client/tests/components/fleet-dashboard.test.tsx`
- **Files modified:** `client/src/components/Fleet/FleetDashboardView.tsx` (`FleetDial`, `fleetTone`, `shortUptime`, `updatedAgo`; summary card, server cards, one-time CPU retry), `client/src/components/HomeHub/hub-ui.tsx` (`LED_TONES` exported), `client/src/lib/api.ts` (`cpu`, `avgCpuPercent`), `server/src/services/domain/fleet-service.ts` (`cat /proc/stat` step, per-server samples, `avgCpuPercent`), `server/tests/services/domain/fleet-service.test.ts`
- **Docs:** `docs/phases/phase-ex8.md` ("EX8.29")
- **Verification:** Playwright on the isolated app with two demo servers, dark and light, 1440 and 820 wide; measured dial text centring and card sizes

### EX8.30: File Explorer favourites follow the user's home
- **Status:** ✅ Complete
- **Date:** 2026-10-28
- **Files created:** `server/tests/routes/files-home.test.ts`, `client/tests/components/navigation-pane.test.tsx`
- **Files modified:** `server/src/services/domain/files-service.ts` (`homeDir`), `server/src/routes/files.ts` (`GET /api/servers/:id/files/home`), `server/tests/services/domain/files-service.test.ts`, `client/src/lib/api.ts` (`fetchHomeDir`), `client/src/components/FileExplorer/NavigationPane.tsx` (`useHomeFolders`, `favouritesFor`), `client/src/components/FileExplorer/FileExplorerView.tsx`
- **Docs:** `docs/phases/phase-ex8.md` ("EX8.30")
- **Verification:** Playwright on the demo server as `deploy`: favourites listed and Home opened `/home/deploy`

## EX9: Safe Agents — Action Catalog, Approvals, Local Models

> Agents run typed actions from a server-side catalog instead of shell commands. Spec: [phase-ex9.md](phases/phase-ex9.md), decision: ADR-024.

### EX9 docs: spec + ADR
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `docs/phases/phase-ex9.md`
- **Files modified:** `docs/DECISIONS.md` (ADR-024; ADR-014 status line points to it), `docs/PROGRESS.md` (EX9 row + section + changelog; backlog B.1 → EX9.3), `docs/SECURITY.md` (§4b agents: typed actions only)

### EX9.0: Remove the UI Agent's write tools
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/agent/tools/index.ts` (`ALL_AGENT_TOOLS` drops `execWriteCommandTool`, `sftpWriteTool`; modules kept for EX9.2)
- **Tests:** `server/tests/agent/tools/tools.test.ts` (8 tools, none write-tier), `server/tests/agent/executor.test.ts` ("default tool set (EX9.0)": both names → Unknown tool, no exec/getSftp)
- **Verification:** server 2180 passed (+1 skipped), `tsc -p server` clean

### EX9.1: Action catalog, runner, enforcement
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/actions/{index,types,quote,params,runner,tools}.ts`, `server/src/agent/actions/catalog/{index,define,system,network,services,docker,admin,files}.ts`, `server/src/services/policy/agent-scope.ts`
- **Files deleted:** `server/src/agent/tools/{exec-command,sftp-read,sandbox-exec}.ts`, `server/tests/agent/sandbox-exec.test.ts`
- **Files modified:** `services/policy/command-policy.ts` (agent-scope check in every mode, `assertSftpAllowed`), `ssh/connection-manager.ts` (`getSftp` asks the policy), `agent/tools/{index,types,tool-converter,get-server-context,grep-output}.ts`, `agent/{guardrails,command-allowlist,executor,reflector,error-recovery,ui-agent,investigation-agent}.ts`, `routes/agent-ui.ts`, `llm/providers/{fake-ssh-proxy,fake-scenarios,fake-progressive-scenario}.ts`; client `lib/api.ts` (`run_action`, `action`), `components/Agent/AgentView.tsx`
- **Docs:** `docs/phases/phase-ex9.md` (§1, §5, §6, "EX9.1 — as built"), `CLAUDE.md` (agent safety), `docs/ARCHITECTURE.md` (Mode 2 superseded note)
- **Tests created:** `server/tests/agent/actions/{quote-params,catalog,runner,scope-policy,tools}.test.ts`, `server/tests/llm/fake-mode-actions.test.ts`; rewritten `server/tests/agent/investigation-agent.test.ts`
- **Tests modified:** `tests/agent/{command-allowlist,guardrails,executor,fake-llm-e2e,agent-spans,investigation-progress,ui-agent-sandbox}.test.ts`, `tests/agent/tools/tools.test.ts`, `tests/agent/{helpers/mock-ssh,scenarios/system-overview}.ts`, `tests/routes/security-regressions.test.ts` (H2 rewritten for actions); client `tests/components/agent-progress.test.tsx`
- **Verification:** server 2203 passed (+1 skipped), client 624, both typechecks clean

### EX9.2: Approvals for change actions
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/actions/{approvals,audit}.ts`, `server/src/agent/actions/catalog/changes.ts`, `server/src/routes/actions.ts`; client `components/Agent/ApprovalCard.tsx`, `components/DynamicUI/view-actions.tsx`
- **Files modified:** server `agent/actions/{runner,params,types,tools,catalog/index,catalog/define}.ts`, `agent/investigation-agent.ts`, `agent/tools/types.ts`, `agent/executor.ts` (row-button prompt), `routes/{agent,dynamic-ui}.ts`, `config/store.ts` (`findServer`), `index.ts` (gate, audit, routes, shutdown); shared `schemas/dynamic-view.ts` (`WidgetActionRefSchema`, `command` optional); client `lib/api.ts`, `components/Agent/AgentView.tsx`, `components/DynamicUI/widgets/TableWidget.tsx`
- **Docs:** `docs/phases/phase-ex9.md` ("EX9.2 — as built"), `docs/API_SPEC.md` (Agent Actions & Approvals)
- **Tests created:** `server/tests/agent/actions/{approvals-audit,runner-change}.test.ts`, `server/tests/routes/view-actions.test.ts`, `client/tests/components/approvals.test.tsx`
- **Tests modified:** `server/tests/agent/actions/{catalog,runner}.test.ts`, `server/tests/agent/investigation-agent.test.ts`, `server/tests/parsers/dynamic-view-schema.test.ts`
- **Verification:** server 2257 passed (+2 skipped: the 0o600 file-mode checks on Windows), client 639, both typechecks clean; Playwright measurements in the phase doc
- **Follow-up (refactor):** EX2 write tools deleted (`server/src/agent/tools/{exec-write,sftp-write}.ts`); `agent/guardrails.ts` refuses the `write` tier; tests `tests/agent/{guardrails,tools/tools}.test.ts` updated

### EX9.3: Shared loop, Ollama, weak-model input handling
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/loop/{run-loop,tool-input}.ts`, `server/src/llm/providers/ollama.ts`
- **Files modified:** server `agent/investigation-agent.ts` (rewritten on the loop), `agent/executor.ts` (repair, prose calls), `agent/ui-agent.ts` (`actionBudget`), `agent/actions/{runner,tools,types}.ts` (aliases, coercion, `actionBudget`, `allowChange` through the context), `agent/tools/types.ts`, `llm/{provider,model-router,llm-settings-store}.ts`, `routes/llm.ts`, `index.ts`; client `lib/api.ts`, `components/Desktop/SettingsView.tsx` (AI page)
- **Docs:** `docs/phases/phase-ex9.md` (§8 + "EX9.3 — as built"), `docs/API_SPEC.md`, `CLAUDE.md`
- **Tests created:** `server/tests/agent/loop/{tool-input,run-loop}.test.ts`, `server/tests/llm/ollama.test.ts`, `client/tests/components/settings-ai.test.tsx`
- **Tests modified:** `server/tests/agent/{investigation-agent,investigation-progress,agent-spans}.test.ts`, `server/tests/llm/{model-router,llm-settings-store}.test.ts`, `server/tests/routes/llm.test.ts`
- **Verification:** server 2281 passed (+2 skipped), client 643, both typechecks clean; Playwright measurements in the phase doc

### EX9.4: Loop guard, context trimming, output caps, benchmark
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/loop/{loop-guard,context}.ts`, `server/src/agent/bench/bench.ts`, `server/scripts/agent-bench.ts`
- **Files modified:** `server/src/agent/loop/run-loop.ts` (guard, trimming, steps-left note, `stuck`), `server/src/agent/investigation-agent.ts` (context window, output budget, `repaired` flag), `server/src/agent/ui-agent.ts` (output budget), `server/src/agent/actions/{runner,tools}.ts` (`channelCap`, `modelOutputChars`, 60/40 cut), `server/src/agent/tools/types.ts` (`mutating`, `modelOutputChars`), `server/src/ssh/connection-manager.ts` (`ExecOptions.maxBytes`, `truncated`), `server/src/llm/providers/fake-ssh-proxy.ts` (bench outputs), `package.json` + `server/package.json` (`bench:agents`)
- **Docs:** `docs/phases/phase-ex9.md` ("EX9.4 — as built"), `CLAUDE.md` (bench command)
- **Tests created:** `server/tests/agent/loop/guards-budgets.test.ts`, `server/tests/agent/bench.test.ts`
- **Tests modified:** exec-call assertions in `server/tests/agent/{actions/runner,actions/runner-change,actions/tools,loop/run-loop,ui-agent-sandbox}.test.ts`, `server/tests/routes/view-actions.test.ts`
- **Verification:** server 2302 passed (+2 skipped), client 643, both typechecks clean; `scripts/agent-bench.ts` typechecked and `--help` run (no model calls)

### EX9.5: Secret redaction, untrusted-data marking
- **Status:** ✅ Complete (per-server agent login deferred — phase doc §10)
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/actions/redact.ts`
- **Files modified:** `server/src/agent/actions/{types,runner,tools}.ts` (`redacted` count, redaction in the runner and `formatForModel`, `markUntrusted`, `UNTRUSTED_RULE`), `server/src/agent/loop/run-loop.ts` (wraps action results for the model), `server/src/agent/executor.ts` (wraps action results, prompt rule), `server/src/agent/investigation-agent.ts` (prompt rule)
- **Docs:** `docs/phases/phase-ex9.md` (§10 scope note, "EX9.5 — as built"), `docs/SECURITY.md` §4b
- **Tests created:** `server/tests/agent/actions/redact-untrusted.test.ts`
- **Tests modified:** `server/tests/agent/executor.test.ts` (wrapping), `server/tests/agent/investigation-agent.test.ts` (prompt rule)
- **Verification:** server 2329 passed (+2 skipped), client 643, both typechecks clean

## M13: Release Readiness

> Prepare the repository to be made public. Spec: [phase-13.md](phases/phase-13.md).

### M13 docs: spec
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `docs/phases/phase-13.md`
- **Files modified:** `docs/PROGRESS.md` (M13 row, section, changelog), `docs/TRACEABILITY.md`

### M13.1: Third-party wallpapers removed
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files deleted:** `server/assets/wallpapers/system/{macos-big-sur-…-1455.jpg, macos-sequoia-forest-3840x2160-24082.jpg, windows11.jpg}` (Apple and Microsoft wallpapers)
- **Files modified:** `client/src/components/Desktop/Wallpaper.tsx` (a saved image missing from the server list falls back to `DEFAULT_WALLPAPER_ID`)
- **Tests created:** `client/tests/components/wallpaper-fallback.test.tsx`
- **Verification:** client 650 passed, `tsc -p client` clean; both sessions' saved wallpapers (`alpine.jpg`, `dusk.jpg`) remain

### M13.2: MIT licence
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `LICENSE` (MIT, © 2026 abhee235)
- **Files modified:** `package.json` (`"license": "MIT"`), `README.md` (licence links to the file)
- **Verification:** matches `electron/package.json` (already MIT); no code change

### M13.3: Docs and screenshots tidied
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files deleted (13 outdated screenshots):** `dev/screenshot.png`, `dev/screenshot-startmenu.png`, `dev/screenshot-docker-{containers,images,kong-logs,logs}.png`, `dev/observatory-{fixed-panels,llm-span,screenshot,slider-fixed,tool-span}.png`, `dev/personalize-working.png`, `dev/screenshot-login.png`
- **Files modified:** `docs/DECISIONS.md` (ADR-024/025), `docs/PROGRESS.md`, `docs/phases/{phase-ex9,phase-ex10}.md` ("Inspiration" sections → "Prior art"), `docs/phases/phase-ex8.md` and `docs/TRACEABILITY.md` (design handoff described without its folder), `server/src/agent/{actions/tools,context/manager,context/plan,loop/loop-guard,loop/tool-input}.ts` (comments), `client/src/components/{Agent/agent-ui,DynamicUI/widgets/GaugeWidget,DynamicUI/widgets/widget-card,Terminal/lumen-terminal}.ts(x)` (`@see` → phase-ex8), `server/tests/agent/context/plan.test.ts` (test name), `.gitignore` (`dev/screenshot.png`)
- **Verification:** both typechecks clean; context tests pass

### M13.4: README matches the code
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `README.md` (deterministic-first parsing; providers as built: OpenAI or Ollama; "What's in it" with the agents and their safety model; current layout; setup with the optional key, the dev SSH server, fake mode, tests and the Electron build), `CLAUDE.md` (stale README note removed)
- **Verification:** every app, script and path named in the README checked against `client/src/lib/apps.ts`, `package.json`, `dev/docker-compose.yml` and the tree; all linked docs exist

## EX10: Context Engineering for Agents

> One context plan per model window drives every agent budget. Spec: [phase-ex10.md](phases/phase-ex10.md), decision: ADR-025.

### EX10 docs: spec + ADR
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `docs/phases/phase-ex10.md`
- **Files modified:** `docs/DECISIONS.md` (ADR-025), `docs/PROGRESS.md` (EX10 row + section + changelog), `docs/TRACEABILITY.md`

### EX10.1: Model limits
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/llm/model-limits.ts`, `server/tests/llm/model-limits.test.ts`
- **Files modified:** `server/src/llm/provider.ts` (`limits`), `server/src/llm/providers/ollama.ts` (limits, `num_ctx`/`num_predict`/`think: false`, think fallback; `ollamaContextWindow`/`MAX_OLLAMA_CONTEXT` removed), `server/src/llm/providers/openai.ts` (`limits`, `contextWindow`), `server/src/llm/llm-settings-store.ts` (`ollama.contextWindow`), `server/src/routes/llm.ts` (owner window, `limits`, `residency`, `contextOptions`), `server/src/index.ts` (startup probe), `client/src/lib/api.ts` (`ModelLimits`, `OllamaResidency`), `client/src/components/Desktop/SettingsView.tsx` (Context window rows, Memory warning)
- **Docs:** `docs/phases/phase-ex10.md` ("EX10.1 — as built"), `docs/API_SPEC.md` (LLM config)
- **Tests modified:** `server/tests/llm/{ollama,llm-settings-store}.test.ts`, `server/tests/routes/llm.test.ts`, `client/tests/components/settings-ai.test.tsx`
- **Verification:** server 2346 passed (+2 skipped), client 645, both typechecks clean; Playwright measurements in the phase doc

### EX10.2: Context plan and manager
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/context/{plan,tokens,layers,manager}.ts`, `server/tests/agent/context/{plan,manager}.test.ts`
- **Files modified:** `server/src/agent/loop/run-loop.ts` (`plan`, `summarize`, prepare/observe around every call, `context`/`compacted` events, cut-off and overflow handling, `final.reason: 'length'`), `server/src/agent/investigation-agent.ts` (plan + summarizer; `length` → `max_steps_reached`)
- **Files deleted:** `server/src/agent/loop/context.ts`, `server/src/agent/context-manager.ts`, `server/tests/agent/context-manager.test.ts`
- **Docs:** `docs/phases/phase-ex10.md` (§2 wire wall, §3 drop/survival/forced, "EX10.2 — as built"), `CLAUDE.md` (context bullet)
- **Tests modified:** `server/tests/agent/loop/{run-loop,guards-budgets}.test.ts`
- **Verification:** server 2336 passed (+2 skipped; the EX2.13 context-manager tests were retired with it), client 645, `tsc -p server` clean

### EX10.3: Prompt tiers and plan budgets
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/agent/executor.ts` (prompt blocks per tier), `server/src/agent/investigation-agent.ts` (tiered "how you work", plan budgets), `server/src/agent/ui-agent.ts` (plan, `context.plan`, reviewer budget), `server/src/agent/reflector.ts` (`plan` parameter, head/tail per output), `server/src/agent/actions/tools.ts` (`actionBudget`/`modelOutputChars` removed, `headAndTail` exported), `server/src/agent/tools/types.ts` (`ToolContext.plan`), `server/src/agent/context/plan.ts` (result share 15%)
- **Docs:** `docs/phases/phase-ex10.md` (§2 result cap, §4 reviewer, "EX10.3 — as built")
- **Tests created:** `server/tests/agent/context/prompt-tiers.test.ts`
- **Tests modified:** `server/tests/agent/context/plan.test.ts`, `server/tests/agent/loop/{run-loop,guards-budgets}.test.ts`
- **Verification:** server 2342 passed (+2 skipped), client unchanged (645), `tsc -p server` clean; full-tier prompt compared byte-for-byte with a pre-change dump

### EX10.4: Executor on the context manager
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `client/src/components/Agent/UIAgentCompletion.tsx`, `server/tests/agent/context/executor-context.test.ts`, `client/tests/components/ui-agent-completion.test.tsx`
- **Files modified:** `server/src/agent/executor.ts` (context manager, `VIEW_CUT_OFF`, overflow retry, `generation_incomplete`, `finishEarly`, `emptySections`), `server/src/agent/ui-agent.ts` (`meta.incomplete`, incomplete completion, fix attempt fallback), `client/src/components/Agent/{UIAgentView,AgentPanel}.tsx`
- **Docs:** `docs/phases/phase-ex10.md` ("EX10.4 — as built")
- **Verification:** server 2351 passed (+2 skipped), client 648, both typechecks clean; Playwright measurements in the phase doc

### EX10.5: View tools
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files created:** `server/src/agent/tools/view-arg.ts`, `server/tests/agent/tools/view-arg.test.ts`
- **Files modified:** `server/src/agent/tools/{update-view,generate-schema,validate-schema}.ts`, `server/src/agent/executor.ts` (tool message without metadata; prompts ask for objects; example call fixed)
- **Docs:** `docs/phases/phase-ex10.md` ("EX10.5 — as built")
- **Tests modified:** `server/tests/agent/tools/{tools,update-view}.test.ts`
- **Verification:** server 2360 passed (+2 skipped), `tsc -p server` clean

### EX10.6: Tool input for every tool
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/agent/tools/tool-converter.ts` (`jsonSchema7` for all), `server/src/agent/loop/tool-input.ts` (`dropNullArgs`, `describeZodIssues`, `zodSignature`, `checkToolArgs`), `server/src/agent/actions/runner.ts` (uses the shared wording), `server/src/agent/loop/run-loop.ts` and `server/src/agent/executor.ts` (nulls dropped, arguments checked after the guardrails)
- **Docs:** `docs/phases/phase-ex10.md` ("EX10.6 — as built")
- **Tests created:** `server/tests/agent/tools/tool-input-all.test.ts`
- **Verification:** server 2365 passed (+2 skipped), `tsc -p server` clean

### EX10.7: Cost
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/observatory/trace-store.ts` (span cost first, no default price), `server/src/llm/usage-tracker.ts` (no default price)
- **Docs:** `docs/phases/phase-ex10.md` ("EX10.7 — as built")
- **Tests modified:** `server/tests/observatory/trace-store.test.ts`, `server/tests/llm/usage-tracker.test.ts`
- **Verification:** server 2366 passed (+2 skipped), client 648, both typechecks clean

### EX10.5 follow-up: object-only view schema, bracket repair
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/agent/tools/types.ts` (`inputSchema`), `server/src/agent/tools/tool-converter.ts`, `server/src/agent/tools/{view-arg,update-view,generate-schema,validate-schema}.ts`, `server/src/agent/loop/tool-input.ts` (`dropMismatchedClosers`, `repairNearError`)
- **Docs:** `docs/phases/phase-ex10.md` (§8b, EX10.5 follow-up note)
- **Tests modified:** `server/tests/agent/tools/view-arg.test.ts`
- **Verification:** 9 of the 10 failed strings from the 2026-10-22 traces repair into valid views (replayed locally); server suite and `tsc -p server` clean

### EX10.1 follow-up: streaming with a silence timeout
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/llm/providers/ollama.ts` (`stream: true`, `readChatStream`, `Watchdog`, `firstChunkTimeoutMs` / `idleTimeoutMs`, accurate errors), `server/src/llm/provider.ts` (`LLMTimeoutError`, `isLLMTimeout`)
- **Docs:** `docs/phases/phase-ex10.md` (§8b, EX10.1 follow-up note), `docs/API_SPEC.md`
- **Tests modified:** `server/tests/llm/ollama.test.ts` (streamed assembly, length stop, long reply not cut, idle and first-token timeouts, refused connection, error line)
- **Verification:** server suite and `tsc -p server` clean

### EX10.4 follow-up: timeouts count as cut-offs
- **Status:** ✅ Complete
- **Date:** 2026-10-22
- **Files modified:** `server/src/agent/executor.ts` (`VIEW_TIMED_OUT`, timeout branch), `server/src/agent/loop/run-loop.ts` (`TIMED_OUT`, timeout branch)
- **Docs:** `docs/phases/phase-ex10.md` (§8b, EX10.4 follow-up note), `docs/PROGRESS.md` (changelog)
- **Tests modified:** `server/tests/agent/context/executor-context.test.ts`
- **Verification:** server and client suites, both typechecks clean

### EX10.11: Loop control
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `server/src/agent/loop/notes.ts`, `server/tests/agent/loop/notes.test.ts`, `server/tests/agent/loop/loop-control.test.ts`, `server/tests/agent/context/executor-loop-control.test.ts`
- **Files modified:** `server/src/agent/loop/loop-guard.ts` (previous-turn repeats, `finish`, once-per-streak nudge, `announcesStep`), `server/src/agent/executor.ts` (loop guard, refusals, `completeView`, `wrapUp`, `viewStuck`, `VIEW_OUT_OF_STEPS`, steps-left note, notes, `grep_output` not cached, `VIEW_GARBLED`, `alive: false`), `server/src/agent/loop/run-loop.ts` (notes, `ANNOUNCED`, `GARBLED`, final reason `garbled`, `alive: false`), `server/src/agent/investigation-agent.ts` (`garbled` status), `CLAUDE.md` (loop control bullet)
- **Files deleted:** `server/src/agent/safety/tool-repetition-detector.ts`, `server/tests/agent/safety/tool-repetition-detector.test.ts`
- **Docs:** `docs/phases/phase-ex10.md` (§8c, "EX10.11 — as built")
- **Tests modified:** `server/tests/agent/executor.test.ts` (warn, refuse, stop, wrap-up), `server/tests/agent/loop/guards-budgets.test.ts` (steps-left note), `server/tests/agent/actions/redact-untrusted.test.ts` (more turns, so no note lands on the checked result)
- **Verification:** server 2429 passed (+2 skipped), client 650, both typechecks clean; live runs and the benchmark in the phase doc

### EX10.12: Errors that steer
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/agent/actions/runner.ts` (`steeringError`, `LISTED_NAMES`, SFTP status codes; `readFile` routes `realpath`/`stat` errors), `server/src/agent/tools/view-arg.ts` (`hoistTopLevel`, `viewProblems`, `readViewArg` tries the hoisted repair and says what is still wrong)
- **Docs:** `docs/phases/phase-ex10.md` (§8c, "EX10.12 — as built")
- **Tests modified:** `server/tests/agent/actions/runner.test.ts` (missing file with listing, 30-name cap, missing folder, outside the roots, permission denied, other errors), `server/tests/agent/tools/view-arg.test.ts` (keys moved back out, only fitting values, what is still wrong, plain-word problems)
- **Verification:** live runs on Local Ubuntu Dev (see the phase doc); the three broken strings of the 07:30 run replayed; `tsc -p server` clean

### EX10.13: Garbled replies and silences
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/llm/providers/ollama.ts` (`isDegenerate`, `DEGENERATE_WINDOW` / `DEGENERATE_RUN`, body cancelled on a throw, `StallCheck` in `Watchdog`, `/api/ps` probe, `MAX_FIRST_CHUNK_WAIT_MS` / `MAX_IDLE_WAIT_MS` / `STALL_STEP_MS`, messages by `alive`), `server/src/llm/provider.ts` (`LLMDegenerateError`, `isLLMDegenerate`, `LLMTimeoutError.alive`)
- **Docs:** `docs/phases/phase-ex10.md` (§8c, "EX10.13 — as built")
- **Tests modified:** `server/tests/llm/ollama.test.ts` (garbled text and stream, slow start, mid-reply silence, dead probe, late probe; the old timeout tests pin their ceilings)
- **Verification:** `ollama.test.ts` 29 passed, `tsc -p server` clean; the loops' handling ships with EX10.11

### EX10.12 follow-up: binary files, control characters, refused on open
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/agent/actions/runner.ts` (`isBinaryText`, `binaryFileMessage`, `LOGIN_RECORDS`; open errors steered), `server/src/agent/actions/tools.ts` (`stripControls` in `formatForModel`)
- **Docs:** `docs/phases/phase-ex10.md` (§8d items 8–9, "EX10.12 — as built" follow-ups)
- **Tests modified:** `server/tests/agent/actions/runner.test.ts` (binary login record with hint, other binary, text unchanged, detector, refused on open), `server/tests/agent/actions/tools.test.ts` (controls stripped, escaped size bounded)
- **Verification:** replays of the 07:16 and 07:11 traces (peaks 14,894 and 20,908 tokens, no compaction); live runs at 08:38 and 08:43 refused `lastlog` and `wtmp`

### EX10.13 follow-up: transient retries, unfinished streams, garbled tool calls
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/llm/providers/ollama.ts` (`chat` retries `chatOnce`; `transient`, `isTransient`, `backoffMs`, `waitUntilUp`, `MAX_TRANSIENT_RETRIES`, `RECOVER_WAIT_MS`, `RUNNER_TROUBLE`, `OVERFLOW_TEXT`; unfinished streams; `hasDegenerateSpan` on tool-call arguments; cancel not awaited), `server/src/llm/provider.ts` (`LLMIncompleteError`, `isLLMIncomplete`, `isUnusableReply`)
- **Docs:** `docs/phases/phase-ex10.md` (§8d items 2, 5, 6; "EX10.13 — as built" live checks and follow-ups)
- **Tests modified:** `server/tests/llm/ollama.test.ts` (dropped connection, 5xx/429 vs 4xx/overflow, mid-stream cut, Ollama down, five retries, timeouts and garbled not retried, unfinished stream once then `LLMIncompleteError`, garbled tool calls; the old down/error tests pin `maxTransientRetries: 0`)
- **Verification:** `ollama.test.ts` 39 passed; live against `ornith:latest`: proxy cut retried (2.4 s), empty stream → `LLMIncompleteError` after one retry (2.5 s)

### EX10.2 follow-up: the recency shield protects results, not turns
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/agent/context/layers.ts` (`protectedFrom`, `groupStart`; `recentFrom` from the protected tail), `server/src/agent/context/manager.ts` (`KEEP_RECENT_RESULTS`, `keepResults`, layers use the protected tail; `replyCap`, `MIN_REPLY_CAP` for the EX10.4 follow-up)
- **Docs:** `docs/phases/phase-ex10.md` (§8d item 4, "EX10.2 — as built" follow-up)
- **Tests modified:** `server/tests/agent/context/manager.test.ts` (the latest five results stay whole); the shield's own tests ship with the EX10.11 follow-up (`tests/agent/context/shield.test.ts`)
- **Verification:** replay of the 07:11 trace (one compaction, 53,431 → 21,079, instead of two); server suite green

### EX10.11 follow-up: the loops after the live checks
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `server/tests/agent/context/shield.test.ts` (protected tail, the 07:16 shape on the 64K plan, whole-turn drops, guard reset in both loops, reply cap in both loops)
- **Files modified:** `server/src/agent/loop/loop-guard.ts` (`reset`), `server/src/agent/loop/run-loop.ts` (reset on compaction, `UNFINISHED`, `GARBLED_NO_ANSWER`, unusable final answer, `maxTokens` from `replyCap`), `server/src/agent/executor.ts` (reset on compaction, `VIEW_UNFINISHED`, failing calls end with the early stop, `maxTokens` from `replyCap`), `CLAUDE.md`
- **Docs:** `docs/phases/phase-ex10.md` (§8d items 1, 3, 6, 7, 10; "EX10.4 — as built" and "EX10.11 — as built" follow-ups), `docs/PROGRESS.md` (changelog)
- **Tests modified:** `server/tests/agent/context/executor-context.test.ts` (a failing call keeps the view), `server/tests/agent/context/executor-loop-control.test.ts` (unfinished replies), `server/tests/agent/loop/loop-control.test.ts` (unusable final answer, unfinished note)
- **Verification:** server 2458 passed (+2 skipped), client 650, both typechecks clean; live: logs 311 s / 302 s with the capped retry, overview 63 s, benchmark 11/12

### EX10.3 follow-up: view size limits up front
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files modified:** `server/src/agent/executor.ts` (`VIEW_SIZE_RULE` in `WORKFLOW_FULL` and `WORKFLOW_SHORT`)
- **Docs:** `docs/phases/phase-ex10.md` (§8d item 11, "EX10.3 — as built" follow-up)
- **Tests modified:** `server/tests/agent/context/prompt-tiers.test.ts` (every tier states the rule once)
- **Verification:** two live logs runs, 75 s with no cut-off and 207 s with one (before: three runs, a cut-off each)

### EX10.8: Action selection and structured data
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `server/src/agent/actions/catalog/parsed.ts`, `server/tests/agent/actions/parsed.test.ts`
- **Files modified:** `server/src/agent/actions/tools.ts` (`STRONG_MATCH`, `STOP_WORDS`, ranking), `server/src/agent/actions/types.ts` (`sampleTwiceMs`, `parse(stdout, previous)`), `server/src/agent/actions/runner.ts` (two samples), `server/src/agent/actions/catalog/{system,network}.ts` (parsers, `cpu_usage`, `network_traffic`), `server/src/parsers/deterministic/df.ts` (Type column), `server/src/parsers/schemas/system.ts` (`type`), `server/src/llm/providers/fake-ssh-proxy.ts` (`/proc/stat`, `/proc/net/dev`)
- **Docs:** `docs/phases/phase-ex10.md` (§9a, "EX10.8 — as built")
- **Tests modified:** `server/tests/agent/actions/catalog.test.ts` (two actions, cap 64), `server/tests/agent/investigation-agent.test.ts` and `investigation-progress.test.ts` (parsed output)
- **Verification:** server 2474 passed (+2 skipped), `tsc -p server` clean; live UI Agent run with both new actions; benchmark 10/12

### EX10.10: Widgets filled by the server (ADR-026)
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `server/src/agent/tools/widget-source.ts`, `server/src/agent/tools/widget-tools.ts`, `server/tests/agent/tools/widgets.test.ts`
- **Files modified:** `server/src/agent/tools/types.ts` (`ActionResultRecord`, `actionResults`, `workingView`), `server/src/agent/actions/tools.ts` (results kept), `server/src/agent/tools/{index,update-view,view-arg}.ts`, `server/src/dynamic-ui/working-view.ts`, `server/src/agent/executor.ts` (snapshots and terminal results from any tool, wrap-up with `finish`, `widgetSource`, widget workflow in every tier), `server/src/agent/ui-agent.ts` (`actionResults`), `CLAUDE.md`
- **Docs:** `docs/DECISIONS.md` (ADR-026), `docs/phases/phase-ex10.md` (§9b, "EX10.10 — as built")
- **Tests modified:** `server/tests/agent/tools/tools.test.ts` (local tools), `server/tests/agent/context/prompt-tiers.test.ts` (workflow), `server/tests/agent/context/executor-loop-control.test.ts` (notes)
- **Verification:** server 2494 passed (+2 skipped), both typechecks clean; six live runs (see the phase doc)

### EX10.9: Follow-ups and questions
- **Status:** ✅ Complete
- **Date:** 2026-10-25
- **Files created:** `server/src/agent/follow-up.ts`, `server/tests/agent/follow-up.test.ts`, `client/tests/components/ui-agent-follow-up.test.tsx`
- **Files modified:** `server/src/routes/agent-ui.ts` (`followUp`), `server/src/agent/planner.ts` (`question`, follow-up prompt), `server/src/agent/ui-agent.ts` (`question` event, `namesNothing` check, context from the open view), `server/src/agent/tools/types.ts` (`followUp`), `server/src/agent/executor.ts` (starts from the open view; refine message; the EX10.10 opening message), `client/src/store/agent-store.ts` (`question`, `askSession`), `client/src/hooks/useUIAgent.ts` (`followUp`, `question`), `client/src/components/Agent/UIAgentView.tsx` (refine chip, window reuse, question card), `CLAUDE.md`
- **Docs:** `docs/phases/phase-ex10.md` (§9c, "EX10.9 — as built")
- **Tests modified:** `server/tests/agent/ui-agent.test.ts` (requests that name something)
- **Verification:** server 2503 passed (+2 skipped), client 655, both typechecks clean; four live runs and a Playwright check (see the phase doc)
- **Modified:** EX10.10 — the executor's opening message now describes the widget workflow

### EX11.1: Anthropic provider (ADR-027)
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `server/src/llm/providers/anthropic.ts`, `server/tests/llm/anthropic.test.ts`
- **Files modified:** `server/src/llm/provider.ts` (`ChatMessage.reasoning`), `server/src/llm/model-limits.ts` (`^claude-`), `server/package.json` (`@anthropic-ai/sdk`)
- **Docs:** `docs/DECISIONS.md` (ADR-027), `docs/phases/phase-ex11.md` (§1, "EX11.1 — as built")
- **Verification:** 25 tests against a scripted SDK client; not yet run against the API

### EX11.2: Claude in Settings → AI
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files modified:** `server/src/llm/llm-settings-store.ts` (`anthropic`), `server/src/routes/llm.ts` (Claude branch, key check, models), `server/src/index.ts` (startup and `onChange`), `server/src/llm/model-router.ts` (cost only free for local models; Claude prices), `server/src/llm/usage-tracker.ts` (Claude prices), `server/src/config/models.ts` (comment), `server/scripts/agent-bench.ts` (`--provider anthropic`), `client/src/lib/api.ts`, `client/src/components/Desktop/SettingsView.tsx` (provider row, key, models), `CLAUDE.md`
- **Docs:** `docs/phases/phase-ex11.md` (§2, "EX11.2 — as built")
- **Tests modified:** `server/tests/llm/llm-settings-store.test.ts`, `server/tests/routes/llm.test.ts`, `server/tests/llm/model-router-spans.test.ts`, `client/tests/components/settings-ai.test.tsx`
- **Verification:** server 2537 passed (+2 skipped), client 657, both typechecks clean; Playwright-measured Settings rows; the owner's key passed the key check against the API

### M14.1: Dependency fixes within current majors
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files modified:** `package.json` (`overrides.dompurify`), `server/package.json` (`@fastify/static` removed), `package-lock.json`
- **Docs:** `docs/phases/phase-14.md` ("M14.1 — as built")
- **Verification:** `npm audit --omit=dev` 11 high/critical → 2; server 2537 passed (+2 skipped), client 657, both typechecks clean

### M14.2: zod 4 and openai 6
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `server/src/llm/json-schema.ts`, `server/tests/llm/json-schema.test.ts`, `server/tests/llm/openai.test.ts`
- **Files modified:** `server/package.json`, `shared/package.json`, `client/package.json` (zod 4, openai 6, no zod-to-json-schema), `package-lock.json`, `server/src/agent/tools/tool-converter.ts`, `server/src/llm/providers/{ollama,anthropic,openai}.ts` (`textFormatFor`), `server/src/agent/actions/catalog/index.ts`, `server/src/agent/actions/runner.ts`, `server/src/agent/tools/view-arg.ts`, `server/src/agent/loop/tool-input.ts`, `shared/schemas/observatory.ts` and `server/src/dynamic-ui/app-store.ts` (`z.guid()`), `CLAUDE.md`
- **Docs:** `docs/phases/phase-14.md` ("M14.2 — as built")
- **Tests modified:** `server/tests/parsers/dynamic-view-schema.test.ts` (OpenAI format)
- **Verification:** production advisories 0; server 2543 passed (+2 skipped), client 657, both typechecks clean; local Ollama accepts the new schemas

### M14.3: Build output out of git
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files modified:** `.gitignore`, `electron/main.js` (comment); `electron/server.mjs`, `electron/server.cjs` untracked
- **Docs:** `docs/phases/phase-14.md` ("M14.3 — as built")
- **Verification:** `npm run build:server` writes `server.mjs`

### M14.4: CI
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `.github/workflows/ci.yml`
- **Files modified:** `.github/workflows/release.yml` (`check` job; builds need it)
- **Docs:** `docs/phases/phase-14.md` ("M14.4 — as built")
- **Verification:** both workflows parse; the first run is on the M14 pull request

### M14.5: Security policy and contributing guide
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `SECURITY.md`, `CONTRIBUTING.md`
- **Files modified:** `docs/SECURITY.md` (credential storage, outbound hosts)
- **Docs:** `docs/phases/phase-14.md` ("M14.5 — as built")
- **Verification:** each statement checked against the code it describes

### M14.6: README
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `docs/images/dashboard.webp`, `docs/images/file-explorer.webp`, `docs/images/settings-ai.webp`
- **Files modified:** `README.md`
- **Docs:** `docs/phases/phase-14.md` ("M14.6 — as built")
- **Verification:** screenshots from an isolated instance on the dev container; install details match `release.yml`

### M14.7: Packaged Windows build
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files modified:** none (build output only)
- **Docs:** `docs/phases/phase-14.md` ("M14.7 — as built")
- **Verification:** packaged `server.mjs` starts on a free port and serves the API against an isolated data folder; installer and window deferred to the release assets

### M14.8: Version 0.2.0 and changelog
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `CHANGELOG.md`
- **Files modified:** `package.json`, `client/package.json`, `server/package.json`, `shared/package.json`, `electron/package.json`, `package-lock.json`, `electron/package-lock.json`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `server/src/index.ts`
- **Docs:** `docs/phases/phase-14.md` ("M14.8 — as built")
- **Verification:** both typechecks clean; no test pins the old version

### M14.10: Tag v0.2.0 and check the release
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `.github/workflows/release.yml` (4 GB heap for the client build, first-launch notes), `CHANGELOG.md` (date)
- **Docs:** `docs/phases/phase-14.md` ("M14.10 — as built")
- **Verification:** the release has its four files; its portable `.exe` driven over CDP with an isolated home through Add Server and sign-in. Windows installer and macOS build not yet run

### M14.11: The desktop app reaches its own backend
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `server/tests/electron/preload.test.ts`
- **Files modified:** `electron/preload.js` (version over IPC), `electron/main.js` (`get-app-version`)
- **Docs:** `docs/phases/phase-14.md` ("M14.11")
- **Verification:** packaged `win-unpacked` driven over CDP with an isolated data folder: bridge present, sign-in, Files, dock, Home hub

### M14.12: The desktop app ships its system wallpapers
- **Status:** ✅ Complete
- **Date:** 2026-10-27
- **Files created:** `server/tests/electron/packaging.test.ts`
- **Files modified:** `electron/package.json` (`extraResources`: `../server/assets` → `assets`), `server/src/routes/wallpapers.ts` (`findSystemDir`)
- **Docs:** `docs/phases/phase-14.md` ("M14.12")
- **Verification:** packaged app lists 16 system wallpapers and shows one on the lock screen and desktop

### M15.1: A readable error when the backend can't be reached
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `client/src/lib/api.ts` (`request`, `backendUnreachableMessage`), `client/tests/lib/api.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.1")
- **Verification:** packaged app with the backend killed shows the new text in Add Server

### M15.2: The app notices when the backend stops
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `electron/diagnostics.js` (`backendExitAction`, `describeExit`), `server/tests/electron/diagnostics.test.ts`
- **Files modified:** `electron/main.js`, `electron/package.json` (`files`), `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.2")
- **Verification:** backend killed in the packaged app: dialog and Restart with a new port; missing `server.mjs` fails in about 1 s

### M15.3: A log file with secrets kept out
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `electron/diagnostics.js` (`createLog`, `redactLogLine`), `electron/main.js`, `server/tests/electron/diagnostics.test.ts`, `SECURITY.md`, `CLAUDE.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.3")
- **Verification:** after a real sign-in, searched the log for the token, password, computer name and home path: none found

### M15.4: Opening the log, and working Help links
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `client/tests/components/open-log.test.tsx`
- **Files modified:** `electron/main.js`, `electron/preload.js`, `client/src/lib/api.ts` (`desktopOpenLogs`), `client/src/components/ControlCenter/GlobalSettingsSection.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `README.md`, `server/tests/electron/preload.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.4")
- **Verification:** Open log shows the folder from Global Settings and the backend-stopped dialog; the macOS Help menu is not run

### M15.5: Linux in the release
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `.github/workflows/release.yml` (`build-linux`, `workflow_dispatch`, tag guard on the release), `electron/package.json` (`homepage`, `linux.maintainer`), `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.5")
- **Verification:** AppImage and deb built in WSL; not started; the job first runs at the tag

### M15.8: macOS local network access
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `electron/package.json` (`mac.extendInfo`), `server/src/security/validators.ts` (`connectErrorMessage`), `server/src/routes/servers.ts`, `server/tests/electron/packaging.test.ts`, `server/tests/security/validators.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.8")
- **Verification:** unit tests; not run on a Mac

### M15.9: Refreshes and view buttons may only read
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `server/tests/routes/dynamic-ui-refresh.test.ts`
- **Files modified:** `server/src/security/validators.ts` (`isReadOnlyCommand`, blocklist), `server/src/routes/dynamic-ui.ts`, `server/tests/security/validators.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.9")
- **Verification:** the new route tests failed against the old code, which ran each command

### M15.10: Sign-in shows the real error
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `client/tests/store/connect-server.test.ts`
- **Files modified:** `client/src/store/app-store.ts`, `client/src/components/Login/LoginScreen.tsx`, `server/src/security/validators.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.10")
- **Verification:** store test

### M15.11: A wrong password is tried once
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `server/src/ssh/connection-manager.ts`, `server/src/security/validators.ts` (`isAuthFailure`)
- **Docs:** `docs/phases/phase-15.md` ("M15.11")
- **Verification:** unit test on ssh2's real message

### M15.12: SSH keys are encrypted, and a failed decrypt keeps the server list
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `server/tests/config/config-store.test.ts`, `server/tests/routes/servers-secrets.test.ts`
- **Files modified:** `server/src/config/store.ts`, `server/src/routes/servers.ts`, `SECURITY.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.12")
- **Verification:** ConfigStore against a temp folder, and the routes through Fastify

### M15.13: Output is redacted before the parsing fallback
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `server/tests/parsers/pipeline-redaction.test.ts`
- **Files modified:** `server/src/parsers/pipeline.ts`, `server/src/dynamic-ui/generator.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.13")
- **Verification:** pipeline test with a capturing provider

### M15.14: A failed sign-in explains itself
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `server/src/ssh/connect-failure.ts`, `client/src/components/Login/ProblemCard.tsx`, `client/src/lib/help-links.ts`, `server/tests/ssh/connect-failure.test.ts`, `server/tests/routes/servers-connect.test.ts`, `client/tests/components/problem-card.test.tsx`, `client/tests/components/login-problems.test.tsx`
- **Files modified:** `shared/types.ts`, `server/src/routes/servers.ts`, `server/src/security/validators.ts`, `client/src/lib/api.ts`, `client/src/store/app-store.ts`, `client/src/components/Login/LoginScreen.tsx`, `client/src/styles.css`, `client/tests/store/connect-server.test.ts`, `server/tests/security/validators.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.14")
- **Verification:** packaged run, including the smallest window

### M15.15: Help in Control Center
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `client/src/components/ControlCenter/HelpMenu.tsx`, `client/tests/components/help-menu.test.tsx`
- **Files modified:** `client/src/components/ControlCenter/ControlCenter.tsx`
- **Docs:** `docs/phases/phase-15.md` ("M15.15")
- **Verification:** packaged run; the links are not clicked there

### M15.16: A saved secret that's gone says so
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `server/src/ssh/connect-failure.ts`, `server/src/routes/servers.ts`, `client/src/components/Login/LoginScreen.tsx`
- **Docs:** `docs/phases/phase-15.md` ("M15.16")
- **Verification:** packaged run against a stand-in that logs every login attempt

### M15.17: A damaged server list says so
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `server/src/config/store.ts`, `server/src/routes/servers.ts`, `client/src/components/Login/LoginScreen.tsx`, `server/tests/config/config-store.test.ts`
- **Docs:** `docs/phases/phase-15.md` ("M15.17")
- **Verification:** packaged run with a corrupted file

### M15.18: Saved secrets survive a change of computer name
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `server/tests/security/encryption-computer-name.test.ts`
- **Files modified:** `server/src/security/encryption.ts`, `server/src/config/store.ts`, `server/src/llm/llm-settings-store.ts`, `server/tests/security/encryption.test.ts`, `SECURITY.md`, `CLAUDE.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.18"), `docs/DECISIONS.md` (ADR-028)
- **Verification:** tests with a changing hostname; a file from the 0.2.1 draft moved over in a packaged run

### M15.19: Release notes name the real files
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `.github/workflows/release.yml`
- **Docs:** `docs/phases/phase-15.md` ("M15.19")
- **Verification:** checked against the draft's real file names

### M15.20: The built app keeps its glass
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `client/tests/lib/glass-blur.test.ts`
- **Files modified:** `client/src/styles.css`, `client/package.json`, `package-lock.json`, `CLAUDE.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.20")
- **Verification:** the 0.2.1 draft and the fixed build measured and compared side by side
### M15.21: First launch on a Mac, with a screenshot
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `docs/images/macos-open-anyway.png`
- **Files modified:** `README.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.21")
- **Verification:** screenshot from opening the draft 0.2.1 DMG on macOS 26.5.2; docs only, test suite run before commit

### M15.7: Tag v0.2.1 and check the release
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `README.md`, `.github/workflows/release.yml`
- **Docs:** `docs/phases/phase-15.md` ("M15.7")
- **Verification:** the published release has six files, reachable without signing in; the downloaded Windows portable build was tested, and the owner ran it on a Mac

### M15.6: Version 0.2.1 and changelog
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files modified:** `package.json`, `client/package.json`, `server/package.json`, `shared/package.json`, `electron/package.json`, both lockfiles, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-15.md` ("M15.6")
- **Verification:** the packaged app reports 0.2.1

### EX8.33: The real logo in About, and the launcher
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files created:** `client/public/icons/app-logo.png`, `client/tests/components/app-logo.test.tsx`, `client/tests/components/start-menu.test.tsx`
- **Files modified:** `client/src/assets/logo.tsx`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `client/src/components/Desktop/StartMenu.tsx`, `client/src/components/Desktop/Taskbar.tsx`, `client/src/components/Desktop/dock-tiles.tsx`, `client/tests/components/Desktop.test.tsx`, `docs/UI_DESIGN.md`
- **Docs:** `docs/phases/phase-ex8.md` ("EX8.33")
- **Verification:** panel height and cut-off content measured in Chrome at six window sizes, both About screens checked by eye, logo bytes compared with the installed app's icon

### EX8.32: San Francisco on a Mac
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files created:** `client/src/lib/platform.ts`, `client/tests/lib/font-stack.test.ts`
- **Files modified:** `client/src/styles.css`, `client/src/main.tsx`, `client/src/playground-entry.tsx`, `client/src/components/HomeHub/HomeHub.tsx`, `client/src/components/ui/sonner.tsx`, `docs/UI_DESIGN.md`
- **Docs:** `docs/phases/phase-ex8.md` ("EX8.32")
- **Verification:** font test on the built stylesheet; rendered font measured in a browser on a Mac

### EX8.31: The dock makes way for a maximized window
- **Status:** ✅ Complete
- **Date:** 2026-11-06
- **Files created:** `client/src/components/Desktop/useDockAutoHide.ts`, `client/tests/components/dock-autohide.test.tsx`, `client/tests/components/dock-menubar-button.test.tsx`, `client/tests/components/window-maximized.test.tsx`
- **Files modified:** `client/src/components/Desktop/Taskbar.tsx`, `client/src/components/Desktop/MenuBar.tsx`, `client/src/components/Desktop/Window.tsx`, `client/src/components/Desktop/DesktopLayout.tsx`, `client/src/store/window-store.ts`
- **Docs:** `docs/phases/phase-ex8.md` ("EX8.31")
- **Verification:** packaged Windows build with real pointer events, dock at the bottom and on the right

### M17.7: The app explains the Local Network prompt before macOS shows it
- **Status:** ✅ Complete; the dialog is seen on a Mac in M17.5
- **Date:** 2026-11-25
- **Files created:** `electron/local-network.js`, `client/src/lib/local-network.ts`, `server/tests/electron/local-network.test.ts`, `client/tests/lib/local-network.test.ts`
- **Files modified:** `electron/main.js` (`explain-local-network`), `electron/preload.js`, `electron/package.json` (`files`), `client/src/components/Login/LoginScreen.tsx`, `client/tests/components/login-problems.test.tsx`
- **Docs:** `docs/phases/phase-17.md` ("M17.7")
- **Verification:** client and main-process tests

### M17.8: A blocked connection on a Mac opens the setting
- **Status:** ✅ Complete; where System Settings lands is checked in M17.5
- **Date:** 2026-11-25
- **Files modified:** `electron/main.js` (`open-local-network-settings`), `electron/preload.js`, `client/src/components/Login/ProblemCard.tsx`, `client/src/components/ui/disconnected-state.tsx`, `client/tests/components/problem-card.test.tsx`
- **Files created:** `client/tests/components/disconnected-state.test.tsx`
- **Docs:** `docs/phases/phase-17.md` ("M17.8")
- **Verification:** client and main-process tests

### M17.5: The owner's Mac reaches a device on the local network with the new build
- **Status:** ✅ Complete
- **Date:** 2026-11-26
- **Files modified:** `docs/phases/phase-17.md`, `docs/PROGRESS.md`
- **Docs:** `docs/phases/phase-17.md` ("As built")
- **Verification:** Actions run 45667947147 on macOS 26.5.2 against the dev SSH container on the owner's PC

### M17.9: The card names only the server, not this computer's address
- **Status:** ✅ Complete
- **Date:** 2026-11-26
- **Files modified:** `server/src/ssh/connect-failure.ts`, `server/tests/ssh/connect-failure.test.ts`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.9")
- **Verification:** regression test with issue #9's message, failing before the fix

### M17.11: Running the command again doesn't reinstall the same version, and the docs say a reinstall asks too
- **Status:** ✅ Complete
- **Date:** 2026-11-26
- **Files modified:** `install.sh`, `install.ps1`, `electron/keychain.js`, `README.md`, `SECURITY.md`, `.github/workflows/release.yml`, `CHANGELOG.md`, `server/tests/install/install-scripts.test.ts`, `server/tests/electron/keychain.test.ts`
- **Docs:** `docs/phases/phase-17.md` ("M17.11")
- **Verification:** script and Keychain-note tests failing before the change; both new install.sh paths run on the owner's Mac; install.ps1 parse test in CI

### M17.12: The Windows command starts the app from a shell that VS Code started
- **Status:** ✅ Complete
- **Date:** 2026-11-27
- **Files modified:** `install.ps1`, `server/tests/install/install-scripts.test.ts`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.12")
- **Verification:** script test failing before the change; the new lines run on Windows with a stand-in program from a shell that had `ELECTRON_RUN_AS_NODE=1`

### M17.13: The desktop app's WebSockets connect: the backend accepts `Origin: file://`
- **Status:** ✅ Complete
- **Date:** 2026-11-27
- **Files modified:** `server/src/security/request-guard.ts` (new), `server/src/index.ts`, `server/tests/security/request-guard.test.ts` (new), `docs/SECURITY_AUDIT.md`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.13", "As built")
- **Verification:** reproduced in the installed 0.3.3 on Windows (handshake 403, `[Connection error]`); guard tests, including a real handshake through the hook, fail without the `file://` line; an unpacked build of the fix ran a command in the Terminal on the dev container, and the Observatory's socket opened

### M17.14: Version 0.3.4, tag it and check the release
- **Status:** ✅ Published 2026-11-28
- **Date:** 2026-11-27
- **Files modified:** every `package.json`, both lockfiles' own entries, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.14")
- **Verification:** the draft's `SHA256SUMS`, digests and attestation; the Mac app's identity; the Windows app opens the Terminal against the dev SSH container

### M17.10: The install commands on Windows and on an account that never had Fierfly
- **Status:** 🔄 Windows done; an account that never had Fierfly is left
- **Date:** 2026-11-26
- **Files modified:** none
- **Docs:** `docs/phases/phase-17.md` ("As built")
- **Verification:** `irm … | iex` on the owner's PC installed 0.3.3 after the SHA-256 and attestation checks, with no SmartScreen warning; a second run stopped as already installed

### M17.6: Version 0.3.3, tag it and check the release
- **Status:** ✅ Complete
- **Date:** 2026-11-26
- **Files modified:** every `package.json`, both lockfiles, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.6")
- **Verification:** release run 45832243941; SHA256SUMS and attestation checked; the draft run on the owner's Mac; `install.sh` from `main` after publishing

### M17.1: Checksums and provenance on every release
- **Status:** ✅ Complete
- **Date:** 2026-11-25
- **Files modified:** `.github/workflows/release.yml` (release job: GitHub's file names, `SHA256SUMS`, `actions/attest-build-provenance`, permissions), `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-17.md` ("M17.1")
- **Verification:** workflow tests; the job first runs at the next tag

### M17.2: The Mac app gets its own UUIDs and an ad hoc signature
- **Status:** ✅ Complete; the Mac test is M17.5
- **Date:** 2026-11-25
- **Files created:** `electron/scripts/macho-uuid.js`, `electron/scripts/mac-identity.js`, `server/tests/electron/macho-uuid.test.ts`, `server/tests/electron/mac-identity.test.ts`
- **Files modified:** `electron/package.json` (`build.afterPack`), `.github/workflows/release.yml` (macOS checks), `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-17.md` ("M17.2"), `docs/DECISIONS.md` (ADR-030)
- **Verification:** thin, universal, 64-bit universal and big-endian Mach-O tests; the hook against a fake bundle; the runner's checks first run at the next build

### M17.3: One command to install, on macOS and Windows
- **Status:** ✅ Complete
- **Date:** 2026-11-25
- **Files created:** `install.sh`, `install.ps1`, `server/tests/install/install-scripts.test.ts`
- **Docs:** `docs/phases/phase-17.md` ("M17.3")
- **Verification:** guard tests (the macOS script stops in Git Bash; the PowerShell script parses); copies with the install step removed found v0.3.2 through GitHub's redirect and refused it for having no `SHA256SUMS`; both read either `sha256sum` line style. The GitHub API's 60-an-hour limit was hit while testing, so neither script uses the API

### M17.4: The README, the website, the release notes and the changelog
- **Status:** ✅ Complete; live with v0.3.3, and the website deployed on 2026-11-27
- **Date:** 2026-11-25
- **Files modified:** `README.md`, `CHANGELOG.md`, `.github/workflows/release.yml` (release notes); in `fierfly-web`: `src/content/docs/docs/installation.md`, `src/content/docs/docs/troubleshooting.md`, the version lines across the docs, and the synced `changelog.md`
- **Docs:** `docs/phases/phase-17.md` ("M17.4")
- **Verification:** docs only; the live pages checked after the deploy

### M16: Saved Secrets in the OS Keychain
- **Status:** ✅ Complete on Windows and macOS, published in v0.3.0; Linux still to run
- **Date:** 2026-11-06
- **Files created:** `electron/keychain.js`, `server/tests/electron/keychain.test.ts`, `server/tests/security/logins-locked.test.ts`, `server/tests/routes/servers-locked.test.ts`, `client/tests/components/secret-store.test.tsx`
- **Files modified:** `electron/main.js`, `electron/package.json`, `server/src/security/encryption.ts`, `server/src/config/store.ts`, `server/src/routes/servers.ts`, `server/src/ssh/connect-failure.ts`, `shared/types.ts`, `client/src/lib/api.ts`, `client/src/components/Login/LoginScreen.tsx`, `client/src/components/ControlCenter/GlobalSettingsSection.tsx`, `server/vitest.config.ts`, `.env.example`, `SECURITY.md`, `CLAUDE.md`
- **Docs:** `docs/phases/phase-16.md`, `docs/DECISIONS.md` (ADR-029)
- **Verification:** packaged Windows build on the real keychain, with a copy of real data: upgrade, restart, another profile, restore

### M16.16: Tag v0.3.2 and check the release
- **Status:** ✅ Complete
- **Date:** 2026-11-10
- **Files modified:** none (the release on GitHub)
- **Docs:** `docs/phases/phase-16.md` ("As built")
- **Verification:** the owner's test of the draft's universal DMG on a Mac; published with all six files

### M16.18: The README reads as the project's front page
- **Status:** ✅ Complete
- **Date:** 2026-11-09
- **Files created:** `docs/images/logo.svg`, `docs/images/docker.webp`, `docs/images/task-manager.webp`, `docs/images/server-admin.webp`, `docs/images/terminal.webp`
- **Files modified:** `README.md`, `CONTRIBUTING.md`, `docs/images/dashboard.webp`, `docs/images/file-explorer.webp`
- **Docs:** `docs/phases/phase-16.md` ("The README reads as the project's front page (M16.18)")
- **Verification:** rendered on github.com while signed out (video, screenshots, FAQ), and every link checked

### M16.17: The README opens with the launch video
- **Status:** ✅ Complete
- **Date:** 2026-11-09
- **Files modified:** `README.md`
- **Docs:** `docs/phases/phase-16.md` ("The README opens with the launch video (M16.17)")
- **Verification:** the video plays at the top of the README on github.com while signed out

### M16.15: Version 0.3.2 in place of 0.3.1
- **Status:** ✅ Complete
- **Date:** 2026-11-08
- **Files modified:** every `package.json`, both lockfiles, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-16.md` ("Version 0.3.2 in place of 0.3.1 (M16.15)")
- **Verification:** test suites and typecheck before commit

### M16.12–M16.14: The log records failures, not activity
- **Status:** ✅ Complete
- **Date:** 2026-11-08
- **Files created:** `server/src/security/log-serializers.ts`, `server/tests/security/log-serializers.test.ts`
- **Files modified:** `server/src/index.ts`, `server/src/routes/servers.ts`, `server/src/ssh/connection-manager.ts`, `server/src/parsers/pipeline.ts`, `server/src/services/policy/command-policy.ts`, `electron/diagnostics.js`, `electron/main.js`, `server/tests/electron/diagnostics.test.ts`, `server/tests/services/policy/command-policy.test.ts`, `SECURITY.md`, `README.md`, `CLAUDE.md`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-16.md` ("The log records failures, not activity")
- **Verification:** packaged Windows build, before and after, with marked values through every path

### M16.10: Version 0.3.1 and the changelog
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files modified:** every `package.json`, both lockfiles, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`
- **Docs:** `docs/phases/phase-16.md` ("Version 0.3.1 (M16.10)")
- **Verification:** test suites and typecheck before commit

### M16.9: `--user-data-dir` holds all of the app's data again
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files modified:** `electron/main.js`, `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-16.md` ("A scratch profile holds everything (M16.9)")
- **Verification:** packaging test; packaged Windows build with the flag and without it

### M16.7: Version 0.3.0, the changelog and the Mac notes
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files modified:** every `package.json`, both lockfiles, `server/src/index.ts`, `client/src/components/Desktop/Desktop.tsx`, `client/src/components/Desktop/SettingsView.tsx`, `CHANGELOG.md`, `README.md`, `.github/workflows/release.yml`
- **Docs:** `docs/phases/phase-16.md` ("Version 0.3.0 (M16.7)")
- **Verification:** test suites and typecheck before commit

### M16.6: The app is named Fierfly, and its data stays put
- **Status:** ✅ Complete
- **Date:** 2026-11-07
- **Files modified:** `electron/package.json`, `electron/main.js`, `server/tests/electron/packaging.test.ts`
- **Docs:** `docs/phases/phase-16.md` ("The app's name (M16.6)")
- **Verification:** packaging tests fail without the fix; local packaged Mac build on real data: upgrade, restart, restore

## How to Use This File

### After completing a task:
1. Copy the template from "Completed Tasks" section
2. Fill in all fields (files, commits, verification)
3. Update the Task Index status from ⬜ to ✅
4. Also update PROGRESS.md

### When refactoring:
If a later task modifies files created by an earlier task, add a note:
```markdown
- **Modified by:** M2.1 — added system dashboard route alongside server routes
```

### Finding what created a file:
Search this file for the filename to find which task created or last modified it.
