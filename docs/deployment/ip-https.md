# DevOps Captain 内网 IP 部署指南

本指南适用于 Docker Compose 单机部署和 Kubernetes 集群部署。Caddy 首次启动时生成本地 CA 和站点证书，同一部署通过不同 IP 访问时共用这张站点证书。证书和 Django 配置均可沿用相同设置，实际 IP 只需在访问时填写。

默认证书的名称是 `localhost`，通过机器 IP 访问时会触发浏览器证书警告。即使客户端信任本地 CA，IP 与证书名称仍然不同。公开受信任的 IP 证书需要覆盖访问的 IP。

## 1. 克隆代码并准备环境

- 在 Linux 或已连接 Linux 容器 Docker 引擎的 WSL 环境执行命令。构建机需要 Git、Docker 和 Python 3。Dockerfile 构建过程会拉取基础镜像，并安装 npm、Python 和系统依赖。
- Docker Compose 路径需要 Docker Compose v2，部署机的 TCP 80 和 443 端口应可用。
- Kubernetes 路径需要 Docker Buildx、可用集群、指向目标集群的 `kubectl`、可从节点拉取的镜像仓库，以及用于应用和 Redis 的持久化存储。

```bash
git clone https://github.com/kaikai136/devops-captain.git
cd devops-captain
git rev-parse --short HEAD
docker version
```

按发布版本部署时，在构建前用 `git checkout <发布标签或提交>` 切换代码。下文命令都在仓库根目录运行。首次安装复制模板，已有部署直接编辑现有配置文件。

## 2. Docker Compose 部署

| 路径 | 用途 |
| --- | --- |
| `deploy/docker-deploy/` | Compose 清单、Caddy 和 Nginx 配置，以及 `https.env.example` 模板 |
| `deploy/app.conf`、`deploy/redis.conf`、`deploy/https.env` | 从模板复制后编辑的运行配置 |
| `deploy/backend.Dockerfile`、`deploy/frontend.Dockerfile` | 镜像构建入口，构建上下文为仓库根目录 |
| `deploy/data/devops_data/`、`deploy/data/redis/` | 应用和 Redis 的持久化数据 |
| `deploy_caddy_data` | 默认 Compose 项目 `deploy` 使用的证书卷 |

