# Fierfly 主机桌面

主机管理操作栏的「桌面」直接进入 `/fierfly/?host=<id>`；旧 `/host-desktop.html` 入口继续兼容。Fierfly 桌面基于[上游项目](https://github.com/abhee235/headlessos)的 React 实现，旧 GMSSH 风格桌面组件、专用接口和脚本已移除。上游 MIT 版权声明保留在 `integrations/fierfly/LICENSE`。

## 功能

- 多窗口桌面：拖动、缩放、吸附、最小化、最大化、Dock、启动菜单、快捷键和不同主机之间的会话切换。
- 文件管理：目录和文件操作、上传下载、编辑、搜索、回收站及恢复。
- SSH 终端、容器终端、容器文件；Docker 容器、镜像、网络、卷管理。
- 系统概览、资源监控、任务管理器、systemd 服务。
- 主机管理：网络、防火墙、用户安全、软件包、计划任务、日志、存储及 Web 服务。
- 桌面外观、壁纸和窗口状态保存。AI 模型、Agent、动态生成应用入口未启用。

Linux 主机使用现有资产中的 SSH 地址和账号，不需要在目标主机安装桌面环境。远端功能受目标系统、已安装工具和 SSH 用户权限约束。Windows 主机仍进入平台原有 RDP 页面。

## 登录和数据

桌面沿用平台登录、锁屏和 `hosts.terminal` 权限。Django 转发 HTTP/WebSocket，Node 只接受内部密钥。浏览器不接收 SSH 密码、私钥或内部密钥。每个用户的主机连接、窗口状态和自定义壁纸隔离。

HTTP 修改操作写入平台操作日志。Fierfly 终端使用上游 SSH 通道，**尚未接入平台原终端的录像回放和逐条命令审计**；需要这些能力时仍使用主机管理中的原终端入口。

## 本地开发

桌面代码已合入项目的开发和部署流程。使用平台现有登录会话和已保存的主机账号，不再显示独立的登录或主机选择页。会话失效或平台锁定时，仍按平台规则返回登录/解锁。

首次安装项目依赖（需要 Node.js 22+）：

```powershell
npm --prefix frontend ci
npm --prefix integrations/fierfly ci --ignore-scripts
```

然后按原方式启动 Django / Daphne 和平台前端：

```powershell
# backend/ 下，使用已安装后端依赖的 Python 环境
python -m daphne -b 0.0.0.0 -p 8001 ops_tool.asgi:application
# 仓库根目录下
npm --prefix frontend run dev
```

从平台主机列表直接点击「桌面」。开发环境由同一个平台 Vite 进程提供 React 桌面，不再运行 3000 端口服务。Django / Daphne 启动时在后台预热内置引擎，不阻塞平台启动；预热失败或引擎异常退出时，后续已授权的桌面请求会重试启动。预热不建立 SSH 连接，主机连接仍需通过平台授权，后端退出时子进程退出。不需要手动执行 `captain:start` 或 `dev:client`。

桌面引擎只监听后端本机回环地址，浏览器只访问平台地址。自动生成的内部令牌、状态、日志保存在忽略的 `backend/data/fierfly/`；浏览器不接收该令牌或 SSH 凭据。`FIERFLY_AUTOSTART` 默认开启。

## 构建和部署

```powershell
npm --prefix frontend run build
```

完整产物位于 `frontend/dist/`，其中 `fierfly/` 是新桌面。手工部署需发布完整前端目录、后端代码，以及 `integrations/fierfly` 引擎代码和依赖；后端机器需 Node.js 22+，仍只启动原 Django / Daphne。无需新增数据库迁移。

Docker 后端镜像已包含 Node 和桌面引擎。Compose 与 Kubernetes 已移除单独的 Fierfly 服务/sidecar，继续发布原前后端镜像即可：

```powershell
docker build -f deploy/backend.Dockerfile -t devops-tools-backend:latest .
docker build -f deploy/frontend.Dockerfile -t devops-tools-frontend:latest .
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml up -d
```

Kubernetes 按原方式更新前后端镜像标签即可。无需创建桌面专用 Service，也不需要发布 3002 端口。若旧配置曾指定 `FIERFLY_URL=http://fierfly:3002`，应删除该覆盖或改为默认 `http://127.0.0.1:3002`。

验证结果和迁移边界见 [迁移记录](fierfly-migration.md)。
