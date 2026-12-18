# Phase EX8 — LumenOS v3 Design System (Experimental)

> Restyle the client to the LumenOS v3 glass design: frosted multi-level glass
> surfaces, Manrope type, 24px windows, a floating dock + tray pill, a launcher,
> and accent colours that follow the wallpaper. Behaviour, stores and APIs stay
> the same except for the three additive preferences listed below.

## Source of truth

The design handoff (a component-by-component spec, a token stylesheet and a clickable
prototype) was design input kept outside the repository. What it specified is recorded in
this document; its token layer was merged into `client/src/styles.css`.
  `Activity`, `SystemDash` and `ServerAdmin` `.dc.html` files are per-app references.

## Decisions

- **Fonts are bundled, not loaded from Google.** The handoff `@import`s Google
  Fonts; Fierfly ships as an Electron app that must work offline, so Manrope and
  Geist Mono come from `@fontsource` packages imported in `main.tsx`.
- **Accent, glass and transparency are `<html>` attributes.** `data-accent`
  (`iris | teal | blue | moss`), `data-glass` (`heavy | balanced | subtle`) and
  `data-transparency="off"` switch token presets in `styles.css`. The old inline
  `--primary`/`--ring` writes from `applyAccentColor()` are removed: they would
  override the token layer. `ACCENT_PRESETS` stays, because sessions still hash into
  it for their per-session colour.
- **Accent reuses `accentColorIndex`.** It is already per-session overridable
  (ADR-022), so it now indexes `LUMEN_ACCENTS` in `lib/lumen-theme.ts`:
  `0 = auto (follow wallpaper)`, `1 iris`, `2 teal`, `3 blue`, `4 moss`. Indices left
  over from the old 8-colour picker fall back to `auto`. No schema change needed.
- **New global preferences (additive):** `glassStrength: 'heavy' | 'balanced' | 'subtle'`
  (default `heavy`) and `transparency: boolean` (default `true`).
  `hooks/useLumenAppearance.ts` (mounted in `App`) writes the attributes.
- **Dark wallpaper tone:** builtin gradients and `northern-lights.jpg` set
  `data-wall-tone="dark"`, which raises light-mode glass opacity by .2 (as LumenOS does).
- **Accent follows wallpaper:** alpine→blue, highlands→moss, lake→teal, mist→teal,
  dusk→iris, aurora→moss. Any other wallpaper → iris.
