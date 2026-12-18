# 部署

沿用 fileHub 的部署模式：前后端独立镜像、显式配置文件和独立数据目录。Django 静态资源在构建 frontend 镜像时收集并打包进 Nginx 镜像；Kubernetes 拆分 app/web Deployment。以下命令在仓库根目录执行，要求 Docker Compose v2；HTTPS 覆盖配置使用 Compose v2.24+ 的 `!reset` 合并标签。Windows 请在 WSL/Linux 容器环境运行。

## 目录

```text
deploy/
├── app.conf.example          # Django 配置样例
├── redis.conf.example        # API/Worker 共用 Redis 配置样例
├── backend.Dockerfile        # API 和 Worker 共用镜像
├── backend-entrypoint.sh     # 校验配置、迁移、收集静态文件和启动
├── frontend.Dockerfile       # Vue 和 Django 静态文件构建 + Nginx
├── nginx.conf                # Compose 的代理配置
├── docker-compose.yaml       # 默认 Caddy 内网自签名 HTTPS
├── docker-compose.https.yaml # 可选：切换为公网 ACME 证书
├── Caddyfile.internal        # 内网/IP 本地 CA 与反向代理配置
├── Caddyfile                 # 公网 ACME 域名与反向代理配置
├── https.env.example         # 访问 IP/域名和可选 ACME 联系邮箱
└── k8s/                      # app/web、Redis、Service 和可选 Ingress
    ├── install-cert-manager.sh
    ├── 04-project-ingress.acme.yaml
    └── 05-letsencrypt-issuer.yaml
```

本机 `app.conf`、`redis.conf` 和 `data/` 已被 Git/Docker 构建上下文忽略。不要把真实凭据填写到样例中。

## Docker Compose

复制配置：

```bash
cp deploy/app.conf.example deploy/app.conf
cp deploy/redis.conf.example deploy/redis.conf
cp deploy/https.env.example deploy/https.env
python -c 'import secrets; print(secrets.token_urlsafe(64))'
```

将生成的值填入 `deploy/app.conf` 的 `DJANGO_SECRET_KEY`，该密钥必须保持稳定并备份。配置仍使用项目原生的 `KEY=VALUE` 格式，不使用 fileHub 的 YAML 配置解析器。

内网部署直接保留 `DOMAIN=localhost`，Caddy 自动生成一张证书供本部署的多个 IP 共用。应用层仍需放行访问地址。例如在 `deploy/app.conf` 设置 `DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,192.168.1.100` 和 `DJANGO_CSRF_TRUSTED_ORIGINS=https://192.168.1.100`。多个地址用逗号分隔。

### 常用 Django 配置

配置已集中在 `app.conf.example`，按用途分组。普通配置的优先级为配置文件、环境变量、代码默认值；布尔值用 `0/1`，列表用逗号分隔。Redis 文件路径在容器中由 `REDIS_CONFIG_FILE` 环境变量优先指定。

| 场景 | 对应配置 |
| --- | --- |
| 域名变更、400/CSRF 来源错误 | `DJANGO_ALLOWED_HOSTS`、`DJANGO_CSRF_TRUSTED_ORIGINS` |
| HTTPS 代理识别、重定向循环 | `DJANGO_TRUST_PROXY_SSL_HEADER`、`DJANGO_SECURE_SSL_REDIRECT` |
| 跨域登录、Cookie 丢失 | `DJANGO_CORS_ALLOWED_ORIGINS`、`DJANGO_CORS_ALLOW_CREDENTIALS`、Session/CSRF Cookie 的 Secure、SameSite 和 Domain |
| 会话有效期 | `DJANGO_SESSION_COOKIE_AGE`（秒）、`DJANGO_SESSION_EXPIRE_AT_BROWSER_CLOSE` |
| 上传数据过大、字段/文件过多 | `DATA_UPLOAD_MAX_MEMORY_SIZE`、`DATA_UPLOAD_MAX_NUMBER_FIELDS`、`DATA_UPLOAD_MAX_NUMBER_FILES` |
| 上传占用内存、临时目录 | `FILE_UPLOAD_MAX_MEMORY_SIZE`、`FILE_UPLOAD_TEMP_DIR` |
| 数据库锁等待、连接超时 | `DATABASE_SQLITE_TIMEOUT`、`DATABASE_CONNECT_TIMEOUT`（秒） |
| 静态资源、媒体及任务文件路径 | `DJANGO_STATIC_*`、`DJANGO_MEDIA_*`、`DATABASE_TRANSFER_DIR` |
| 语言、时区 | `DJANGO_LANGUAGE_CODE`、`TZ`、`DJANGO_USE_TZ` |

