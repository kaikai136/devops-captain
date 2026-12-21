FROM docker.m.daocloud.io/library/node:22-alpine AS frontend-build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build:platform

FROM docker.m.daocloud.io/library/node:22-alpine AS fierfly-build
WORKDIR /src
COPY integrations/fierfly/package*.json ./
COPY integrations/fierfly/client/package.json ./client/package.json
COPY integrations/fierfly/server/package.json ./server/package.json
COPY integrations/fierfly/shared/package.json ./shared/package.json
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY integrations/fierfly/ ./
RUN npm run captain:build

FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/library/python:3.12-slim AS django-static-build
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/backend \
    APP_CONFIG_FILE=/tmp/static-build/app.conf \
    DJANGO_STATIC_ROOT=/app/backend/staticfiles \
    DJANGO_DEBUG=0
WORKDIR /app/backend
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY backend/ ./
RUN DJANGO_SECRET_KEY=static-build-only-secret-key python manage.py collectstatic --noinput

FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/nginx:1.27-alpine
COPY --from=frontend-build /src/dist /usr/share/nginx/html
COPY --from=fierfly-build /src/client/dist /usr/share/nginx/html/fierfly
COPY --from=django-static-build /app/backend/staticfiles /srv/devops-static
EXPOSE 80