- **Wallpapers:** the six Lumen photos ship as system wallpapers in
  `server/assets/wallpapers/system/` (served by the existing route as
  `system:<file>.jpg`): `alpine`, `highlands`, `still-lake`, `mist`, `dusk` and
  `northern-lights` (the prototype's "aurora", renamed because `aurora.svg` exists).
  Thumbnails are not copied, because the route would list them as wallpapers.
  Default wallpaper becomes `system:dusk.jpg`; stored choices are kept.
- **Icons:** Fluent app icons from the handoff are copied to `client/public/icons/`
  with their `LICENSE.txt` files. Note the licences: the vinceliuice Fluent theme is
  **GPL-3.0**; the Microsoft Fluent System icons are MIT.
- **One sidebar primitive.** Six apps hand-rolled their own left nav. They now share
  `ui/pane-sidebar.tsx` (`PaneSidebar`, `PaneSidebarGroup`, `PaneSidebarItem`), which
  `AppWindow.Sidebar` also uses.
- **Shell mapping where Fierfly differs from the prototype:**
  - Dock utility well = Launcher (9-dot grid), Home hub (EX8.10), Search
    (CommandPalette), as in the prototype. Show desktop stays on its keyboard
    shortcut, the Quick Settings tile, the Launcher quick action and the dock's
    context menu.
  - Tray (top menu bar since EX8.11; was a bottom-right pill) = server connection + notifications glyphs + clock. Clicking the glyphs
    opens **Quick Settings** (`Desktop/QuickSettings.tsx`), the prototype's "Control
    Center". It is named differently because `ControlCenter/` is already the
    server-picker screen. Its tiles are Fierfly's real controls: server connection,
    notifications, dark mode, transparency, glass strength, Settings and Lock.
    Clicking the clock opens the notification centre.

## Tasks

| Task ID | Task | Status |
|---------|------|--------|
| EX8.1 | Tokens: merge `lumen-tokens.css` into `styles.css`; bundle fonts; `data-accent`/`data-glass`/`data-transparency` plumbing + new prefs; Lumen wallpapers + icons | ✅ |
| EX8.2 | `ui/` primitives: button, input, select, badge, card, separator, progress/slider/switch, tabs, scroll-area, tooltip, context/dropdown menus (+ `formatShortcut`), dialogs, command, FileIcon; new `pane-sidebar` | ✅ |
| EX8.3 | Window chrome: `Desktop/Window.tsx` (WindowFrame) and `ui/app-window.tsx` — 24px glass frame, 44px title bar, 28px round controls, 12px body top padding | ✅ |
| EX8.4 | Shell: floating dock + tray pill (`Taskbar`), launcher (`StartMenu`), `QuickSettings`, `NotificationCenter`, `CommandPalette`, desktop icons, `Wallpaper` | ✅ |
| EX8.5 | Login + lock: `LockScreen`, `LoginScreen`, `ControlCenter` screen | ✅ |
| EX8.6 | Apps: FileExplorer, SettingsView, TaskManager, Dashboard, Terminal, Docker, Services, ServerAdmin, DynamicUI widgets — fix what steps 1–4 didn't cover | ✅ |
| EX8.7 | Verify (light/dark, 4 accents, 3 glass levels, transparency off, 1440×900 + 1024×768), tests, docs | ✅ |
| EX8.8 | Code editor (requested): Monaco in Files and container Files — syntax colouring, Lumen themes, Ctrl/⌘+S | ✅ |
| EX8.9 | Task Manager: App history, Startup apps, Users, Services pages (prototype `Activity`) | ✅ |
| EX8.10 | HomeHub (requested): the prototype's smart-home overlay as React, opened from the dock's Home button; 9-dot Launcher glyph | ✅ |
| EX8.11 | Top menu bar (updated design): the bottom-right tray pill moves to a 28px strip; Quick Settings and notifications hang from the top-right | ✅ |
| EX8.12 | Dock position setting (requested): bottom-centre (default) or right-middle; only the dock moves | ✅ |
| EX8.13 | Task Manager process detail card re-ported from `Activity.dc.html`: same flex-wrap reflow at every width | ✅ |
| EX8.14 | One segmented/tab look everywhere (requested): the Settings control | ✅ |
| EX8.15 | HomeHub as a real glance (requested): same layout, cards bound to server and local data | ✅ |
| EX8.16 | Colour dock tiles (requested experiment): per-app tile colour with a contrasting glyph; Glass kept as a setting | ✅ |
| EX8.17 | Idle glance (requested): after N idle minutes the Home hub covers the desktop as a privacy screen; Settings → General → Sessions → Privacy Screen (default 5 min) | ✅ |
| EX8.18 | Glass shadow artifact in Chrome (user report): window drop shadow moved off the blurred glass element; window open animation no longer fills forwards | ✅ |
| EX8.19 | App icons (user review): Fluent 2 colour icons for Services, AI Agent, UI Agent and LLM Observatory; Docker whale in the label colour; no shadow under the AI / UI Agent desktop icons | ✅ |
| EX8.20 | GPT-6 Luna (requested): listed and default for LLM parsing; model change keeps the key; Luna-safe tool calls | ✅ |
| EX8.21 | Settings key reaches the agents (user report): AI Agent, Dynamic UI and UI Agent use the key saved in Settings → AI, no restart | ✅ |
| EX8.22 | Settings key saved encrypted (requested): survives restarts; wins over `.env` | ✅ |
| EX8.23 | Observatory "Failed to fetch" (user report): its REST calls go through the dev proxy | ✅ |
| EX8.24 | AI Agent live progress (user report): steps stream in while it runs; Stop works | ✅ |
| EX8.25 | Spinner size standard (user review): the H mark fills its box; 16px minimum | ✅ |
| EX8.26 | Home hub network card (requested): the sample music card becomes the selected server's live download / upload graph with peak / average / total, same place and size | ✅ |
| EX8.27 | Open apps in the dock (user review): a lane across the dock behind every open app, brighter with an accent bar for the app in front, so a minimized or background app reads as open | ✅ |
| EX8.28 | Server list when the Fierfly server is down (user report): "Couldn't load your saved servers" with Retry and a retry every 3 s, instead of "No servers configured yet" | ✅ |
| EX8.29 | Fleet overview in the Home hub's language (user review): dial gauges for CPU, memory and disk, a status LED, no icon chips or flat bars | ✅ |
| EX8.30 | File Explorer favourites point at the signed-in user's home (bug found while capturing the website): no more `/home/testuser` | ✅ |
| EX8.31 | The dock makes way for a maximized window (owner's review): the window takes the full height, the dock slides away, and a handle at the edge or Show launcher in the menu bar brings it back | ✅ |
| EX8.32 | San Francisco on a Mac (owner's review): a Mac is marked on `<html>` and uses the system font; Windows and Linux keep today's list unchanged | ✅ |
| EX8.33 | The real logo in About, and the launcher (user review): dock tiles in the app grid, compact height | ✅ |

## Additions beyond the handoff

Found or asked for during the work; each has tests.

- **Task Manager process detail card** (requested): clicking a process opens a
  card above the table — name + status, PID · user, command, Suspend/Resume and
  End task, "CPU · last 60 s" sparkline, Memory (RSS) / Threads / Started /
  Priority — plus an All / Running / Idle / My processes filter. Backend:
  `GET /api/servers/:id/taskmanager/process/:pid` (`ps -o nlwp=,ni=,lstart= -p PID`,
  exact allowlist pattern) and SIGSTOP (19) / SIGCONT (18) in `killProcess`.
- **System dashboard** shows Processor (arc gauge + per-core tiles) and live
  network throughput by reusing the existing `fetchTaskManager` call, on the
  dashboard's own refresh timer plus two early seed samples.
- **Bug fixes:** the command palette never opened apps (legacy `openTab`);
  terminal resize frames were typed into the shell (`ws` delivers Buffers —
  `terminal/control.ts`); lock / Control Center ignored the saved theme; surface
  recipes beat Tailwind utilities (now `@layer components`); toasts were opaque.
- **Terminal default font** is Geist Mono 13px; only the exact old default is
  upgraded for existing users.
- **Blank metrics fixed (live monitoring):** closed terminals leaked their SSH
  channel (`end()` only sends EOF), so connections hit sshd's `MaxSessions` and
  every parallel command failed → zeros. Terminals now `close()` the channel;
  `ConnectionManager.exec` caps 4 concurrent command channels per connection
  (`FIERFLY_MAX_EXEC_CHANNELS`) with one retry on "Channel open failure"; CPU %
  comes from `/proc/stat` deltas (all cores; `top -bn1` averaged since boot and
  can print only even cores). Task Manager and the Dashboard's CPU/network poll
  every 2 s; Fierfly's own probe commands are hidden from the process list,
  and a selected process that exits stays on its card marked Exited.
- **Branded loading in every window:** the lazy-chunk fallback in
  `WindowManager` was a grey skeleton (what a Docker container shell showed
  first); it is now the H-ring `LoadingView`, as is the container Files listing.
  The terminal keeps its spinner until the shell prints its first byte (5 s
  fallback) instead of hiding it when the socket opens. Container shells run
  `docker exec -it <id> sh -c '…bash || sh'` as the pty command
  (`getShell({ command })`), so no login banner or echoed `exec docker exec`
  line, and bash is used when the image has it.

- **Monaco code editor (EX8.8, requested):** `ui/code-editor.tsx` replaces the
  plain textarea in `FileExplorer/FileViewer` and the container Files editor.
  Monaco 0.57 is bundled (no CDN; Electron runs offline) and lazy-loaded: the
  editor chunk (~4 MB, ~1 MB gzip) loads the first time a file opens, behind the
  H spinner. Language comes from the file name (`lib/code-language.ts`: source,
  config formats, Dockerfile/.bashrc/.env/sshd_config…; unknown → plain text),
  shown as a chip in the toolbar ("Config" for `.conf`-style files). Lumen
  light/dark themes (`lib/monaco-setup.ts`) use the viz hues, a transparent
  background on the paper pane, accent cursor/selection, and follow theme and
  accent changes live. Workers: editor + JSON/CSS/HTML/TS, each its own file
  fetched on first use (TS ≈ 7 MB, only for JS/TS files). TS/JS semantic and
  suggestion diagnostics are off (a lone server file has no project); syntax
  errors still show.

## EX8.9 — Task Manager: App history, Startup apps, Users, Services

The prototype's Activity app has four pages Fierfly lacked. What a Linux
server can actually report shapes each one:

| Page | Linux source | What is not available |
|------|--------------|-----------------------|
| Services | systemd (`systemctl`), else SysV (`service --status-all`, `/etc/rc2.d`) | — |
| Startup apps | enabled/disabled systemd unit files + `systemd-analyze` (boot time, per-unit delay); SysV `rc2.d` start links; `@reboot` cron lines | per-app "publisher" (would need a package lookup per binary) |
| Users | `getent passwd` (accounts, uid, shell), `who` (sessions; fallback: processes with a tty), per-user CPU / memory / process count aggregated from the existing `ps aux` poll | — |
| App history | per-command totals for **running** processes since boot: CPU time (`ps cputimes`), memory, instances, disk I/O (`/proc/<pid>/io`, readable for the SSH user's own processes, or all as root) | Linux keeps no per-app history of exited programs (only with process accounting, `acct`); per-app network bytes need root tools (nethogs), so there is no Network column |

### API (all `GET` unless noted; under `/api/servers/:id`)

- `taskmanager/users` → `{ accounts: { name, uid, shell, kind: 'admin'|'standard'|'service' }[], sessions: { user, tty, from: string|null, loginAt: string|null }[], currentUser }`.
  `kind`: uid 0 → admin; uid ≥ 1000 (not 65534) with a login shell → standard; else service.
- `taskmanager/app-history` → `{ since: ISO (boot time), ioReadable: boolean, apps: { name, cpuSeconds, rssKb, instances, readBytes: number|null, writeBytes: number|null, users: string[] }[] }`,
  sorted by `cpuSeconds` desc. Fierfly's own probe commands (`ps`, `grep`, `cat` run by the SSH user) are left out.
- `taskmanager/startup` → `{ init: 'systemd'|'sysv'|'none', pid1: string, bootedAt: ISO, boot: { totalMs, firmwareMs|null, loaderMs|null, kernelMs|null, userspaceMs|null } | null, items: StartupItem[] }`;
  `StartupItem = { id, name, command: string|null, source: 'systemd'|'sysv'|'cron', enabled, delayMs: number|null, impact: 'high'|'medium'|'low'|null, toggleable }`.
  Impact from the unit's `systemd-analyze blame` time: ≥ 1 s high, ≥ 300 ms medium, else low. systemd items are `enabled`/`disabled` `.service` unit files (no static, masked or template units).
- `POST taskmanager/startup/:id/:action` (`enable`|`disable`) → `sudo systemctl enable|disable <unit>` or `sudo update-rc.d <name> enable|disable`. cron items are read-only.
- `services` (existing) gains per service `startup: 'automatic'|'manual'|'disabled'|null` and `pid: number|null`, and the response gains `init: 'systemd'|'sysv'|'none'`.
  systemd: `enabled*` → automatic, `disabled`/`static`/`indirect` → manual, `masked` → disabled. SysV: an `S??name` link in `/etc/rc2.d` → automatic, else manual; `[ + ]` → active, `[ - ]` → inactive.
  `POST services/:name/:action` uses `sudo service <name> start|stop|restart` on SysV hosts.

All commands are read-only except the two `POST`s, which already require sudo and are
confirmed in the UI. Each command is an exact allowlist pattern in `security/validators.ts`.

### UI

Four new `PaneSidebar` items after Performance (prototype order): App history, Startup apps,
Users, Services. Stat tiles + one table card per page, as in the prototype.
- **App history:** tiles "Tracking since" (boot), "CPU time" (total across apps), "Disk I/O", "Running apps"; table App · CPU time · Memory · Disk · Instances with inline bars; footnote on what Linux can and cannot report.
- **Startup apps:** tiles "Last boot time" (systemd-analyze, or "Up since" without systemd), "Enabled n of m", "High impact"; table Name (+ command) · Source · Impact · Delay · On (switch, confirmed).
- **Users:** a card per user with processes: avatar, name, kind ("Administrator", "Standard user · you", "Service account"), Active/Idle/Service badge, CPU and memory bars, "n processes · pts/0 since 14:02". No Sign out (it would kill the user's sessions, including Fierfly's own).
- **Services:** search + All / Running / Stopped; table Service (+ description) · PID · Status · Startup · Action. Stop and Start are confirmed; stopping `ssh`/`sshd` warns that it can cut this connection.

### Backend notes

- **Accounts** are read from `/etc/passwd` over SFTP, not `getent passwd`: `BLOCKED_COMMANDS` rejects any command containing `passwd` in every policy mode. NSS/LDAP accounts are therefore not listed.
- **cron** lines come from `grep -sh '^[[:space:]]*@' /etc/crontab /etc/cron.d/*` plus `crontab -l` (the SSH user's), filtered to `@reboot` in the parser; the blocklist also rejects the word `reboot`.
- **Startup ids:** systemd → unit name (`ssh.service`), SysV → script name (`ssh`), cron → `@reboot#<n>`. `POST startup/:item/:action` picks `systemctl` for `*.service`, `update-rc.d` otherwise, and returns 400 for `@reboot#…`. `name` is the unit Description / SysV `Short-Description`, falling back to the id without `.service`.
- **init detection:** `systemd` when `/run/systemd/system` exists (sd_booted) or PID 1 is `systemd`; else `sysv` when `/etc/init.d` has scripts; else `none`. `systemctl list-unit-files` works without systemd as PID 1, so it is not used as the signal. `services` falls back to SysV only when systemctl reports it cannot run (not booted with systemd, no bus, not installed); `POST services/:name/:action` tries `sudo systemctl` first and retries with `sudo service` / `sudo update-rc.d` on the same signal.
- **SysV startup items** are the scripts linked into `/etc/rc2.d` (`S??` enabled, `K??` only disabled); rcS-only scripts (procps, hwclock.sh) are not startup apps. SysV services report `pid: null`.
- **Boot:** `bootedAt`/`since` come from `btime` in `/proc/stat` (the server's clock). `systemd-analyze time` `(initrd)` is folded into `kernelMs`. systemd items get `delayMs` from `blame` (null if the unit did not start this boot); `enabled-runtime` units are shown as enabled but not toggleable.
- **Sessions:** `loginAt` is now − the age of the oldest process on that tty (`who` prints a zone-less wall-clock time); null when no process is on it. With an empty utmp (containers), each terminal with processes is one session.
- **ioReadable** is true when the SSH user is root or `/proc/<pid>/io` was readable for at least one process it does not own. Kernel threads (pid 2 and its children) are left out of App history, as are `ps`/`grep`/`cat`/`id` run by the SSH user.

## EX8.10 — HomeHub

A client-only sample of controlling home devices: nothing comes from or goes to a
server. `components/HomeHub/` ports `HomeHub.dc.html` to React: `HomeHub.tsx` (the
overlay, top nav, greeting + members, room bar), `cards.tsx` (camera, weather, air
conditioner with a draggable gauge, TV, ambient LED hue slider, Alexa, WiFi, music
player) and `hub-ui.tsx` (card glass, LED, power button, white glyphs).
- Same 1536×1150 canvas and coordinates, scaled by `min(vw/1600, (vh−24)/1170, 0.82)`;
  frosted brown backdrop above the dock (z 10050); `hub-in` / `hub-rise` keyframes.
- Escape, or a click on the backdrop, closes it. State `homeHubOpen` lives in the
  desktop store; opening it closes the launcher.
- Assets: 34 Fluent hub glyphs (MIT, C2PA metadata stripped, 34 KB) in
  `client/public/icons/hub/`; the sample photos in `client/public/hub/`.
- The root resets `font-variant-numeric` to normal: the app's body sets tabular
  digits, which made the prototype's numbers wider.
- Verified against the prototype at 1440×900: every card region matches pixel for
  pixel (0.00% of pixels differ by more than 60/255) except the TV app marks (0.4%,
  sub-pixel weight rendering). The prototype's image slots are empty when served
  locally; HomeHub shows the photos, as Claude Design does.

## EX8.11 — Top menu bar

The updated Claude Design moves the bottom-right tray pill into a thin strip along
the top. The local handoff predates it, so it was measured from the Claude Design
screen (2954×771 at DPR 1.5) and Fierfly was captured at the same viewport and
DPR to compare position for position.
- `Desktop/MenuBar.tsx`: 28px `.lumen-menubar` strip (translucent, ~14% darker
  than the wallpaper in dark mode, 1px light edge), "Fierfly" bold 13px at 14px
  from the left; on the right a 92×22px glyph pill (three 14px glyphs on a 28px
  pitch: connection, notifications, theme) that opens Quick Settings, then an
  accent dot (unread notifications) and "Wed Oct 21 · 01:40 AM" (13px semibold,
  proportional digits) that open the notification centre, ending 18px from the edge.
- Quick Settings is 380px wide (the prototype's `min(380, vw − 28)`; it was 360),
  8px from the right and 37px from the top; the notification centre hangs from the
  same corner. Both drop in (`lu-panel-down`).
- `TOP_RESERVE = 29` (strip + edge) in `window-store`: new, moved, restored and
  snapped windows stay below it; maximized windows and the snap preview start there.
  Desktop icons start 40px down. The session switcher's accent line and hover zone
  sit above the strip; its bar drops in below it.
- Measured against the design: strip height, label start, glyph pitch, pill width,
  pill-to-dot gap, date start, time end and the panel's edges all within 1px (the
  clock's width varies with the time shown).

## EX8.12 — Dock position

`dockPosition: 'bottom' | 'right'` (global preference, default `bottom`), set in
Settings → Appearance → Dock Position. Only the dock moves: on the right it is a
72px-wide vertical dock, 14px from the edge and centred in the space below the menu
bar; the utility well stacks vertically, tooltips open to the left and tiles lift
leftwards. The Launcher, Home hub, Search, Quick Settings and notifications open
where they always do. `dockInsets()` / `useDockInsets()` in `window-store` give the
space windows keep clear (`{ bottom: 98, right: 0 }` or `{ bottom: 0, right: 98 }`),
used by new/moved/restored/snapped windows and the snap preview. (Maximized windows used it too,
until EX8.31.)

## EX8.13 — Process detail card (re-port)

The EX8.6 card used a single 820px container breakpoint (stack ↔ 3-column grid);
the prototype reflows continuously. `ProcessDetailCard` now copies it: one
`flex-wrap` row (18px gap, padding 16×18, radius 22, violet `#9C8BFF` tint and
border) with columns `flex 1 1 220px` (name 17px + status, PID · user 13px, a
wrapped 12px mono command, 38px Suspend / End task pills), `1 1 228px` (CPU · last
60 s in a chip well, the prototype's own SVG sparkline via `sparkPaths`), and
`1 1 180px` (31px fact rows). The prototype has no `box-sizing` reset, so its sizes
exclude padding and borders; the 228px basis, 24px badge and 31px rows are those
sizes in border-box terms. Measured at card widths 1180, 740 and 500px against the
prototype: every column's x, y, width and height match, including the wrap at
500px (details on top, chart + facts below). The toolbar → card → table gaps are
14px, as in the prototype.

## EX8.14 — One segmented / tab control

The user preferred Settings' segmented control: a `bg-fill` well with 3px padding,
32px rounded-full options in 14px regular text, and the selected option raised on
`bg-mat-thick` (the theme surface). Other tab groups differed: Server Admin's lit
accent pills in a 40px bordered well, Task Manager's lit filters, Files' accent-tinted
view-mode circles, and 12–13px semibold pills elsewhere. `ui/segmented.tsx` now
holds the classes and a `Segmented` component; `ui/tabs.tsx`, Settings, Server Admin
(`SegmentTabs`, `SegmentButtons`), Task Manager (processes, services), Files view
mode, Quick Settings glass strength, Observatory filters, Control Center sections
and the Add server auth switch use it. Measured live: every one has a 38px well,
32px options, 14px / 400 text and the same selected background and colours as
Settings.

## EX8.15 — HomeHub as a glance

The layout, sizes and styling of EX8.10 stay; each card is re-bound (user's choices:
Open-Meteo weather for a city set in Settings, a server health dial, a photo frame
from the server; the music card stays a sample for now).

| Card | Bound to |
|------|----------|
| Greeting | "Good morning/afternoon/evening, <local user>!" (`GET /api/host`: `os.userInfo().username`, hostname). Headline: "All calm on / <server>", "<n> things need / attention", "Not connected to / <server>", "No server / connected yet" |
| Members → Users | accounts on the selected server with a session or processes (`GET taskmanager/users`), initials on the design's gradient discs; ＋ opens Server Admin → Security |
| Room bar → Servers | saved servers, each with its name (the selected one has the pressed background); picking one re-points the hub; ＋ goes to the Control Center to add one |
| Camera → Photo frame | images in a folder on the server (default `~/Pictures`, fallback: Fierfly wallpapers) via `files/download`; chip = folder, "Live" → "Slideshow", buttons prev / play-pause / full screen / open in Files; 8 s per photo |
| Weather | `GET /api/weather?lat&lon&units` → Open-Meteo forecast (current temperature, humidity, wind, 4 next days), cached 30 min; city via `GET /api/weather/geocode?q`; °C/°F toggles units. The card shows the condition only — the city stays in Settings (privacy). No city → "Set a city" prompt |
| Air conditioner → Server health | arc = Memory % by default (Task Manager poll, 2 s); Fan/Timer/Mode → CPU / Memory / Disk; LED green < 75 %, amber < 90 %, red above |
| TV → Recent apps | last 4 distinct apps (`recentApps`) on dark tiles; ＋ opens the Launcher; power → show desktop |
| Ambient LED → Display | `displayLevel` 0–100 with **50 = the normal look**: below dims (to 0.4 at 0), above brightens (to 1.35 at 100) through one full-screen `backdrop-filter: brightness()` layer that exists only off 50 (`lib/display-level.ts`); the bar is the design's colour ramp without its cyan/blue stops; LED + power = Night light (warm tint, `nightLight`) |
| Alexa → Assistant | opens the AI agent; LED/power reflect whether an LLM provider is configured (power opens Settings → AI / LLM when not) |
| WiFi → Connection | selected server's connection; power connects / disconnects; command latency underneath |
| Music player | unchanged sample until EX8.26 made it the network traffic card |
| Top nav | Search → command palette · Overview → hub · Calendar → notification centre · Scenes → Launcher · Bell → notifications on/off · Pie → Task Manager |

Outbound calls: only the weather routes, server-side, to `geocoding-api.open-meteo.com`
and `api.open-meteo.com` (no key; only the chosen city's coordinates leave the machine).

The dock's Recycle Bin shows the full bin (`trashfull`) while the active server's
trash has items (`useTrashHasItems`: every 15 s and on window focus).

Built as `routes/glance.ts` (host + weather, 30-minute cache, stale fallback),
`HomeHub/glance.tsx` (the re-bound cards, `useServerPulse`, `useServerUsers`),
`Desktop/WeatherCityPicker.tsx` (Settings → General → Weather) and a `DisplayFilter`
layer in `DesktopLayout`. Verified live: greeting with the local user, headline from
the server state (shrinks for long names), users, Delhi weather with a day-first
date, live CPU / memory / disk dial, recent apps, brightness + night light layers,
latency, both saved servers, and the photo frame from `~/Pictures` (falls back to the
wallpapers when the folder is missing).

## EX8.16 — Colour dock tiles

Every dock app sat on the same neutral glass plate. `Desktop/dock-tiles.tsx` gives
each its own tile, macOS-style, with a glyph that contrasts with it: Files white +
blue folder, Dashboard dark slate + gauge, Terminal near-black + white `>_`, Docker
Docker-blue + white whale, Task Manager white + violet chart, Settings grey + white
gear, Server Admin white + shield, Fleet blue + white globe; apps whose icon is
already a coloured squircle (Services, AI Agent, UI Agent, Observatory) fill the
tile; the Recycle Bin has no tile. Apps without a tile keep the glass plate.
`dockIconStyle: 'color' | 'glass'` (Settings → Appearance → Dock Icons, default
Colour) switches back to the EX8.4 plates. (EX8.19: those four are Fluent colour icons on white tiles now.)

## EX8.17 — Idle glance (privacy screen)

After `idleGlanceMinutes` (Settings → General → Sessions → Privacy Screen: Off / 1 /
2 / 5 / 10 / 15 / 30 min, default 5; tested by the user at 1 minute)
with no pointer, key, wheel or touch input on the desktop, the Home hub opens in
**away** mode. It sits above everything with its 34px backdrop blur, so windows
behind it are unreadable. A key press or a click outside the cards returns to the
desktop; moving the mouse does not, so the glance stays readable. Screen output
(terminals, agents) is not activity, as with an OS screensaver. It is a privacy
screen, not a lock: anyone at the machine can dismiss it.

Verified live: no hub after 50 s idle; the away hub (with an "Away · press any key
to return" pill) at ~60 s over an open Terminal; a mouse move keeps it, a key press
returns to the desktop. `hooks/useIdleGlance.ts` checks every 5 s; tests use fake timers.

## EX8.18 — Glass shadow artifact in Chrome

**Report:** with two or three windows open and Glass on, a hard-edged shadow band
kept dimming and recovering at the lower right of a window, about every 2–3 s
(like a flickering tube light). Glass off: gone. It showed in Google Chrome 155
only; Playwright's Chromium and the Electron desktop app drew it correctly, and
the prototype uses the same window recipe.

**Cause, measured:** a `backdrop-filter` element is its own composited layer, and
Chrome sized it to the element's visual overflow, so the window's 60px drop
shadow put 40px of extra layer on every side. The CDP layer tree showed Docker's
950×600 window as a 1030×680 blur layer. In the user's screenshot the band's hard
edge is exactly 40px out from Docker's right edge, where that margin lay over the
Dashboard window's glass. Chrome redrew that margin wrongly whenever content
behind it repainted, so the 2 s Task Manager / Dashboard polls (and the CPU ring's
500 ms re-animation) set it off. The layer tree also showed every window still on
an "active" opacity + transform animation long after opening: `animate-windowOpen`
filled `forwards`.

**Fix:** `Desktop/Window.tsx` is a positioned frame with two layers: an
`aria-hidden` shadow element (`.shadow-window-drop` / `-unfocused`, which keeps
the 300 ms focus transition) and the glass (`.glass` plus the inset spec line,
`overflow-hidden`, the content). Both carry the open animation, so they scale
and fade together. The blur layer is now the window's own box (Docker
1425×900 device px = 950×600). `.animate-windowOpen` drops `forwards`: its last
frame is the resting style, and Chrome now removes the animation after 150 ms.

Verified: layer bounds as above; dark and light screenshots against the old
one-element recipe (in-page swap on the same windows) differ only in live numbers;
the open animation, maximize (radius 0, no border) and restore still work;
`client/tests/components/window-frame.test.tsx`. Could not be reproduced outside
the user's Chrome (Playwright screencast and Windows Graphics Capture of Chrome
155 with a clean profile showed no artifact), so the user confirms it in Chrome.

The dock, menus and dialogs still carry their shadows on the glass element.
Windows stop above the dock and the dock's shadow falls mostly below it, so they
are left as they are unless the artifact shows there too.

## EX8.19 — App icons

Services, AI Agent, UI Agent and LLM Observatory were the last drawn squircles
(gradient tile + white glyph, with a 3-layer drop shadow that read as a dark smear
under the desktop icons). They now use Fluent 2 colour icons from
`@fluentui/react-icons`, the family of the Dashboard, Task Manager, Settings and
Server Admin icons. They were picked from a sheet of 30 candidates on launcher plates:

| App | Icon | Why |
|---|---|---|
| AI Agent | `BotSparkleColor` | the bot, with the AI sparkle |
| UI Agent (and Dynamic UI) | `DesignIdeasColor` | Microsoft's design / Designer mark |
| Services | `ArrowClockwiseDashesSettingsColor` | a gear inside a running cycle: daemons |
| LLM Observatory | `ChartMultipleColor` | analytics, unlike Dashboard's gauge or Task Manager's area chart |

The Docker whale is a CSS mask filled with `--lumen-label`: white in dark mode (as
asked), near-black in light, where a white whale would vanish on the light plates.
The colour dock tile still draws it white on Docker blue. The AI Agent and UI
Agent desktop icons carry no drop shadow (`flat` in `DESKTOP_ICONS`); the other
desktop icons keep the 0 2px 3px one. In the colour dock the four apps sit on the
white tile like Files.

Verified: launcher icons 32×32 like their neighbours, dark and light; Docker whale
`rgba(255,255,255,.95)` in dark, `rgba(16,30,38,.95)` in light; the 20px title-bar
whale white; desktop icon boxes unchanged (52×52 in 82px slots).

## EX8.20 — GPT-6 Luna as the default model

`gpt-6-luna` (OpenAI model page: reasoning model, 1,050,000-token context, 128K
output, $0.10 / $0.50 per 1M tokens) is first in Settings → AI → Model and the
only one marked ★. It is the default (`DEFAULT_OPENAI_MODEL` in
`llm/providers/openai.ts`) for the parsing provider, whether its key comes from
`.env` at startup or from Settings. The pricing tables (usage tracker, trace store,
model router) know it.

- **Model switch keeps the key:** `PUT /api/llm/config` without `apiKey` used to
  fail with "API key is required". It now re-points the provider already in memory
  (`OpenAIProvider.withModel`, same SDK client), and asks for a key only when none
  is set.
- **Tool calls:** OpenAI allows Luna's Chat Completions function calling only with
  `reasoning_effort: 'none'`, so `chatWithTools` sends it for Luna (`toolCallParams`;
  SDK 5.23 does not type `'none'` yet). It sends `max_completion_tokens` instead of
  the deprecated `max_tokens`, which reasoning models reject.
- **Agent roles are unchanged** (reasoning `gpt-5.4`, structured `gpt-4.1`, fast
  `gpt-4.1-mini`, weak `gpt-4.1-nano`); `MODEL_REASONING` / `MODEL_STRUCTURED` /
  `MODEL_FAST` / `MODEL_WEAK` in `.env` move them to Luna.

**Where keys live:** see EX8.22 (until then a Settings key lived in server memory only and served parsing only).

Tests: `server/tests/routes/llm.test.ts`.

## EX8.21 — The Settings key reaches the agents

**Report:** after saving a key in Settings → AI, the AI Agent still said "LLM
provider is not configured". The PUT only re-keyed the parsing pipeline. The
investigation agent and Dynamic UI got their provider once at startup from
`OPENAI_API_KEY`, and the UI Agent's model router (and its WebSocket) existed only
when `.env` had a key.

**Fix:** `llmRoutes` takes an `onChange(provider, apiKey?)` hook. `index.ts` passes
the same provider to the investigation agent and `DynamicUIGenerator.setLLMProvider`
(new; it also rebuilds the design classifier). A new key re-keys the model router
(`ModelRouter.setApiKey`, which rebuilds every role's provider). The router is now
always created, keyless when there is no key, and the UI Agent WebSocket is always
registered: without a key it answers with the same "not configured" message
(`NO_KEY_MESSAGE`). Startup no longer replaces the generator, which had left the
AppStore wired to the old generator's template registry whenever `.env` had a key.

## EX8.22 — Settings key saved encrypted

A key saved in Settings → AI is written to `~/.fierfly/llm.json` (0600, temp
file + rename), AES-256-GCM encrypted by `security/encryption.ts`, the same as
SSH passwords (per-install secret in `~/.fierfly/enc-key` + machine facts). A
model change saves the model and keeps the saved key. Choosing None deletes the
file. At startup the saved key wins over `.env`, and its model is used.
`GET /api/llm/config` reports `keySource` (`settings` | `env`), and Settings shows
it ("Saved on this computer, encrypted" / "From .env"). A failed disk write is
reported (`persisted: false`, a warning toast) instead of claiming it was saved.

What the encryption covers: the file alone (a backup, a copy, a shared folder or
a screenshot of it) gives nothing away, and the key never reaches the browser or
the logs. It does not stop a program already running as the same Windows user,
which can read both files. The OS keychain (DPAPI, or Electron `safeStorage` in
the desktop build) would close that gap.

Verified on an isolated server (its own home folder): "not configured" before a
key; after saving a dummy key in Settings the investigation agent reached OpenAI
(401 "Incorrect API key"), proving the key got through; `llm.json` held only
`enc:…`; after a restart the server logged "key from Settings, encrypted" and
reported the key and model. Tests: `server/tests/llm/{llm-settings-store,model-router-key}.test.ts`,
`server/tests/routes/llm.test.ts`.

## EX8.23 — Observatory "Failed to fetch"

`store/observatory-store.ts` called `http://localhost:3001/api/observatory/...`
directly in the browser too. Since the C3 API token, only the Vite proxy adds the
token, so the server answered 401 without CORS headers and the browser reported a
CORS failure ("Failed to fetch"; Playwright: `ERR_FAILED` on `/traces` and
`/stats`). Its base is now same-origin in the browser and the backend origin only
in Electron (where fetch is patched to add the token), like `useObservatorySocket`.
Verified live: Traces (1) and stats load; no failed requests.

## EX8.24 — AI Agent live progress

**Report:** after "Investigating…" nothing showed until the end (one run took
59 s: 10 LLM calls, 7 commands). The window sent one POST and waited. M11.6 had
a progress socket (`/ws/agent/:id/:sessionId`), but the session id was made
inside the run and returned only with the result, so nothing could subscribe; the
Stop button only showed a toast.

**Fix:** the client picks the session id (`crypto.randomUUID()`), opens the socket
(through the Vite proxy in dev; waits at most 1.5 s), then POSTs with `sessionId`.
The server uses it when it matches `[A-Za-z0-9-]{8,64}`. Every recorded step is
emitted as `{ kind: 'step', data: AgentStep }`, and each LLM decision first as
`{ kind: 'thought', thought, decision, command? }`. The window lists finished
steps as they arrive, plus a pending row ("Thinking…" / "Running command…" with
the command), and shows the elapsed seconds. Stop calls the abort route with the
session id: the run ends after the current step with status Aborted. Tests:
`server/tests/agent/investigation-progress.test.ts`,
`client/tests/components/agent-progress.test.tsx`. Not run live from here (agent
runs are the user's to start).

## EX8.25 — Spinner size standard

The branded spinner drew its mark in a `0 0 64 64` viewBox while the ring and
orbit dot reach only 20.2 units from the centre, so the mark filled 61% of the
box: a "16px" spinner showed a 10px mark, and the many 12–15px call sites showed
7–9px. The viewBox is now cropped to the mark (`11.5 11.5 41 41`), so the size
is what you see, and `min-h-4 min-w-4` keeps every use at 16px or more.

| Use | Size |
|---|---|
| Inline: buttons (`[&_svg]:size-4`), list and table rows | 16px |
| Next to a status label ("Working…", "Connecting…") | 18px (default) |
| Panel / window loader (`LoadingView`) | 40px (the old 64 drew a 39px mark) |

21 call sites below 16px went to 16; the UI Agent panel and Observatory status
lines to 18. Measured live: the Dashboard panel loader's painted mark matches
its box.

## EX8.26 — Network traffic card

The music card was the last sample left on the hub. It becomes the selected
server's network traffic, in the same place (left 1131, top 583, 328×370), with
the same title lines and frame (user's choice: a graph that moves a lot and is
useful). A first cut kept the five music buttons with new jobs (range, previous /
next interface, pause, open Dashboard) and the seek bar as a scrubber; on review
they still read as music controls, and the interface buttons were always disabled
on a one-NIC server. The user picked numbers instead of buttons.

| Music part | Network card |
|---|---|
| Artist line | `Network · <interface>`; while the pointer is on the graph, that moment's offset (`−0:21`). With more than one interface it is a button (with a chevron) that shows the next one |
| Track title | the rates at that moment (otherwise the latest) `↓ 3.1 KB/s  ↑ 6.2 KB/s`, a colour dot before each arrow as the legend |
| Album art (framed 280×134) | mirrored area chart over the range: download above the centre line (teal `#1FA898`), upload below (violet `#7D63FF`, the health dial's knob). One shared scale, the peak rounded up to a 1 / 2 / 5 step and at least 1 KB/s, labelled at the top right. The line breaks where there are no readings. Hovering draws a crosshair with a dot on each series |
| Repeat · Back · Play · Forward · Shuffle | three columns over the range: **Peak**, **Average** and **Total**, each `↓` download and `↑` upload. Average and total cover the measured time only (bytes moved ÷ seconds measured) |
| Seek bar `1:30 … 3:56` | the time axis `−5:00 ··· now`; clicking it changes the range 5 → 15 → 1 → 5 minutes |

**Data.** No new request: the 2 s Task Manager poll the health dial already makes
(`useServerPulse`) also hands over each reading's `networkIo` counters. Rates are
counter deltas over the time between readings, as in the Dashboard. A reading less
than 1 s after the previous one is skipped, a counter that goes back counts as 0,
and a gap longer than 10 s starts a new baseline instead of averaging over it.

**Interfaces:** the server's `/proc/net/dev` parser already leaves out `lo`, so a
one-NIC server shows just that interface and no switch. Docker hosts also list
`docker0`, `veth*` and bridges: they are ordered busiest first (total bytes when
first seen) and the busiest is shown; interfaces that appear later join the end.

**History** is kept per server for 15 minutes, in memory, for the app session: reopening
the hub shows what was recorded before, with a gap for the time it was closed.
Nothing is sampled while the hub is closed.

**Empty states:** not connected → "Not connected" in the frame; connected before the
second reading → "Measuring…". The stats show `–` until there is data.

**Colours** were checked with the data-viz palette validator on the frame's measured
background (`#2D2721`–`#342F29`): both inside the dark lightness band, chroma ≥ 0.1,
colour-blind ΔE 21, normal ΔE 27, contrast ≥ 3:1. Text stays white; the dots carry the colour.

Built in `HomeHub/cards.tsx` (`addNetSample`, `useNetSeries`, `netStats`,
`trafficPaths`, `NetworkTrafficCard`, replacing `PlayerCard`); `useServerPulse` gains
`net`. The unused album photo (`public/hub/hub-album.jpg`) is removed. Verified live
on the dev box at 1440×900: card 328×370 and frame 280×134 unchanged; stats 16px under
the frame in three 88px columns (widest value 70px); the axis text on the old seek
bar's line; hover readout and crosshair; range cycling.

## EX8.27 — Open apps in the dock

Clicking the dock tile of the app in front minimizes it, and clicking again brings
it back (the Windows taskbar convention, since M6.6). The user keeps that, but with
only the 7px dot to tell them apart, a minimized app looked switched off, as if the
tile were a toggle.

Every open app gets a **lane**: a band across the whole dock behind its tile, lit
from the dock's base (the bottom edge of the bottom dock, the outer edge of the
right one) and fading to 30% at the far edge. The app in front gets a brighter lane
and a 28×3 accent bar (with the accent glow) on that base edge. The lane sits outside
the button, so it stays put while the tile lifts on hover.

| App | Lane at the base | Accent bar | Dot |
|---|---|---|---|
| Not open | none | none | none |
| Open, minimized or behind another window | `--dock-open`: white 14% (dark), ink 13% (light) | none | 55% |
| Open and in front | `--dock-front`: white 28% (dark), ink 22% (light) | yes | glowing |

Size: 3px past the tile along the dock and the dock's full thickness inside its 1px
border (56×70 on the bottom dock, 70×56 on the right), with square sides; two open
neighbours stay 2px apart. Classes `.dock-lane`, `.dock-lane-front`, `.dock-lane-bar`
in `styles.css`. The same applies to pinned apps and to unpinned open windows (whose
dot used to disappear while minimized), in both dock positions and dock styles.

**First version (replaced):** a rounded background 2–5px around the tile (white 8% /
16%, ink 10% / 18%). On review it was hardly visible, on the user's right-side dock
over a bright wallpaper; the user suggested taking it to the dock's full thickness.

Verified live on the dev box (1440×900) with File Explorer in front and Dashboard and
Terminal minimized: lanes measured 56×70 from 1px inside the dock, 2px apart, the bar
28×3 under File Explorer only; on the right dock 70×56 with a 3×28 bar on the outer
edge. Looked at in light and dark, over the dusk and the alpine (bright snow) wallpapers.

## EX8.28 — Server list when the Fierfly server is down

**Report:** after closing the app, the sign-in screen said "No servers configured yet",
as if the saved servers were gone. They were not: `~/.fierfly/servers.json` was
intact, but the backend was not answering (stopped, or restarting under `tsx watch`),
and `fetchServers` swallowed the error, so an empty list looked like no servers.

`app-store` now keeps `serversError` (set when loading the list fails, cleared when
it succeeds; a failed refresh keeps the last list). With no list to show, the sign-in
screen says **"Couldn't load your saved servers"** with **Retry**, the error in its
tooltip, and tries again every 3 s on its own, so the list appears once the backend
answers. "No servers configured yet" shows only after a successful load that returned
none.

Verified live: with the backend stopped, the sign-in screen showed the message and
Retry instead of the empty state; after starting the backend the list appeared by
itself 17 s later (about 14 s of startup, then the next retry) and the message went away.

## EX8.29 — Fleet overview

**Review:** the Control Center's Fleet tab still had the pre-EX8 look: an icon chip on
each total, and memory and disk as thin bars with an icon and a label, under a host line
with a server icon. Next to the Home hub, which shows the same numbers as a dial with a
knob and a status LED, it read as a different, rawer product. The user asked for the hub's
monitor style here too, and for no icon-per-number decoration.

**Layout** (the Fleet tab and the `fleet` window; theme tokens, so it works in light and
dark and on any accent):

| Part | Before | After |
|---|---|---|
| Header | "Fleet Overview" + Refresh | **Fleet** with a live subtitle, `2 of 2 online · updated 12 s ago`, and Refresh |
| Totals | four cards, each an icon chip + big number | one **summary card**: an LED per server (its state at a glance), then three dials for the fleet: **CPU** (average of connected servers), **Memory** and **Disk** (used ÷ total across them) |
| Server card | dot + name + "Online" badge, host line with an icon, memory and disk bars with icons, latency | **LED** (green / amber / red by the busiest of CPU, memory and disk; off when not connected) + name + `host:port`; three **dials** — CPU, Memory, Disk — with the amount under each (`12 cores`, `2.1 / 15.2 GB`, `57 / 1007 GB`); a footer with OS · uptime and the latency pill |
| Offline card | "Not connected — click to connect" with an icon | dials drawn empty with `–`, LED off, and a **Connect** button |
| Error | red text with an icon | LED red, the message in the footer |

**The dial** is the health dial's shape at card size: a 200° arc from −100° to 100°, a
dotted inner ring, a track, the value arc from the start, a knob at the value (accent, white
rim) and the number in the middle. The arc and knob use the accent colour; at 75% they turn
amber and at 90% red (the same thresholds as the hub's LED). It is a `meter` with the metric
name and value for screen readers.

**CPU** is new to the fleet data: `FleetService` adds `cat /proc/stat` to each connected
server's plan and keeps that server's previous sample, so CPU is the average over the time
since the last refresh (the Task Manager's counter-delta method, `computeCpuUsage`). The
first load has only one sample, so CPU is `null` (`–`); the view refreshes once more after
2 s when any connected server has no CPU yet, so the dials fill in almost at once. `cores`
comes from the same sample.

**Keeps:** opening a server's desktop from its card (click, or Enter), auto-refresh at the
Settings interval (at least 30 s), tags, the empty and error states with Retry.

**As built.** The dial (`FleetDial`) puts its number on a small disc at the dial's centre, as
the hub does, so the dotted ring never runs into it. Each card's name is its button, stretched
over the whole card (a click anywhere opens the server's desktop); Connect sits above it as its
own button. A whole-card `role="button"` would have hidden Connect from keyboard and screen-reader
users, because a button's children are presentational. The LED colours are the hub's
(`LED_TONES`, now exported from `hub-ui.tsx`). Memory reads `2.2 / 15.2 GB`, uptime is shortened
to its two largest units (`up 2d 19h`).

Verified in the isolated app on two demo servers at 1440×900 and 820 wide, dark and light: the
number's centre within 1px of the disc's; both cards 389×258; the fleet CPU dial is the mean of
the two servers' (46% and 38% → 42%); Connect on an offline card connects it; the CPU dials fill
in about 2 s after opening. Server 2558 passed (+4), client 688 passed (+9), both typechecks clean.

## EX8.30 — File Explorer favourites follow the user's home

**Bug:** the Favorites in File Explorer's sidebar were written for the dev container:
Home, Desktop, Documents and Downloads all pointed into `/home/testuser`. On any other
server, or as any other user, they opened "Failed to read directory: No such file".
Found while capturing the website's screenshots as `deploy`.

**Home** is now the folder the SSH login lands in, asked of the server: SFTP `realpath('.')`
through a new `GET /api/servers/:id/files/home` → `{ path }`. That is right for `root`
(`/root`), for users whose home is not under `/home`, and for service accounts, with no
guessing from the user name.

**Desktop, Documents, Downloads** are subfolders of that home, and a server often has
none of them (no desktop session ever created them). Each is shown only when it exists
in the home folder, so the list never offers a link that fails. Home itself always shows.

While the home is being looked up, or if the lookup fails, the Favorites group shows only
the entries that don't depend on it (Recents, Recycle Bin); Locations are unchanged. The
lookup runs once per server for the window's life.

**As built.** `FilesService.homeDir` + `GET /api/servers/:id/files/home`; on the client
`fetchHomeDir`, and in `NavigationPane.tsx` `useHomeFolders(serverId)` (home, then one listing
of it) and `favouritesFor(homeFolders)`, which `FileExplorerView` passes to both of its panes.
If the home can be found but not listed, Home still shows without the shortcuts.

Verified live as `deploy` on the demo server: Favorites read Home, Documents, Downloads, Recents,
Recycle Bin (no Desktop, which that home doesn't have), and Home opened `/home/deploy` with no
error. Server 2563 passed (+5), client 694 passed (+6), both typechecks clean.

## EX8.31 — The dock makes way for a maximized window

Owner's review: since EX8.12 a maximized window stops 98 px above the dock, so a full-screen app
loses that height and the wallpaper shows in a strip below it.

A maximized window now fills the screen below the menu bar, and the dock slides off its edge. With
the dock on the right it stops 10 px short of that edge, because a window's scrollbar runs down the
last 6 px of it: the handle gets the strip to itself, and neither gets in the other's way. A window
that isn't maximized, and a snapped one, works as before.

**When:** any window in the active session is maximized and not minimized. Another session's
windows don't count, because they aren't on screen.

**The handle:** while the dock is away, a thin pill stays at the middle of that edge, 64 × 4 px,
like a phone's home bar, so the dock can still be found. Its hover area runs along the dock's span
and is 10 px deep.

**Bringing the dock back:**
- Hovering the handle for 150 ms. The delay stops a pointer passing the edge, say to a status bar,
  from raising the dock. Nothing happens while a mouse button is held, as in a text selection.
- Clicking the handle, at once. This is also the way on a touch screen.
- Tabbing to the dock, or to the handle. Only a Tab press counts: Escape on a dock menu also puts
  focus back on a tile, and that shouldn't keep the dock up for someone using a mouse.
- **Show launcher** in the menu bar, beside the status glyphs, which reads **Hide launcher** while the dock
  is up. The handle is easy to miss the first time, and this can't be. It's there only while a
  maximized window has the dock's space, so it adds nothing to a normal desktop. It has a text
  label because a lone icon in a 28 px bar wouldn't tell a new user anything.

The dock floats over the window, and goes again 500 ms after the pointer leaves it or the handle.
The delay covers the 4 px between the handle and the dock.

**It stays while it's in use:** the Launcher, the Home hub or a dock menu being open keeps it up. A
press anywhere outside it sends it away, which is how it goes on a touch screen, or after Show
dock, when the pointer never reached it.

The owner also suggested a floating button, like AssistiveTouch. The handle and Show launcher do that
job without covering the app, so no floating button is added. There is no setting for now.

**Checked** in a packaged Windows build at 1386 × 837, with real pointer events over CDP. A maximized
window runs from 29 to 837 and 0 to 1386. The dock sits 10 px below the screen at opacity 0, and the
pill is 64 × 4, centred, 3 px from the edge. A pointer passing the edge leaves the dock down; hovering
raises it with its usual 14 px gap, and it survives the gap to the dock. It stays up for the Launcher
and for a right-click menu, and goes once they close. On the right it does the same along that edge.
That run found a bug the unit tests missed: clicking Show launcher with focus on the handle started the
hide timer, so the dock left by itself. Focus moving to the button no longer counts as leaving.

The same run with the dock on the right found two more, from a scrollable window (Settings). The
handle lay over the scrollbar, so reaching for it raised the dock. And the dock stayed up after a
dock menu closed, until the next click. A dock menu is a React child of the dock, drawn elsewhere on
screen, so moving onto it reached the dock as an enter, which cancelled the hide, and nothing left
when the menu closed. At the bottom the same fault was hidden, because the menu sits over the dock,
so moving away did count as leaving. An enter now counts only from inside the dock on screen.

## EX8.32 — San Francisco on a Mac

The interface is modelled on macOS, and Manrope was chosen as the closest font to San Francisco,
because SF isn't available on Windows, where the app was built. On a Mac the real font is there, and
Manrope stands out beside every other app.

- `lib/platform.ts` marks a Mac with `data-platform="mac"` on `<html>`, and `styles.css` gives that
  attribute its own `--font-sans`, starting with `system-ui`. That covers the desktop app and a
  browser on localhost.
- The list everyone else reads in `@theme` doesn't change by a character. Reordering it isn't safe:
  in Chromium `-apple-system` finds nothing (measured: it rendered Manrope), and the name that does
  work, `BlinkMacSystemFont`, is turned into `system-ui`, which on Windows would be Segoe UI. The
  owner requires Windows to stay as it is, so this must not depend on how Chromium treats a name.
- The body rule sets `-webkit-font-smoothing: antialiased`, which thins text on a Mac, and native apps
  don't use it. San Francisco alone still looked thin in the Home hub, where text is also scaled to
  about 0.77, so a Mac gets `auto`. The property only works on macOS, and the rule is scoped to a Mac.
- SF isn't bundled. Apple's licence keeps it to Apple platforms, so the app only asks macOS for it.
- `HomeHub` named Manrope itself, and toasts used the `font-sans` class, which `@theme inline` writes
  out as the Manrope list. Both now read `--font-sans`, which gives Windows the same list as before.
- The terminal and code stay on Geist Mono. Manrope stays bundled, for Windows and Linux.

## EX8.33 — The real logo in About, and a launcher that leaves the desktop showing

From the owner's review: About Fierfly didn't show the app's logo, and the launcher filled nearly
the whole window, which the Windows Start menu doesn't do.

**Logo.** Three places drew something else: the About dialog (a Server glyph on an accent tile),
Settings → About (a Monitor glyph), and `FierflyLogo` itself (an H monogram on another gradient,
used by the wallpaper watermark).

- `client/public/icons/app-logo.png` is a byte-for-byte copy of `electron/icons/icon.png`, because the
  client can't load files from `electron/`. A test compares the two, so they can't drift apart.
- `FierflyLogo` draws that file, and all three places use it.
- The About dialog was 84 px too short, which cut its description off, so it is now 368 px tall.

**Launcher tiles.** The app grid drew every app on the same neutral glass plate, so it didn't match
the dock. It now uses the dock's own tile through `TileFace` in `dock-tiles.tsx`, which both components
share, at the dock's 50 px. It follows the same Dock Icons setting, so Glass still means glass.

Each app is a square cell of up to 112 px, centred in its column. The owner's review: a cell that
filled its column gave a wide hover bar, and tighter rows looked too compact. 112 px also fits
"LLM Observatory" on one line.

**Launcher height.** Measured at 1470×923 with no recent apps, it was 773 px, 84% of the window. Four recent
apps took it to its height limit. At 1280×720, 169 px were cut off with no scrollbar to show it, and
the panel's top sat over the menu bar.

- The six quick actions are 80 px cells: a 44 px colour tile with the name under it, like the app
  grid, not 96 px glass squares. Terminal and Files use their dock tiles. Personalize, Desktop, Switch
  and Lock aren't apps, so they get their own tiles in `DOCK_TILES`. On Glass they stay on glass.
  The row's first and last tiles line up with the app grid's outer edges. Its six columns can't match
  the grid's five, so the tiles between them don't sit above the apps.
- Recent shows 3 apps in 40 px rows, so the Recent and Server cards end level.
- The header and cards are tighter, and the footer is 56 px. The 5-column grid doesn't change.
- The panel keeps 40 px clear above it: the 28 px menu bar and a 12 px gap.
- A window too short for the panel scrolls it, with the app's normal scrollbar. The old panel hid its
  scrollbar, so nothing showed there was more below.
- Searching keeps the panel at the height it had. It takes its height from its content, so results
  would shrink it and move the search box. The height is read when the first letter is typed rather
  than set as a fixed number, because My Apps, the font and a short window all change it.

## Deviations from the handoff text (prototype wins where they differ)

- **Settings row type and light-theme contrast (user review):** the prototype's
  15px label over a 14px description was too close a step; descriptions are now
  13px. Light labels are darker than the tokens' `.9 / .72 / .5` (now
  `.95 / .82 / .74`): measured from rendered pixels, light Heavy glass sits
  mid-grey over the wallpaper and `.72` gave 4.2:1, below WCAG AA; now ≈ 5:1.
  Dark labels already measured 8–14:1 and are unchanged.

- **Control height (user review):** every Button size (`default`, `sm`, `icon`), Input and Select trigger is `h-9` (36px); call-site overrides below 36px were removed. Window title-bar controls stay 28px, as specified.
- **Button:** `default`/`primary` stay the lit call-to-action (84 call sites rely on
  it); `secondary`/`outline` are the neutral glass pill.
- **Dock tiles** use the prototype's 50px plates / 32px icons / 5px hover lift.
- **Launcher search** is the prototype's recessed 46px well; server chip instead of
  the weather chip.
- **Maximized windows:** radius 0, no border, ending `DOCK_RESERVE` (98px) above the
  bottom, as the handoff says.
- **Terminal pane** is always dark (`--lumen-term-bg`), as in the prototype, not
  `bg-paper`.
- **Sidebar icons, scrollbars, hover radius (user review):** every `PaneSidebarItem` glyph is `text-accent-text` (the selected one `text-accent-solid`), as in the prototype's sidebars. The sidebar list scrolls with `.scrollbar-on-hover`: the thumb is hidden until the pointer is over the list or focus is inside it (Chromium ignores `:hover::-webkit-scrollbar-thumb`, so the thumb paints the scroller's inherited `border-color`). Menu rows and select options use `rounded-sm` (10px, `--radius-sm`) instead of the handoff's 4px, like sidebar and palette rows; desktop icon hover boxes and Dynamic UI log/tree rows too. Menu glyphs keep the label colour, as in the prototype.
- **Dock indicator (user review):** no focus ring and no underline; a running app gets a 7px accent dot 5px inside its tile's top-left corner (glowing when focused, 55% when in the background). Glyphs are grid-centred in the plate and tiles are centred in the 72px bar (11px above and below; the tile wrappers are `flex` so no baseline gap pushes them up).
- **Docker icon (user review):** the Docker app icon is the real Docker whale (`client/public/icons/brands/docker.svg`, Simple Icons path, CC0; Docker blue `#1D63ED`), not the Fluent `package` box, which is now only the archive-file icon. Containers keep the cube glyph. The whale also marks the not-installed state and docker/containerd rows in Task Manager.
- **Tray glyphs** are icon-only (server name in their tooltip); since EX8.11 they live in the top menu bar.

## Verification

- `npx tsc --noEmit` clean for client and server.
- Client 564 tests, server 2010 tests (+1 skipped) passing at EX8.7; after EX8.9,
  client 593 and server 2154 (+1 skipped).
- EX8.9 Playwright on the SysV dev box: all four pages render live data (App history
  totals, 3 SysV start links + container notice, user cards, 5 SysV services); the
  systemd paths are covered by parser and route tests only. No start/stop/enable/
  disable was run against the box.
- Playwright side-by-side: 13 screens × dark/light, Claude Design prototype vs
  localhost at 1440×900 (lock, sign-in, desktop, launcher, quick settings,
  notifications, context menu, Files, Settings, Terminal, System, Activity,
  Server Admin), plus 1024×768 for desktop / launcher / quick settings / Files.
- Known gaps (no data in Fierfly): firewall warning dot in the Server Admin
  sidebar, OS/uptime on its host card, storage usage bars, per-core lines in the
  Performance chart are neutral.

## Not in scope

- The prototype's Browser, Notepad, Calculator and Photos apps.
- Wi-Fi, Bluetooth, volume and brightness controls (no local hardware to drive).