可信 HTTPS 代理后可启用 `DJANGO_TRUST_PROXY_SSL_HEADER=1` 和 Session/CSRF Secure Cookie；仅在代理覆盖该请求头时信任它。HSTS 默认关闭，确认 HTTPS 正常后再配置。ASGI 默认保持 `DATABASE_CONN_MAX_AGE=0`。上传文件内存阈值表示何时写入临时文件，并非上传文件总大小上限；数据库导入大小通过 `DATABASE_TRANSFER_MAX_UPLOAD_BYTES` 控制，也要同步入口代理的限制。静态或媒体 URL 修改时同步 Nginx 路由。

`DATABASE_TRANSFER_DIR` 已配置到 API/Worker 共用的 `/data/database-transfer`。已有私有配置需要补上该键。Kubernetes 的 Secret 样例包含同一组配置，按其环境保留网关和站点差异。

- 域名/IP：修改 `DJANGO_ALLOWED_HOSTS`，多个值逗号分隔；修改 `DJANGO_CSRF_TRUSTED_ORIGINS` 为实际完整来源，例如 `https://ops.example.com`。
- 数据库：默认 SQLite `/data/db.sqlite3`；MySQL 设 `DATABASE_ENGINE=mysql` 并填写 `DATABASE_*`，MySQL 为外部服务。
- Redis：默认 `redis://redis:6379/3`，API 与 Worker 挂载同一个 `redis.conf`。
- RDP：Compose 使用 `GUACD_HOST=guacd`。

构建并启动，与 fileHub 一样，Compose 只负责运行镜像：

```bash
docker build -f deploy/backend.Dockerfile -t devops-tools-backend:latest .
docker build -f deploy/frontend.Dockerfile -t devops-tools-frontend:latest .
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml up -d
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml ps
# 首次部署尚未信任本地 CA 时，仅用于连通性检查
curl -fk https://你的内网IP/api/health/
```

入口为配置的 `https://内网IP或域名`（默认 `https://localhost`）；Caddy 暴露 80/443，并将 HTTP 跳转到 HTTPS，frontend 不再发布 8088。站点证书和本地 CA 首次启动时自动生成，之后自动续期。frontend 镜像构建时运行 Django `collectstatic`，并将产物放入 Nginx 镜像的 `/srv/devops-static`，由 Nginx 提供 `/static/`。backend 启动时也会收集静态文件供 WhiteNoise 使用，然后运行 Daphne。更新后端 Admin 或其他 Django 静态资源时，需重新构建并部署 frontend 镜像。Worker 等待 backend 健康后启动，不重复执行迁移。Redis 开启 AOF；Redis 和 guacd 不对宿主机暴露端口。

| 宿主机目录 | 容器路径 | 内容 |
| --- | --- | --- |
| `deploy/data/devops_data/` | `/data` | SQLite、媒体、录像、数据库资产文件 |
| `deploy/data/redis/` | Redis `/data` | AOF 和持久化数据 |
| 命名卷 `caddy_data` | Caddy `/data` | 本地 CA、私钥和站点证书，需备份 |
| 命名卷 `caddy_config` | Caddy `/config` | Caddy 运行配置 |

创建管理员、检查日志和停止服务：

```bash
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml exec backend python manage.py createsuperuser
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml logs --tail=100 backend transfer-worker frontend caddy
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml down
```

