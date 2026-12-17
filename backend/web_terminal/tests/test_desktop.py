import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase, TestCase

from host_management.models import HostGroup, ManagedHost
from web_terminal.models import TerminalCommandAudit
from web_terminal.services.desktop import parse_processes, parse_services, process_terminate_command, service_action_command
from web_terminal.services.errors import TerminalConnectionError


class DesktopParserTests(SimpleTestCase):
    def test_processes_include_start_identity_and_rss_in_bytes(self):
        output = '42 1 root 12.5 3.2 1024 Ssl Wed Dec 16 10:11:12 2026 postgres worker\n'
        result = parse_processes(output)
        self.assertEqual(result['items'][0]['name'], 'postgres worker')
        self.assertEqual(result['items'][0]['startedAt'], 'Wed Dec 16 10:11:12 2026')
        self.assertEqual(result['items'][0]['memoryBytes'], 1024 * 1024)
        self.assertFalse(result['truncated'])

    def test_bad_metrics_and_short_lines_are_not_valid_processes(self):
        self.assertEqual(parse_processes('bad line\n1 0 root nan 2 1 S Wed Dec 16 10:11:12 2026 init')['items'], [])

    def test_process_list_is_bounded(self):
        result = parse_processes('\n'.join(f'{i + 2} 1 root 0 0 10 S Wed Dec 16 10:11:12 2026 sleep' for i in range(501)))
        self.assertEqual(len(result['items']), 500)
        self.assertTrue(result['truncated'])

    def test_services_preserve_description_and_failure_status(self):
        result = parse_services('● example.service loaded failed failed Example application service\nssh.service loaded active running SSH server\n')
        self.assertEqual(result['items'][0]['active'], 'failed')
        self.assertEqual(result['items'][0]['description'], 'Example application service')
        self.assertEqual(result['items'][1]['name'], 'ssh.service')

    def test_terminate_rejects_injection_init_and_missing_identity(self):
        for pid in [1, 0, -1, True, '42; reboot', 2**31]:
            with self.subTest(pid=pid), self.assertRaises(ValueError):
                process_terminate_command(pid, 'Wed Dec 16 10:11:12 2026')
        for started in [None, '', 'Wed Dec 16 10:11:12 2026\nreboot', '$(reboot)']:
            with self.subTest(started=started), self.assertRaises(ValueError):
                process_terminate_command(42, started)
        command = process_terminate_command(42, 'Wed Dec 16 10:11:12 2026')
        self.assertIn('ps -p 42 -o lstart=', command)
        self.assertIn('Process has changed', command)
        self.assertTrue(command.endswith('kill -s TERM 42'))

    def test_service_controls_accept_only_named_units_and_allowlisted_actions(self):
        self.assertEqual(service_action_command('worker@one.service', 'restart'), 'systemctl --no-ask-password restart -- worker@one.service')
        for name in ['ssh.service; reboot', '--all.service', 'a.service\n', '../a.service', '*', None]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                service_action_command(name, 'start')
        for action in ['enable', 'reboot', 'start;id', {}, None]:
            with self.subTest(action=action), self.assertRaises(ValueError):
                service_action_command('ssh.service', action)


class DesktopApiTests(TestCase):
    def setUp(self):
        self.admin = get_user_model().objects.create_superuser(username='desktop-admin', password='test-only-password')
        group = HostGroup.objects.create(name='Desktop test')
        self.host = ManagedHost.objects.create(name='Test host', group=group, private_ip='192.0.2.7', os='ubuntu')
        self.client.force_login(self.admin)

    def post(self, endpoint, payload=None):
        return self.client.post(f'/api/web-terminal/hosts/{self.host.id}/{endpoint}/', data=json.dumps(payload or {}), content_type='application/json')

    @patch('web_terminal.api.desktop.get_desktop_processes', return_value={'items': [], 'truncated': False})
    def test_list_and_denied_requests(self, loader):
        self.assertEqual(self.post('processes').status_code, 200)
        self.client.logout()
        self.assertEqual(self.post('processes').status_code, 401)
        user = get_user_model().objects.create_user(username='no-terminal')
        self.client.force_login(user)
        self.assertEqual(self.post('processes').status_code, 403)
        self.assertEqual(loader.call_count, 1)

    @patch('web_terminal.api.desktop.get_desktop_services')
    def test_windows_rejected_before_ssh(self, loader):
        self.host.os = 'windows'
        self.host.save(update_fields=['os'])
        self.assertEqual(self.post('services').status_code, 400)
        loader.assert_not_called()

    @patch('web_terminal.api.desktop.run_one_shot_ssh_command', return_value='')
    def test_actions_are_validated_and_audited(self, command):
        response = self.post('services/action', {'name': 'worker.service', 'action': 'restart'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(TerminalCommandAudit.objects.count(), 1)
        self.assertIn('restart -- worker.service', command.call_args.args[1])
        self.assertEqual(self.post('services/action', {'name': 'bad;reboot', 'action': 'start'}).status_code, 400)
        self.assertEqual(command.call_count, 1)
        self.assertEqual(TerminalCommandAudit.objects.count(), 2)

    @patch('web_terminal.api.desktop.run_one_shot_ssh_command', side_effect=TerminalConnectionError('Permission denied'))
    def test_failed_mutation_has_audit_and_does_not_report_success(self, command):
        response = self.post('processes/terminate', {'pid': 42, 'startedAt': 'Wed Dec 16 10:11:12 2026'})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(TerminalCommandAudit.objects.count(), 1)

    @patch('web_terminal.api.desktop.run_one_shot_ssh_command')
    def test_no_permission_prevents_mutation(self, command):
        self.client.force_login(get_user_model().objects.create_user(username='reader'))
        self.assertEqual(self.post('services/action', {'name': 'worker.service', 'action': 'stop'}).status_code, 403)
        command.assert_not_called()
        self.assertEqual(TerminalCommandAudit.objects.count(), 0)
