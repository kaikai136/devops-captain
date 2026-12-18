import io
import json
from unittest.mock import patch, AsyncMock
from asgiref.sync import async_to_sync

from django.contrib.auth import get_user_model
from django.test import TestCase, SimpleTestCase, override_settings
from host_management.models import HostGroup, ManagedHost
from web_terminal.services.fierfly import authorized_host, bridge_headers, register_host, server_id, validate_route


class UpstreamResponse(io.BytesIO):
    status = 200
    headers = {'Content-Type': 'application/json'}


class FierflyAccessTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username='desktop-test', password='test-password', is_staff=True)
        group = HostGroup.objects.create(name='fierfly-tests')
        self.host = ManagedHost.objects.create(name='Linux', group=group, private_ip='192.0.2.20', login_user='tester', login_password='private-test-secret')
        self.identifier = server_id(self.user.pk, self.host.pk)

    def test_proxy_requires_login_and_terminal_permission(self):
        url = '/api/fierfly/servers'
        self.assertEqual(self.client.get(url).status_code, 401)
        self.user.is_staff = False
        self.user.save()
        self.client.force_login(self.user)
        self.assertEqual(self.client.get(url).status_code, 403)

    def test_other_user_and_internal_routes_are_rejected_before_proxy(self):
        self.client.force_login(self.user)
        with patch('web_terminal.api.fierfly.bridge_request') as bridge:
            for path in ('captain/host', 'servers/u999999-h1/files', 'ssh-keys', 'llm/models'):
                self.assertEqual(self.client.get('/api/fierfly/' + path).status_code, 403)
            bridge.assert_not_called()

    def test_server_list_never_returns_credentials(self):
        self.client.force_login(self.user)
        with patch('web_terminal.api.fierfly.bridge_request', return_value=UpstreamResponse(b'[]')):
            response = self.client.get('/api/fierfly/servers')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]['id'], self.identifier)
        self.assertNotIn('private-test-secret', response.content.decode())
        self.assertNotIn('password', response.json()[0])

    def test_fleet_includes_inventory_and_discards_removed_hosts(self):
        self.client.force_login(self.user)
        upstream = {'data': {'servers': [{'id': 'u999-h999', 'status': 'connected'}], 'totals': {}, 'fetchedAt': 'test'}}
        with patch('web_terminal.api.fierfly.bridge_request', return_value=UpstreamResponse(json.dumps(upstream).encode())):
            response = self.client.get('/api/fierfly/fleet/overview')
        self.assertEqual(response.status_code, 200)
        data = response.json()['data']
        self.assertEqual([item['id'] for item in data['servers']], [self.identifier])
        self.assertEqual(data['totals']['total'], 1)
        self.assertEqual(data['totals']['connected'], 0)
        self.assertNotIn('private-test-secret', response.content.decode())

    def test_stream_preserves_response_and_checks_host(self):
        self.client.force_login(self.user)
        with patch('web_terminal.api.fierfly.register_host') as register, patch('web_terminal.api.fierfly.bridge_request', return_value=UpstreamResponse(b'{"files":[]}')):
            response = self.client.get(f'/api/fierfly/servers/{self.identifier}/files?path=%2Ftmp')
            self.assertEqual(b''.join(response.streaming_content), b'{"files":[]}')
            register.assert_called_once()
        self.assertEqual(response['Cache-Control'], 'no-store')

    def test_register_credentials_only_to_internal_service(self):
        with patch('web_terminal.services.fierfly.bridge_request', return_value=UpstreamResponse(b'{}')) as bridge:
            register_host(self.user.pk, self.host)
        args = bridge.call_args.args
        self.assertEqual(args[1], '/captain/host')
        self.assertEqual(json.loads(args[3])['password'], 'private-test-secret')

    def test_windows_host_is_not_registered_as_ssh(self):
        self.host.os = 'windows'
        self.host.save()
        with self.assertRaises(ValueError):
            authorized_host(self.user.pk, self.identifier)

    def test_cross_origin_write_is_rejected(self):
        self.client.force_login(self.user)
        response = self.client.post(f'/api/fierfly/servers/{self.identifier}/connect', '{}', content_type='application/json', HTTP_ORIGIN='https://other.invalid')
        self.assertEqual(response.status_code, 403)

    def test_same_origin_desktop_connect_uses_existing_platform_session(self):
        self.client.force_login(self.user)
        with patch('web_terminal.api.fierfly.register_host'), patch('web_terminal.api.fierfly.bridge_request', return_value=UpstreamResponse(b'{"status":"connected"}')):
            response = self.client.post(f'/api/fierfly/servers/{self.identifier}/connect', '{}', content_type='application/json',
                                        HTTP_HOST='127.0.0.1:5115', HTTP_ORIGIN='http://127.0.0.1:5115')
            self.assertEqual(response.status_code, 200)
            self.assertIn(b'connected', b''.join(response.streaming_content))

    def test_websocket_rechecks_saved_session_and_password_change(self):
        from web_terminal.consumers.fierfly import FierflyConsumer
        self.client.force_login(self.user)
        consumer = FierflyConsumer()
        consumer.scope = {'user': self.user, 'session': self.client.session,
                          'url_route': {'kwargs': {'path': f'terminal/{self.identifier}'}}}
        self.assertEqual(async_to_sync(consumer.authorize)()[0], self.user.pk)
        session = self.client.session
        session['auth_locked'] = True
        session.save()
        with self.assertRaises(PermissionError):
            async_to_sync(consumer.authorize)()
        session['auth_locked'] = False
        session.save()
        self.user.set_password('changed-test-password')
        self.user.save()
        with self.assertRaises(PermissionError):
            async_to_sync(consumer.authorize)()