应用配置修改后用 `docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml restart backend transfer-worker` 重启；`DOMAIN` 变更后执行同样前缀的 `up -d` 重建 Caddy。Nginx 代理 API、admin、媒体和 WebSocket，提供静态文件；允许大文件上传。新配置默认启用代理 SSL 信任和 Secure Cookie，已有部署的私有 `app.conf` 也需将 `DJANGO_TRUST_PROXY_SSL_HEADER`、`DJANGO_SESSION_COOKIE_SECURE`、`DJANGO_CSRF_COOKIE_SECURE` 设置为 `1`，并更新允许的主机及 HTTPS 来源。`DJANGO_SECURE_SSL_REDIRECT` 保持 `0`，由入口执行跳转，避免影响内部 HTTP 健康检查。

### 默认内网/IP 自签名证书

默认由 Caddy 的本地 CA 签发证书，不依赖公网、DNS 验证或外部证书服务。本地根 CA 为自签名证书，各站点证书由它签发；CA、私钥及证书保存在 `caddy_data` 卷，重启复用并自动续期。不得执行 `down -v` 删除证书卷，否则客户端需要重新信任新的根 CA。

浏览器首次访问会提示不受信任。导出**根证书**并导入访问端系统/浏览器的受信任根证书库（不要导出或分发私钥）：

```bash
docker compose --env-file deploy/https.env -f deploy/docker-compose.yaml cp \
  caddy:/data/caddy/pki/authorities/local/root.crt ./devops-root.crt
curl --cacert ./devops-root.crt https://localhost/api/health/  # 默认配置，在部署机执行
```

默认通过 IP 访问时，浏览器会报告证书名称不匹配，即使已信任根证书。需要严格校验时，将 `DOMAIN` 设置为实际访问的单个 IP，再执行 `up -d` 并信任该部署的根证书。

### 可选公网 ACME 证书（Docker Compose）

公网域名可通过覆盖配置切换到自动申请、续期的受信任证书，继续使用同一组 Caddy 持久化卷。

启用前确认：

1. 域名的 A/AAAA 记录指向 Docker 主机；如果配置了 AAAA，IPv6 也必须能访问该主机。
2. 公网入站 TCP 80、TCP 443 可达，UDP 443 可选（HTTP/3）；主机上没有其他服务占用 80/443。
3. 使用真实域名和可接收通知的邮箱。不要对 `localhost`、内网 IP 或尚未解析到本机的域名申请公网证书。

复制并编辑证书配置：

```bash
# 编辑已有 deploy/https.env：DOMAIN 改为真实公网域名，ACME_EMAIL 填联系邮箱
```

在 `deploy/app.conf` 中同时设置 `DJANGO_ALLOWED_HOSTS` 包含该域名、`DJANGO_CSRF_TRUSTED_ORIGINS=https://你的域名`、`DJANGO_TRUST_PROXY_SSL_HEADER=1`、`DJANGO_SESSION_COOKIE_SECURE=1` 和 `DJANGO_CSRF_COOKIE_SECURE=1`。只有在可信的 Caddy 入口覆盖并传递 `X-Forwarded-Proto` 时才启用代理 SSL 信任。

使用公网 HTTPS 覆盖配置启动（将内部 CA 配置切换为 ACME 配置，仍只通过 Caddy 暴露 80/443）：

```bash
docker compose --env-file deploy/https.env \
  -f deploy/docker-compose.yaml -f deploy/docker-compose.https.yaml up -d
docker compose --env-file deploy/https.env \
  -f deploy/docker-compose.yaml -f deploy/docker-compose.https.yaml logs -f caddy
```

Caddy 会自动处理 HTTP 到 HTTPS 的跳转、证书签发和续期，无需单独运行 Certbot。不要删除 `caddy_data` 卷，否则会丢失 ACME 账户和已签发证书；域名或邮箱变更后重新执行 `up -d` 即可。若要切回内网自签名模式，只使用基础 `docker-compose.yaml`（保留 `--env-file deploy/https.env`）执行 `up -d`。

## 发布镜像

与 fileHub 使用相同的发布脚本参数，镜像名为 `devops-tools-backend`、`devops-tools-frontend`，默认仓库 `registry.cn-beijing.aliyuncs.com/kaikai136`：

```bash
docker login registry.cn-beijing.aliyuncs.com
sh publish-images.sh v1.0.0 --dry-run
sh publish-images.sh v1.0.0 --keep-images
```