已有 Compose 部署可直接按 [切换到新目录](#25-切换到新目录) 操作。

### 2.1 配置 Django 和 HTTPS

首次安装时执行：

```bash
cp deploy/app.conf.example deploy/app.conf
cp deploy/redis.conf.example deploy/redis.conf
cp deploy/docker-deploy/https.env.example deploy/https.env
python3 -c 'import secrets; print(secrets.token_urlsafe(64))'
```

在 `deploy/app.conf` 将 `DJANGO_SECRET_KEY` 替换为生成的随机值，并在升级时保留该值。修改下面的键，其余配置保留模板默认值。

```ini
DJANGO_ALLOWED_HOSTS=*
DJANGO_CSRF_TRUSTED_ORIGINS=
DJANGO_TRUST_PROXY_SSL_HEADER=1
DJANGO_SECURE_SSL_REDIRECT=0
DJANGO_SESSION_COOKIE_SECURE=1
DJANGO_CSRF_COOKIE_SECURE=1
```

前端、API 和 WebSocket 使用相同的 HTTPS 入口。浏览器访问前端和 API 时协议、主机和端口一致，CSRF 可信来源留空即可，Django 仍会执行同源 CSRF 校验。`DJANGO_ALLOWED_HOSTS=*` 允许任意 Host，也会放宽项目当前的 WebSocket Origin 校验，因此请仅对受控内网开放这个入口。

`deploy/https.env` 保持以下值。`localhost` 在这里是证书名称，浏览器仍使用实际机器 IP 访问。

```dotenv
DOMAIN=localhost
ACME_EMAIL=
```

### 2.2 制作镜像并启动

从仓库根目录构建。Compose 使用下列两个镜像标签，`backend` 和 `transfer-worker` 共用后端镜像。前端镜像已经打包网页和 Django 静态文件。

```bash
docker compose version
docker build -f deploy/backend.Dockerfile -t devops-tools-backend:latest .
docker build -f deploy/frontend.Dockerfile -t devops-tools-frontend:latest .
docker image ls devops-tools-backend
docker image ls devops-tools-frontend
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml config --quiet
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml up -d
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml ps
```

启动时后端会执行数据库迁移，随后运行 API。Redis、guacd 和 Worker 随 Compose 启动。等 `backend` 显示 `healthy` 后，如需创建 Django 管理员，执行：

```bash
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml exec backend python manage.py createsuperuser
```

### 2.3 检查访问

把下列示例中的 `192.168.1.100` 换成实际部署机器的 IP。

```bash
curl -fk https://192.168.1.100/api/health/
```

`-k` 跳过证书校验，仅用于这条连通性检查。浏览器直接打开 `https://192.168.1.100/`。浏览器或组织策略必须允许继续访问带证书警告的站点，才能使用这一通用证书模式。

若必须让浏览器通过证书校验，可以让本地 CA 为具体 IP 签发证书，并在客户端信任该 CA。具体步骤见 [内网证书配置](README.md#默认内网ip-自签名证书)。

### 2.4 修改配置和升级

修改已有部署的 `app.conf` 后，重启 API 和 Worker。

```bash
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml restart backend transfer-worker
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml logs --tail=100 backend transfer-worker frontend caddy
```

备份 `deploy/app.conf`、`deploy/redis.conf`、`deploy/data/` 和 Compose 的 `caddy_data` 卷。Caddy 从该卷复用本地 CA，并自动续期站点证书。停止服务使用 `docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml down`，避免加 `-v`，以保留证书卷。

升级时先备份，切换到目标提交，重新执行 2.2 的两条构建命令和 `up -d`。启动后重新检查容器状态和 HTTPS 健康接口。保留原来的 `DJANGO_SECRET_KEY`，避免已有加密凭据无法读取。

### 2.5 切换到新目录

更新代码后，从仓库根目录用新的清单路径启动已有部署。继续使用原有的 `deploy/app.conf`、`deploy/redis.conf`、`deploy/https.env` 和 `deploy/data/`。沿用原有项目名会复用相同的证书卷。默认项目名为 `deploy`，此前使用 `-p` 或 `COMPOSE_PROJECT_NAME` 的部署继续指定原值。

```bash
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml config --quiet
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml up -d
docker compose --env-file deploy/https.env -f deploy/docker-deploy/docker-compose.yaml ps
```

已有公网 ACME 部署需继续加上 `-f deploy/docker-deploy/docker-compose.https.yaml`。切换后按 [检查访问](#23-检查访问) 验证原入口。

## 3. Kubernetes 部署

### 3.1 检查集群并发布镜像

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/hostname,kubernetes.io/arch
kubectl get storageclass
docker buildx version
```

下面以 `registry.example.com/devops` 为例，替换为集群节点可访问且你有推送权限的仓库路径。`linux/amd64` 按实际运行节点的架构调整。用提交号标记两张镜像，便于确认集群运行的版本。

```bash
IMAGE_REPO=registry.example.com/devops
IMAGE_TAG="$(git rev-parse --short HEAD)"
TARGET_PLATFORM=linux/amd64
docker login "${IMAGE_REPO%%/*}"

docker buildx build --platform "$TARGET_PLATFORM" --provenance=false --sbom=false --push \
  -f deploy/backend.Dockerfile -t "$IMAGE_REPO/devops-tools-backend:$IMAGE_TAG" .
docker buildx build --platform "$TARGET_PLATFORM" --provenance=false --sbom=false --push \
  -f deploy/frontend.Dockerfile -t "$IMAGE_REPO/devops-tools-frontend:$IMAGE_TAG" .

printf '%s\n' "$IMAGE_REPO/devops-tools-backend:$IMAGE_TAG" "$IMAGE_REPO/devops-tools-frontend:$IMAGE_TAG"
```

集群还会拉取清单中的 Redis、guacd 和 Caddy 镜像。私有仓库需在 `cockpit` 准备相应的镜像拉取 Secret，并在使用该仓库的 Deployment 的 `spec.template.spec.imagePullSecrets` 中引用它。

### 3.2 准备配置和持久化存储

首次部署复制以下文件，后续升级编辑已经使用的本地副本。

```bash
cp deploy/k8s/app-config.secret.example deploy/k8s/app-config.local.yaml
cp deploy/k8s/pvc.yaml deploy/k8s/pvc.local.yaml
cp deploy/k8s/deployment-app.yaml deploy/k8s/deployment-app.local.yaml
cp deploy/k8s/deployment-web.yaml deploy/k8s/deployment-web.local.yaml
python3 -c 'import secrets; print(secrets.token_urlsafe(64))'
```

按下表修改。`.local.yaml` 文件用于本地部署，尤其要保管好含密钥的 Secret 文件。

| 文件 | 要填写的内容 |
| --- | --- |
| `app-config.local.yaml` | 在 `stringData.app.conf` 内替换 `DJANGO_SECRET_KEY`，并填写下方的 Django 配置。保留 `GUACD_HOST=127.0.0.1` 和 `stringData.redis.conf` 中的 `redis://devops-tools-redis:6379/3`。 |
| `pvc.local.yaml` | 将 `metadata.namespace` 改为 `cockpit`，保留名称 `devops-tools-runtime-pvc`。将 `storageClassName` 改为集群中支持 `ReadWriteMany` 的 StorageClass，按实际需要填写容量。应用和 Redis 都引用此 PVC。已有同名 PVC 时检查它的绑定状态并沿用现有卷。 |
| `deployment-app.local.yaml` | 将 `backend` 和 `transfer-worker` 的 `image` 都替换成 3.1 发布的后端镜像。默认 SQLite 部署保留单副本和 `Recreate` 策略。 |
| `deployment-web.local.yaml` | 将 `frontend` 的 `image` 替换成 3.1 发布的前端镜像。将 `nodeSelector.kubernetes.io/hostname` 改为 3.1 查到的实际节点标签值，Caddy 会在该节点上的 `/data/middleware/devops-tools/caddy` 复用 CA 和证书。 |
| `configmap.yaml` | 保留 `data.HTTPS_HOST: "localhost"`，由 Caddy 自动签发通用证书，无需准备 TLS Secret 或安装 cert-manager。 |

默认数据库文件位于 `/data/db.sqlite3`。使用共享存储时，确认存储支持 SQLite 所需的文件锁，并允许 Pod 写入。若集群管理员已经提供外部 MySQL，可在应用配置中设置 `DATABASE_ENGINE=mysql` 与对应的连接参数。运行文件和 Redis 仍依赖持久化存储。

在 `app-config.local.yaml` 的 `stringData.app.conf: |` 内容内，用与其他配置项相同的缩进替换以下键。

```ini
DJANGO_ALLOWED_HOSTS=*
DJANGO_CSRF_TRUSTED_ORIGINS=
DJANGO_TRUST_PROXY_SSL_HEADER=1
DJANGO_SECURE_SSL_REDIRECT=0
DJANGO_SESSION_COOKIE_SECURE=1
DJANGO_CSRF_COOKIE_SECURE=1
```

### 3.3 创建资源并等待就绪

```bash
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/pvc.local.yaml
kubectl apply -f deploy/k8s/app-config.local.yaml
kubectl apply -f deploy/k8s/configmap.yaml
kubectl apply -f deploy/k8s/service.yaml
kubectl apply -f deploy/k8s/redis.yaml
kubectl apply -f deploy/k8s/deployment-app.local.yaml
kubectl apply -f deploy/k8s/deployment-web.local.yaml

kubectl -n cockpit get pvc,pods,svc -o wide
kubectl -n cockpit rollout status deployment/devops-tools-redis --timeout=5m
kubectl -n cockpit rollout status deployment/devops-tools-app --timeout=5m
kubectl -n cockpit rollout status deployment/devops-tools-web --timeout=5m
```

确认 PVC 为 `Bound`，三个 Deployment 已就绪。如需创建 Django 管理员，执行：

```bash
kubectl -n cockpit exec -it deployment/devops-tools-app -c backend -- python manage.py createsuperuser
```

### 3.4 检查 HTTPS 并开放内网访问

先通过已有的 ClusterIP Service 验证。端口转发运行期间，另开一个终端执行 `curl`。

```bash
kubectl -n cockpit port-forward service/devops-tools-web 8443:443
```

```bash
curl -fk https://localhost:8443/api/health/
```

需要从内网直接用节点 IP 访问时，创建独立的 HTTPS NodePort Service。以下示例使用 `30443`，如已被占用，换成集群 NodePort 范围内的空闲端口。

```bash
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Service
metadata:
  name: devops-tools-web-https
  namespace: cockpit
spec:
  type: NodePort
  selector:
    app: devops-tools-web
  ports:
    - name: https
      port: 443
      targetPort: https
      nodePort: 30443
YAML
kubectl -n cockpit get service devops-tools-web-https
```

从受控内网放行该端口，用 `kubectl get nodes -o wide` 查到客户端可达的节点 IP。浏览器打开 `https://节点IP:30443/`，连通性检查示例为 `curl -fk https://192.168.1.100:30443/api/health/`。登录和接口请求使用相同 IP 与端口，`DJANGO_CSRF_TRUSTED_ORIGINS` 继续留空。`localhost` 证书用于 IP 访问时仍会出现浏览器证书警告。

### 3.5 更新配置和镜像

- 修改 `app-config.local.yaml` 后重新 `apply`，再执行 `kubectl -n cockpit rollout restart deployment/devops-tools-app`。
- 修改 `configmap.yaml` 后重新 `apply`，再执行 `kubectl -n cockpit rollout restart deployment/devops-tools-web`。
- 升级前备份 PVC 数据、应用 Secret 和 Caddy 节点上的证书目录。构建并发布新镜像后，更新两个本地 Deployment 文件中的镜像标签并重新 `apply`，再执行 3.3 的就绪检查和 3.4 的 HTTPS 验证。迁移 web 节点时，先迁移证书目录并更新节点标签值。
- 使用外部 MySQL 时另外备份数据库。镜像回滚不会撤销已经执行的数据库迁移。

## 4. 常见问题

| 现象 | 检查项 |
| --- | --- |
| Compose 网页打不开 | 用 2.2 的 `ps` 检查后端是否健康，按 2.4 查看后端和 Caddy 日志，并确认 TCP 443 可从客户端访问。 |
| Kubernetes Pod 长时间 `Pending` | 执行 `kubectl -n cockpit describe pod <Pod名>` 查看事件。检查 PVC 是否绑定、StorageClass 是否支持所选访问模式，以及 web 节点选择器是否匹配。 |
| Kubernetes `ImagePullBackOff` | 从 Pod 事件核对镜像路径、标签、仓库连通性和拉取 Secret。 |
| Pod 启动后反复重启 | 用 `kubectl -n cockpit logs deployment/devops-tools-app -c backend` 查看配置和迁移日志。需要上一次进程日志时加 `--previous`。 |
| 登录报 403 或会话失效 | 确认从同一个 HTTPS 入口打开页面并请求 API，保留 Secure Cookie，确认 Django 接收到 HTTPS 转发标记。浏览器仍提示证书错误时，先确认它允许访问该站点。 |
