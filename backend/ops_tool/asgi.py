from __future__ import annotations

import os

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ops_tool.settings")

django_asgi_app = get_asgi_application()

from web_terminal.routing import websocket_urlpatterns
from web_terminal.services.desktop_runtime import warm_desktop_runtime

# Only the serving process prewarms; migrations/tests importing Django settings do not.
warm_desktop_runtime()

application = ProtocolTypeRouter(
    {
        "http": django_asgi_app,
        "websocket": AllowedHostsOriginValidator(AuthMiddlewareStack(URLRouter(websocket_urlpatterns))),
    }
)