发布脚本需要 Docker Buildx，构建时使用 `--provenance=false --sbom=false --load`，避免阿里云仓库拒绝 OCI 证明清单并报 `unknown manifest class for application/vnd.oci.empty.v1+json`。遇到该错误需要重新构建镜像，仅重试 `docker push` 不会移除已有证明。可先用 `sh publish-images.sh v5.0.1 --dry-run` 检查命令，再用 `sh publish-images.sh v5.0.1 --keep-images` 重新构建并发布。

默认发布后删除本地对应标签，`--keep-images` 保留。使用发布镜像部署 Compose 时，把两个服务和 Worker 的 `image` 改成相同版本的完整仓库地址，再执行 `pull` 和 `up -d`。

## Kubernetes

采用 fileHub 的独立 app/web Deployment 与 hostPath 挂载方式。app Pod 包含 API、Worker 和 guacd；web Pod 包含 Nginx 和 Caddy，通过 Service 访问 API；Redis 独立 Deployment，开启 AOF。Caddy 默认使用本地 CA，为内网 IP/域名自动签发并续期证书，无需安装 cert-manager。

部署前修改：

1. `deployment-app.yaml`、`deployment-web.yaml` 的 `REPLACE_WITH_NODE_NAME` 必须填写同一个节点的 `kubernetes.io/hostname` 标签值，以共享静态文件。`redis.yaml` 的 `REPLACE_WITH_REDIS_NODE_NAME` 单独指定 Redis 固定节点，可以与 app/web 不同。Redis 通过 ClusterIP Service 访问，应用连接地址不需要改为节点 IP。hostPath 数据属于指定节点，切换节点前必须迁移数据。
2. 所有前后端镜像改成已发布的固定版本。应用保持单副本和 Recreate，避免 SQLite 多实例写入。
3. 复制 `app-config.secret.example` 为 `app-config.local.yaml`，按环境修改域名和数据库配置。样例内置仅用于首次启动的演示密钥，生产环境必须替换为稳定的随机密钥；已有加密凭据时必须沿用原密钥。Kubernetes 使用 `GUACD_HOST=127.0.0.1`。私有文件已忽略，不提交。
4. 默认保留 `HTTPS_HOST=localhost` 自动生成通用证书。需要名称校验时将其改为实际访问的 IP 或域名。同时修改私有 `app.conf` 的 `DJANGO_ALLOWED_HOSTS`、`DJANGO_CSRF_TRUSTED_ORIGINS`，非标准 HTTPS 端口必须写入来源。新模板默认启用 Secure Cookie；已有部署需同步启用。web 的节点选择器必须固定到保存本地 CA 的节点。

```bash
cp deploy/k8s/app-config.secret.example deploy/k8s/app-config.local.yaml
# 编辑上述配置与 Deployment 后执行
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/app-config.local.yaml
kubectl apply -f deploy/k8s/configmap.yaml
kubectl apply -f deploy/k8s/service.yaml
kubectl apply -f deploy/k8s/redis.yaml
kubectl apply -f deploy/k8s/deployment-app.yaml
kubectl apply -f deploy/k8s/deployment-web.yaml
kubectl -n cockpit rollout status deployment/devops-tools-app
kubectl -n cockpit rollout status deployment/devops-tools-web
kubectl -n cockpit port-forward service/devops-tools-web 8443:443
```

保留默认访问名称时，可通过 `https://localhost:8443` 访问。Service 默认 ClusterIP，提供 `443`（Caddy 内网 HTTPS）和 `80`（Nginx，保留给终止 TLS 的 Ingress）。内网远程访问可将 web Service 改为 NodePort/LoadBalancer 并暴露 `443`；使用 NodePort 时通过 `https://节点IP:实际nodePort` 访问，将带端口的 HTTPS 地址加入 Django 可信来源。Kubernetes 的内部 HTTP 入口不做跳转，避免与既有 Ingress TLS 终止配置形成重定向循环；客户端应使用 HTTPS 端口。

数据目录为节点上的 `/data/middleware/devops-tools/{data,static,redis}`，web 的 CA 和证书额外保存在 `/data/middleware/devops-tools/caddy`，必须一起备份。重建 Pod 会复用证书；换节点前必须迁移该目录。项目的 Kubernetes 资源使用 `cockpit` namespace。

