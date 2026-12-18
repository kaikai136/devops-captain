"""Lifecycle of the bundled desktop engine, owned by the platform backend."""
import atexit
import json
import logging
import os
from pathlib import Path
import shutil
import subprocess
import threading
import time
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler

from django.conf import settings

_lock = threading.Lock()
_process = None
_healthy_until = 0.0
_warmup_thread = None
_warmup_lock = threading.Lock()
logger = logging.getLogger(__name__)


class DesktopRuntimeError(Exception):
    pass


def warm_desktop_runtime():
    """Start the bundled engine off the HTTP request path, without opening SSH."""
    global _warmup_thread
    if not settings.FIERFLY_AUTOSTART:
        return
    with _warmup_lock:
        if _warmup_thread is not None and _warmup_thread.is_alive():
            return

        def warm():
            try:
                ensure_desktop_runtime()
            except (DesktopRuntimeError, OSError):
                # A later authorized request retries startup and reports the error.
                logger.warning('Fierfly engine warmup failed; startup will retry on demand.')

        _warmup_thread = threading.Thread(target=warm, name='fierfly-warmup', daemon=True)
        _warmup_thread.start()


def _healthy():
    try:
        with build_opener(ProxyHandler({})).open(settings.FIERFLY_URL.rstrip('/') + '/health', timeout=1) as response:
            data = json.load(response)
            return data.get('status') == 'ok' and data.get('desktop') == 'fierfly'
    except (OSError, ValueError):
        return False


def stop_desktop_runtime():
    global _process, _healthy_until
    process, _process = _process, None
    _healthy_until = 0.0
    if process is not None and process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)


def ensure_desktop_runtime():
    """Serialize first requests and restart an exited child after authorization."""
    global _process, _healthy_until
    if not settings.FIERFLY_AUTOSTART:
        return
    if time.monotonic() < _healthy_until:
        return
    with _lock:
        # Another request or the warmup thread may have finished while we waited.
        if time.monotonic() < _healthy_until:
            return
        if _healthy():
            _healthy_until = time.monotonic() + 1
            return
        address = urlsplit(settings.FIERFLY_URL)
        if address.scheme != 'http' or address.hostname not in ('127.0.0.1', 'localhost', '::1'):
            raise DesktopRuntimeError('内置桌面引擎必须使用本机地址')
        workspace = Path(settings.BASE_DIR).parent / 'integrations' / 'fierfly'
        node = shutil.which('node')
        if not node or not (workspace / 'node_modules' / 'tsx').is_dir():
            raise DesktopRuntimeError('项目桌面依赖未安装，请完成项目依赖安装后重试')
        if _process is None or _process.poll() is not None:
            data_dir = Path(settings.FIERFLY_DATA_DIR)
            data_dir.mkdir(parents=True, exist_ok=True)
            env = dict(os.environ, FIERFLY_BIND=address.hostname,
                       FIERFLY_PORT=str(address.port or 80), FIERFLY_DATA_DIR=str(data_dir),
                       FIERFLY_TOKEN_FILE=str(settings.FIERFLY_TOKEN_FILE),
                       FIERFLY_TOKEN=settings.FIERFLY_TOKEN, CAPTAIN_PARENT_PID=str(os.getpid()))
            with (data_dir / 'engine.log').open('ab') as log:
                _process = subprocess.Popen(
                    [node, '--import', 'tsx', 'server/src/captain/main.ts'], cwd=workspace,
                    env=env, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                    creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0,
                )
        deadline = time.monotonic() + 45
        while time.monotonic() < deadline:
            if _healthy():
                _healthy_until = time.monotonic() + 1
                return
            time.sleep(0.15)
        stop_desktop_runtime()
        raise DesktopRuntimeError('内置桌面引擎启动失败，请检查后端运行日志')


atexit.register(stop_desktop_runtime)
