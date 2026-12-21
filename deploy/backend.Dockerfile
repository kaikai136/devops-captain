FROM docker.m.daocloud.io/library/node:22-bookworm-slim AS desktop-engine
WORKDIR /engine
COPY integrations/fierfly/package*.json ./
COPY integrations/fierfly/server/package.json ./server/package.json
COPY integrations/fierfly/client/package.json ./client/package.json
COPY integrations/fierfly/shared/package.json ./shared/package.json
RUN npm ci --workspace=server --workspace=shared --include-workspace-root --ignore-scripts --no-audit --no-fund
COPY integrations/fierfly/server/ ./server/
COPY integrations/fierfly/shared/ ./shared/
COPY integrations/fierfly/tsconfig.base.json integrations/fierfly/LICENSE ./

FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/library/python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/backend \
    APP_CONFIG_FILE=/etc/devops-tools/app.conf \
    REDIS_CONFIG_FILE=/etc/devops-tools/redis.conf \
    FIERFLY_DATA_DIR=/data/fierfly \
    FIERFLY_TOKEN_FILE=/data/fierfly/api-token
WORKDIR /app/backend
RUN apt-get update \
    && apt-get install -y --no-install-recommends libstdc++6 ca-certificates iputils-ping openssh-client sshpass freetds-bin \
    && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY backend/ ./
COPY --from=desktop-engine /usr/local/bin/node /usr/local/bin/node
COPY --from=desktop-engine /engine /app/integrations/fierfly
COPY deploy/backend-entrypoint.sh /usr/local/bin/backend-entrypoint
RUN sed -i 's/\r$//' /usr/local/bin/backend-entrypoint \
    && chmod +x /usr/local/bin/backend-entrypoint \
    && mkdir -p /data /app/backend/staticfiles
EXPOSE 8000
ENTRYPOINT ["backend-entrypoint"]
CMD ["backend"]
