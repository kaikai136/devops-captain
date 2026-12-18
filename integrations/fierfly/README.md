# Fierfly

运维平台内置主机桌面，代码位于 `integrations/fierfly/`。在主机列表点击「桌面」进入 `/fierfly/?host=<id>`，沿用平台会话和主机凭据，不需要二次认证或手工启动其他服务。

## 开发和构建

在仓库根目录首次安装依赖：

```powershell
npm --prefix frontend ci
npm --prefix integrations/fierfly ci --ignore-scripts
```

按项目原方式启动 Django / Daphne 和平台前端。平台 Vite 在同一端口提供桌面，后端自动管理内置引擎。

```powershell
npm --prefix frontend run dev
npm --prefix frontend run build
```

完整构建包含平台页面和 `frontend/dist/fierfly/` 桌面。配置项使用 `FIERFLY_*`，运行数据默认存放于忽略的 `backend/data/fierfly/`。

## 代码结构

- `client/`：React 桌面、多窗口、文件管理、终端和主机管理应用。
- `server/`：内置 SSH 服务及平台桥接，默认只监听本机回环地址。
- `shared/`：`fierfly-shared` 类型和校验结构。
- `docs/`：上游设计记录，部分独立应用、Electron 和 AI 设计不适用于当前集成。

AI 功能未启用。具体部署、权限及功能边界见[主机桌面文档](../../docs/host-desktop.md)。

## 来源与许可证

基于[上游开源项目](https://github.com/abhee235/headlessos)，固定版本 `88d747c1202d2502d7337069fca5e6564b62c2af`。遵循 MIT 许可证，保留原作者版权及第三方素材许可证。上游文档和来源链接保留原址；本地集成说明见 [CAPTAIN-INTEGRATION.md](CAPTAIN-INTEGRATION.md)。