class FierflyPathTests(SimpleTestCase):
    def test_traversal_and_encoded_paths_are_rejected(self):
        for path in ('../captain/host', 'servers/u1-h1/../../captain', 'wallpapers/user/%2e%2e', 'servers//files', 'servers/u1-h1/files?x'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                validate_route(1, path, 'GET')

    @override_settings(FIERFLY_TOKEN='t' * 64)
    def test_internal_auth_headers_are_not_browser_credentials(self):
        self.assertEqual(bridge_headers(12), {'X-Fierfly-Token': 't' * 64, 'X-Captain-User': '12'})


class FierflyWebsocketTests(SimpleTestCase):
    def test_bidirectional_messages_and_disconnect_close_upstream(self):
        from web_terminal.consumers.fierfly import FierflyConsumer

        async def scenario():
            consumer = FierflyConsumer()
            consumer.send = AsyncMock()
            consumer.close = AsyncMock()
            upstream = AsyncMock()
            upstream.__aiter__.return_value = ['terminal output', b'\x01\x02']
            consumer.upstream = upstream
            await consumer.receive(text_data='terminal input')
            await consumer.receive(bytes_data=b'\x03')
            self.assertEqual(upstream.send.await_args_list[0].args, ('terminal input',))
            self.assertEqual(upstream.send.await_args_list[1].args, (b'\x03',))
            await consumer.forward()
            self.assertEqual(consumer.send.await_args_list[0].kwargs, {'text_data': 'terminal output'})
            self.assertEqual(consumer.send.await_args_list[1].kwargs, {'bytes_data': b'\x01\x02'})
            await consumer.disconnect(1000)
            upstream.close.assert_awaited_once()

        async_to_sync(scenario)()

    def test_expired_permission_closes_open_connection(self):
        from web_terminal.consumers.fierfly import FierflyConsumer

        async def scenario():
            consumer = FierflyConsumer()
            consumer.upstream = AsyncMock()
            consumer.close = AsyncMock()
            consumer.authorize = AsyncMock(side_effect=PermissionError())
            with patch('web_terminal.consumers.fierfly.asyncio.sleep', new=AsyncMock()):
                await consumer.check_access()
            consumer.upstream.close.assert_awaited_once()
            consumer.close.assert_awaited_once_with(code=4403)

        async_to_sync(scenario)()

    def test_rejected_handshake_never_opens_upstream(self):
        from web_terminal.consumers.fierfly import FierflyConsumer

        async def scenario():
            consumer = FierflyConsumer()
            consumer.close = AsyncMock()
            consumer.authorize = AsyncMock(side_effect=PermissionError())
            with patch('websockets.asyncio.client.connect') as connect:
                await consumer.connect()
                connect.assert_not_called()
            consumer.close.assert_awaited_once_with(code=4403)

        async_to_sync(scenario)()
