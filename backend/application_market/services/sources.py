from __future__ import annotations

import hashlib
import json
import re
import urllib.request
from http.client import HTTPException
from urllib.parse import urljoin, urlparse

from django.db import transaction
from django.utils import timezone

from application_market.models import ApplicationDefinition, ApplicationSource

DISALLOWED_KEYS = {"script", "command", "shell", "installScript", "uninstallScript", "function", "exec", "args"}
SAFE_APP_ID_RE = re.compile(r"^[a-z0-9][a-z0-9._-]{1,118}[a-z0-9]$")
SAFE_CATEGORY_RE = re.compile(r"^[a-z0-9][a-z0-9._-]{0,78}[a-z0-9]$")
MAX_REMOTE_BYTES = 512_000


def reject_disallowed_keys(value) -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            if key in DISALLOWED_KEYS:
                raise ValueError(f"Remote app contains disallowed field: {key}")
            reject_disallowed_keys(item)
    elif isinstance(value, list):
        for item in value:
            reject_disallowed_keys(item)


def require_text(value, field: str, max_length: int) -> str:
    text = str(value or "").strip()
    if not text:
        raise ValueError(f"Missing application field: {field}")
    return text[:max_length]


def normalize_config_schema(value) -> list[dict]:
    if not isinstance(value, list):
        return []
    normalized = []
    for item in value:
        if not isinstance(item, dict):
            continue
        key = str(item.get("key", "")).strip()
        if not re.match(r"^[A-Za-z][A-Za-z0-9_]{0,63}$", key):
            raise ValueError("Invalid config field key")
        field_type = str(item.get("type", "text")).strip()
        if field_type not in {"text", "number", "password", "select", "boolean"}:
            raise ValueError("Invalid config field type")
        normalized.append(
            {
                "key": key,
                "label": str(item.get("label") or key)[:80],
                "type": field_type,
                "required": bool(item.get("required", False)),
                "default": item.get("default"),
                "min": item.get("min"),
                "max": item.get("max"),
                "options": item.get("options") if isinstance(item.get("options"), list) else [],
            }
        )
    return normalized


def normalize_app_definition(raw: dict, *, source: str) -> dict:
    if not isinstance(raw, dict):
        raise ValueError("Application definition must be an object")
    reject_disallowed_keys(raw)
    app_id = require_text(raw.get("appId") or raw.get("id"), "appId", 120).lower()
    category = require_text(raw.get("category"), "category", 80).lower()
    if not SAFE_APP_ID_RE.match(app_id):
        raise ValueError("Invalid application id")
    if not SAFE_CATEGORY_RE.match(category):
        raise ValueError("Invalid application category")
    install_mode = str(raw.get("installMode") or raw.get("install_mode") or "compose").strip()
    if install_mode != "compose":
        raise ValueError("Only compose applications are supported")
    requirements = raw.get("requirements") if isinstance(raw.get("requirements"), dict) else {}
    manifest = raw.get("manifest") if isinstance(raw.get("manifest"), dict) else {}
    if not isinstance(manifest.get("compose", {}), dict):
        raise ValueError("Invalid compose manifest")
    capabilities = raw.get("capabilities") if isinstance(raw.get("capabilities"), list) else ["install"]
    capabilities = [str(item) for item in capabilities if str(item) in {"install", "update", "uninstall", "start", "stop", "restart"}]
    return {
        "appId": app_id,
        "name": require_text(raw.get("name"), "name", 160),
        "category": category,
        "description": str(raw.get("description") or "")[:1000],
        "icon": str(raw.get("icon") or "")[:200],
        "version": str(raw.get("version") or "1.0.0")[:80],
        "source": source,
        "installMode": install_mode,
        "requirements": requirements,
        "configSchema": normalize_config_schema(raw.get("configSchema") or raw.get("config_schema") or []),
        "manifest": manifest,
        "capabilities": capabilities or ["install"],
    }


def normalize_remote_catalog(payload) -> list[dict]:
    items = payload.get("apps") if isinstance(payload, dict) else payload
    if not isinstance(items, list):
        raise ValueError("Remote catalog must be a list or an object with apps")
    seen = set()
    normalized = []
    for item in items:
        app = normalize_app_definition(item, source="remote")
        if app["appId"] in seen:
            raise ValueError("Duplicate application id in remote catalog")
        seen.add(app["appId"])
        normalized.append(app)
    return normalized


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch_remote_json(url: str, *, linked=False):
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only HTTP/HTTPS remote sources are supported")
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    opener = urllib.request.build_opener(NoRedirect()).open if linked else urllib.request.urlopen
    with opener(request, timeout=10) as response:
        data = response.read(MAX_REMOTE_BYTES + 1)
    if len(data) > MAX_REMOTE_BYTES:
        raise ValueError("Remote catalog is too large")
    return json.loads(data.decode("utf-8"))


def linked_url(base: str, path: str) -> str:
    if not isinstance(path, str) or not re.fullmatch(r"[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.-]+)*", path):
        raise ValueError("Invalid relative source path")
    if ".." in path.split("/"):
        raise ValueError("Invalid relative source path")
    return urljoin(base, path)


