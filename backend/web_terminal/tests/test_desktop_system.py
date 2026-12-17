from unittest.mock import patch

from django.test import SimpleTestCase, TestCase
from web_terminal.remote import desktop_system as remote
from web_terminal.services.desktop import process_terminate_command
from web_terminal.services.desktop_system import run_desktop_system_operation
from web_terminal.tests import test_desktop
from web_terminal.models import TerminalCommandAudit


class DesktopSystemValidationTests(SimpleTestCase):
    @patch.object(remote, 'run', return_value='ok')
    def test_dns_validation_and_separate_arguments(self, run):
        self.assertEqual(remote.dispatch({'action': 'dns-set', 'interface': 'eth0', 'addresses': ['1.1.1.1', '2001:4860:4860::8888']})['text'], 'ok')
        run.assert_called_once_with(['resolvectl', 'dns', 'eth0', '1.1.1.1', '2001:4860:4860::8888'])
        for interface, addresses in [('eth0; reboot', ['1.1.1.1']), ('--help', ['1.1.1.1']), ('eth0', ['$(id)']), ('eth0', [])]:
            with self.subTest(interface=interface, addresses=addresses), self.assertRaises(ValueError):
                remote.dispatch({'action': 'dns-set', 'interface': interface, 'addresses': addresses})
        self.assertEqual(run.call_count, 1)

    @patch.object(remote, 'run')
    def test_invalid_paths_services_sizes_rejected_before_commands(self, run):
        for target in ['/', '/mnt', '/mnt/..', '/mnt/a/b', '/etc/data', '/mnt/a;id']:
            with self.subTest(target=target), self.assertRaises(ValueError): remote.mount_target(target)
        for size in [True, 0, 8193, '1024']:
            with self.subTest(size=size), self.assertRaises(ValueError): remote.size_mb(size)
        for name in ['--all.service', '../ssh.service', 'ssh.service;id', 'ssh.service\n']:
            with self.subTest(name=name), self.assertRaises(ValueError): remote.dispatch({'action': 'startup-enable', 'service': name})
        run.assert_not_called()

    @patch.object(remote, 'run', return_value='')
    @patch.object(remote, 'device_info')
    @patch.object(remote, 'block_device', return_value='/dev/sdb1')
    def test_format_requires_matching_empty_unmounted_writable_partition(self, device, info, run):
        payload = {'action': 'format-partition', 'device': '/dev/sdb1', 'confirmDevice': '/dev/sdb1'}
        valid = {'type': 'part', 'ro': False, 'fstype': None, 'mountpoint': None}
        for change in [{'type': 'disk'}, {'ro': True}, {'fstype': 'ext4'}, {'mountpoint': '/data'}, {'children': [{'mountpoint': '/data'}]}]:
            info.return_value = dict(valid, **change)
            with self.subTest(change=change), self.assertRaises(ValueError): remote.dispatch(payload)
        info.return_value = valid
        with self.assertRaises(ValueError): remote.dispatch(dict(payload, confirmDevice='/dev/sda1'))
        run.assert_not_called()
        remote.dispatch(payload)
        run.assert_called_once_with(['mkfs.ext4', '/dev/sdb1'])

    @patch.object(remote, 'run', return_value='')
    def test_read_process_rejects_reused_pid(self, run):
        with self.assertRaisesRegex(ValueError, '变化'):
            remote.dispatch({'action': 'process-info', 'pid': 42, 'startedAt': 'Wed Dec 16 10:11:12 2026'})
        run.assert_called_once_with(['ps', '-p', '42', '-o', 'lstart='])

    def test_kill_signal_whitelist_and_identity(self):
        started = 'Wed Dec 16 10:11:12 2026'
        command = process_terminate_command(42, started, 'KILL')
        self.assertIn('Process has changed', command)
        self.assertTrue(command.endswith('kill -s KILL 42'))
        for signal in ['KILL; reboot', 'STOP', None, []]:
            with self.subTest(signal=signal), self.assertRaises(ValueError): process_terminate_command(42, started, signal)

    @patch('web_terminal.services.desktop_system.run_one_shot_ssh_command')
    def test_unknown_operations_rejected_before_connection(self, command):
        for payload in [[], {}, {'action': []}, {'action': 'reboot'}]:
            with self.subTest(payload=payload), self.assertRaises(ValueError): run_desktop_system_operation(None, payload)
        command.assert_not_called()


class DesktopSystemApiTests(TestCase):
    setUp = test_desktop.DesktopApiTests.setUp
    post = test_desktop.DesktopApiTests.post

    @patch('web_terminal.api.desktop.run_desktop_system_operation', return_value={'text': 'done'})
    def test_system_changes_are_audited_and_bad_payloads_rejected(self, runner):
        self.assertEqual(self.post('desktop/system', {'action': 'overview'}).status_code, 200)
        self.assertEqual(TerminalCommandAudit.objects.count(), 0)
        self.assertEqual(self.post('desktop/system', {'action': 'dns-set', 'addresses': ['1.1.1.1']}).status_code, 200)
        self.assertEqual(TerminalCommandAudit.objects.count(), 1)
        for endpoint in ['desktop/files', 'desktop/system']:
            self.assertEqual(self.post(endpoint, {'action': []}).status_code, 400)
        self.client.logout()
        self.assertEqual(self.post('desktop/system', {'action': 'overview'}).status_code, 401)
        self.assertEqual(runner.call_count, 2)
