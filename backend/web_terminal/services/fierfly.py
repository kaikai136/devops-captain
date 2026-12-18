"""Fierfly bridge: the browser never receives SSH credentials or the service key."""
import json
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler

from django.conf import settings
from host_management.models import ManagedHost


class BridgeUnavailable(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def bridge_headers(user_id):
    token = settings.FIERFLY_TOKEN
    if not token:
        try:
            token = Path(settings.FIERFLY_TOKEN_FILE).read_text(encoding='utf-8').strip()
        except OSError as exc:
            raise BridgeUnavailable('内置桌面引擎尚未就绪，请重试') from exc
    if len(token) < 32:
        raise BridgeUnavailable('Fierfly 内部密钥配置无效')
    return {'X-Fierfly-Token': token, 'X-Captain-User': str(user_id)}


def bridge_request(user_id, path, method='GET', body=None, content_type=None):
    from .desktop_runtime import ensure_desktop_runtime, DesktopRuntimeError
    try:
        ensure_desktop_runtime()
    except DesktopRuntimeError as exc:
        raise BridgeUnavailable(str(exc)) from exc
    headers = bridge_headers(user_id)
    if content_type:
        headers['Content-Type'] = content_type
    request = Request(settings.FIERFLY_URL.rstrip('/') + path, data=body, headers=headers, method=method)
    try:
        return build_opener(ProxyHandler({}), NoRedirect()).open(request, timeout=120)
    except HTTPError as response:
        return response
    except OSError as exc:
        raise BridgeUnavailable('无法连接 Fierfly 桌面服务，请检查服务状态') from exc


def server_id(user_id, host_id):
    return f'u{user_id}-h{host_id}'


def authorized_host(user_id, identifier):
    match = re.fullmatch(r'u([1-9]\d*)-h([1-9]\d*)', identifier)
    if not match or int(match[1]) != user_id:
        raise PermissionError('没有此桌面会话的权限')
    host = ManagedHost.objects.get(pk=int(match[2]))
    if host.os == 'windows':
        raise ValueError('Fierfly 支持 Linux 主机，Windows 请使用远程桌面入口')
    return host


def register_host(user_id, host):
    if not host.login_user:
        raise ValueError('主机未配置登录用户，请先在主机管理中完善账号')
    config = {
        'id': server_id(user_id, host.pk), 'name': host.name,
        'host': host.public_ip or host.private_ip, 'port': host.port,
        'username': host.login_user,
        'authMethod': 'privateKey' if host.private_key else 'password',
    }
    if host.private_key:
        config['privateKeyPath'] = host.private_key
    else:
        config['password'] = host.login_password
    with bridge_request(user_id, '/captain/host', 'POST', json.dumps(config).encode(), 'application/json') as response:
        if response.status != 200:
            raise BridgeUnavailable('Fierfly 主机注册失败')


def validate_route(user_id, path, method, websocket=False):
    if not path or any(c in path for c in ('\\', '\x00', '%', '?', '#')) or any(p in ('.', '..', '') for p in path.split('/')):
        raise ValueError('无效的桌面请求路径')
    if websocket:
        match = re.fullmatch(r'(?:terminal|docker-install)/(u[1-9]\d*-h[1-9]\d*)', path)
    else:
        match = re.match(r'^(?:servers|sessions)/(u[1-9]\d*-h[1-9]\d*)(?:/|$)', path)
        if path in ('servers', 'sessions', 'wallpapers') and method == 'GET':
            return None
        if path == 'wallpapers/upload' and method == 'POST':
            return None
        if re.fullmatch(r'wallpapers/(?:system|user)/[^/]+', path) and method in ('GET', 'DELETE'):
            return None
        if path in ('llm/status', 'llm/config', 'apps', 'dynamic-ui/apps', 'host', 'weather', 'weather/geocode', 'fleet/overview', 'servers/notice') and method == 'GET':
            return None
    if not match:
        raise PermissionError('此桌面接口未启用')
    return authorized_host(user_id, match[1])


def upstream_path(path, query='', websocket=False):
    return ('/ws/' if websocket else '/api/') + quote(path, safe='/') + ('?' + query if query else '')