def static_catalog(url: str, root: dict) -> dict:
    source_id = require_text(root.get("sourceId"), "sourceId", 100)
    if not isinstance(root.get("revision"), str) or not root["revision"].strip():
        raise ValueError("Missing source revision")
    index_url = linked_url(url, root["index"])
    index = fetch_remote_json(index_url, linked=True)
    if not isinstance(index, dict) or root.get("schemaVersion") != 1 or any(
        index.get(key) != root.get(key) for key in ("schemaVersion", "sourceId", "revision")
    ):
        raise ValueError("Source index identity or revision mismatch")
    items = index.get("catalog")
    if not isinstance(items, list) or len(items) != index.get("appCount") or len(items) != root.get("appCount"):
        raise ValueError("Invalid source catalog size")
    apps = {}
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Invalid source entry")
        key = require_text(item.get("key"), "key", 120)
        app_id = f"{source_id}.{key}".lower()
        categories = item.get("categories")
        if item.get("id") != f"{source_id}/{key}" or app_id in apps or not SAFE_APP_ID_RE.fullmatch(app_id):
            raise ValueError("Invalid or duplicate source entry id")
        if not isinstance(categories, list) or not categories:
            raise ValueError("Invalid source categories")
        app = normalize_app_definition({
            "appId": app_id,
            "name": item.get("name"),
            "description": item.get("summary"),
            "category": categories[0],
        }, source=source_id)
        preferred = item.get("latestVersion")
        if preferred is not None and not isinstance(preferred, str):
            raise ValueError("Invalid preferred version")
        app.update(installMode="reference", capabilities=[], version=preferred)
        apps[app_id] = {"app": app, "id": item["id"], "url": linked_url(index_url, item.get("manifest"))}
    return {"staticApps": apps, "revision": index.get("revision")}


def static_versions(entry: dict) -> list[dict]:
    detail = fetch_remote_json(entry["url"], linked=True)
    if not isinstance(detail, dict) or detail.get("schemaVersion") != 1 or detail.get("id") != entry["id"] or (
        detail.get("sourceId") != entry["app"]["source"] or not isinstance(detail.get("versions"), list)
    ):
        raise ValueError("Invalid source manifest")
    versions = []
    for item in detail["versions"]:
        if not isinstance(item, dict) or not isinstance(item.get("version"), str):
            raise ValueError("Invalid source version")
        architectures = item.get("architectures")
        if not isinstance(architectures, list) or any(
            not isinstance(arch, str) or not arch.strip() for arch in architectures
        ):
            raise ValueError("Invalid source architectures")
        versions.append({
            "version": require_text(item.get("version"), "version", 80),
            "architectures": architectures,
        })
    return versions


def checksum_definition(app: dict) -> str:
    encoded = json.dumps(app, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def cached_definitions(source: ApplicationSource):
    if not isinstance(source.cached_payload, list) or source.name == "builtin":
        return ApplicationDefinition.objects.none()
    ids = [item.get("appId") for item in source.cached_payload if isinstance(item, dict)]
    return ApplicationDefinition.objects.filter(source=source.name, app_id__in=ids)


def sync_remote_source(source: ApplicationSource) -> dict:
    try:
        if not source.url:
            raise ValueError("Remote source URL is required")
        payload = fetch_remote_json(source.url)
        if isinstance(payload, dict) and "index" in payload and "sourceId" in payload:
            cache = static_catalog(source.url, payload)
        else:
            cache = normalize_remote_catalog(payload)
        changes = {"cached_payload": cache, "last_error": "", "last_synced_at": timezone.now()}
    except (OSError, HTTPException, ValueError) as error:
        changes = {"last_error": str(error) or "应用源同步失败"}

    # Only publish the response if the source still matches the request.
    with transaction.atomic():
        current = ApplicationSource.objects.filter(pk=source.pk, updated_at=source.updated_at)
        if not current.update(**changes, updated_at=timezone.now()):
            return {"synced": 0, "source": source.name, "error": "应用源已变更，请重新同步"}
        count = 0
        if "cached_payload" in changes:
            cache = changes["cached_payload"]
            count = len(cache["staticApps"]) if isinstance(cache, dict) else len(cache)
            apps = cache if isinstance(cache, list) else []
            cached_definitions(source).exclude(app_id__in=[app["appId"] for app in apps]).delete()
            upsert_remote_definitions(apps, source_name=source.name)
        source.refresh_from_db()
    return {"synced": count, "source": source.name, "error": changes["last_error"]}


def sync_enabled_remote_sources() -> list[dict]:
    return [sync_remote_source(source) for source in ApplicationSource.objects.filter(enabled=True, source_type=ApplicationSource.SOURCE_REMOTE)]


def upsert_remote_definitions(apps: list[dict], *, source_name: str) -> None:
    for app in apps:
        ApplicationDefinition.objects.update_or_create(
            source=source_name,
            app_id=app["appId"],
            defaults={
                "name": app["name"],
                "category": app["category"],
                "description": app["description"],
                "icon": app["icon"],
                "version": app["version"],
                "install_mode": app["installMode"],
                "requirements": app["requirements"],
                "config_schema": app["configSchema"],
                "manifest": app["manifest"],
                "capabilities": app["capabilities"],
                "checksum": checksum_definition(app),
                "enabled": True,
            },
        )