导出根证书，导入访问端系统/浏览器的受信任根证书库后验证（只导出证书，不分发私钥）：

```bash
kubectl -n cockpit cp -c caddy \
  "$(kubectl -n cockpit get pod -l app=devops-tools-web -o jsonpath='{.items[0].metadata.name}'):/data/caddy/pki/authorities/local/root.crt" \
  ./devops-root.crt
curl --cacert ./devops-root.crt https://localhost:8443/api/health/
```

修改 `HTTPS_HOST` 或 Caddy/Nginx 配置后重新 apply ConfigMap，再执行 `kubectl -n cockpit rollout restart deployment/devops-tools-web`；修改私有 Secret 后重启 `devops-tools-app`。ConfigMap 子路径挂载和环境变量不会在运行中的容器自动刷新。

如果需要通过公网 Ingress 使用受信任证书，可选择以下两种方式：

**自动签发与续期（推荐）**：集群需要已有 Nginx Ingress Controller，公网域名解析到 Ingress 入口，HTTP 80 可从公网访问。首次由有集群安装权限的管理员安装 cert-manager（默认使用当前稳定版 v1.21.3，可通过 `CERT_MANAGER_VERSION` 覆盖）：

```bash
sh deploy/k8s/install-cert-manager.sh
```

编辑 `05-letsencrypt-issuer.yaml` 的邮箱，以及 `04-project-ingress.acme.yaml` 的域名，然后依次应用：

```bash
kubectl apply -f deploy/k8s/05-letsencrypt-issuer.yaml
kubectl apply -f deploy/k8s/04-project-ingress.acme.yaml
kubectl -n cockpit get issuer,certificate,certificaterequest,order,challenge
```

cert-manager 会将签发结果写入 Ingress 引用的 `devops-tools-tls` Secret，并自动续期。排查时先检查 `Certificate`、`Order` 和 `Challenge` 状态；HTTP-01 验证要求公网能访问 80 端口，且 Issuer 的 `ingressClassName` 与集群实际 IngressClass 一致。

**手动证书**：不安装 cert-manager 时，使用 `04-project-ingress.yaml`，把域名和 Secret 名改成实际值，并提前在 `cockpit` namespace 创建对应的 Kubernetes TLS Secret。自动签发和手动证书两种 Ingress 模板不要同时应用（它们使用相同的 Ingress 名称）。更新 Secret/ConfigMap 后重启 app/web Deployment。

模板默认启用 HTTPS 和 Secure Cookie。若主动改为 HTTP NodePort 测试，需将 `DJANGO_SESSION_COOKIE_SECURE` 和 `DJANGO_CSRF_COOKIE_SECURE` 都改为 `0`，否则浏览器无法回传 Session Cookie，滑块挑战可能提示“滑块验证已过期”。修改已有部署的私有 Secret 配置后，重新 apply 并执行 `kubectl -n cockpit rollout restart deployment/devops-tools-app`，待启动完成后清除站点 Cookie 并刷新页面重试。`DJANGO_CSRF_TRUSTED_ORIGINS` 也应填写实际来源（包含协议和非默认端口）。

## 备份与升级

部署配置的 HTTPS 回归测试需要 Python、PyYAML 和 Caddy 2；它使用临时目录和本机随机端口，验证 IP/域名证书、NAT 后无 SNI 的 IP 握手、代理协议头、HTTP 跳转及重启后的根 CA 复用，不修改系统信任库：

```bash
python -m pip install PyYAML
# caddy 不在 PATH 时，设置 CADDY_BIN=/path/to/caddy
python -m unittest discover -s deploy/tests -v
```

停止 API、Worker 和 Redis 后备份运行配置及全部数据目录；外部 MySQL 单独备份。更新镜像后重新启动，backend 会执行迁移。回滚代码不会回滚数据库，恢复时需要匹配的数据库、文件和配置备份。

本次重建不自动迁移旧部署数据。若已有数据，先停止旧实例，将旧数据库复制到新的 `/data/db.sqlite3` 对应宿主机路径，媒体、录像及资产文件按配置迁移；将原密钥写入新 `DJANGO_SECRET_KEY`。核对后再启动，避免使用新密钥解密旧数据。
