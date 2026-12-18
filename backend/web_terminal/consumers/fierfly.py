import asyncio
from contextlib import suppress
from urllib.parse import urlsplit, urlunsplit

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.conf import settings
from django.contrib.auth import get_user_model, SESSION_KEY, HASH_SESSION_KEY
from django.utils.crypto import constant_time_compare
from accounts.permissions import has_feature_permission
from accounts.session_expiry import is_authenticated_session_expired
from ..services.fierfly import bridge_headers, register_host, upstream_path, validate_route


class FierflyConsumer(AsyncWebsocketConsumer):
    upstream = None
    reader = None
    guard = None

    @database_sync_to_async
    def authorize(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            raise PermissionError()
        user = get_user_model().objects.get(pk=user.pk, is_active=True)
        session = self.scope['session'].__class__(session_key=self.scope['session'].session_key)
        if not session.load() or session.get('auth_locked') or is_authenticated_session_expired(session):
            raise PermissionError()
        if str(session.get(SESSION_KEY)) != str(user.pk) or not constant_time_compare(session.get(HASH_SESSION_KEY, ''), user.get_session_auth_hash()):
            raise PermissionError()
        if not has_feature_permission(user, 'hosts', 'terminal'):
            raise PermissionError()
        path = self.scope['url_route']['kwargs']['path']
        host = validate_route(user.pk, path, 'GET', websocket=True)
        return user.pk, host, path

    async def connect(self):
        try:
            from websockets.asyncio.client import connect
            user_id, host, path = await self.authorize()
            await database_sync_to_async(register_host)(user_id, host)
            parts = urlsplit(settings.FIERFLY_URL)
            url = urlunsplit(('wss' if parts.scheme == 'https' else 'ws', parts.netloc,
                             upstream_path(path, websocket=True), self.scope['query_string'].decode('ascii'), ''))
            self.upstream = await connect(url, additional_headers=bridge_headers(user_id),
                                          max_size=16 * 1024 * 1024, open_timeout=30, proxy=None)
            await self.accept()
            self.reader = asyncio.create_task(self.forward())
            self.guard = asyncio.create_task(self.check_access())
        except Exception:
            if self.upstream:
                await self.upstream.close()
            await self.close(code=4403)

    async def forward(self):
        try:
            async for message in self.upstream:
                await self.send(bytes_data=message) if isinstance(message, bytes) else await self.send(text_data=message)
        except Exception:
            pass
        finally:
            await self.close(code=1000)

    async def check_access(self):
        try:
            while True:
                await asyncio.sleep(30)
                await self.authorize()
        except asyncio.CancelledError:
            raise
        except Exception:
            if self.upstream:
                await self.upstream.close()
            await self.close(code=4403)

    async def receive(self, text_data=None, bytes_data=None):
        if self.upstream:
            await self.upstream.send(bytes_data if bytes_data is not None else text_data or '')

    async def disconnect(self, close_code):
        for task in (self.reader, self.guard):
            if task and task is not asyncio.current_task():
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
        if self.upstream:
            await self.upstream.close()
