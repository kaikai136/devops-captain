import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings
from web_terminal.services import desktop_runtime as runtime


class DesktopRuntimeTests(SimpleTestCase):
    @override_settings(FIERFLY_AUTOSTART=True)
    def test_warmup_runs_in_background_and_coalesces_duplicate_calls(self):
        with patch.object(runtime, '_warmup_thread', None), \
                patch.object(runtime.threading, 'Thread') as thread, \
                patch.object(runtime, 'ensure_desktop_runtime') as ensure:
            runtime.warm_desktop_runtime()
            runtime.warm_desktop_runtime()
            thread.assert_called_once()
            thread.return_value.start.assert_called_once()
            ensure.assert_not_called()
            self.assertTrue(thread.call_args.kwargs['daemon'])
            thread.call_args.kwargs['target']()
            ensure.assert_called_once()

    @override_settings(FIERFLY_AUTOSTART=False)
    def test_external_engine_mode_does_not_start_warmup(self):
        with patch.object(runtime.threading, 'Thread') as thread:
            runtime.warm_desktop_runtime()
        thread.assert_not_called()

    def setUp(self):
        self.process_patch = patch.object(runtime, '_process', None)
        self.clock_patch = patch.object(runtime, '_healthy_until', 0)
        self.process_patch.start()
        self.clock_patch.start()
        self.addCleanup(self.process_patch.stop)
        self.addCleanup(self.clock_patch.stop)

    @override_settings(FIERFLY_AUTOSTART=True)
    def test_reuses_healthy_engine_without_starting_another(self):
        with patch.object(runtime, '_healthy', return_value=True), patch.object(runtime.subprocess, 'Popen') as spawn:
            runtime.ensure_desktop_runtime()
            runtime.ensure_desktop_runtime()
        spawn.assert_not_called()

    @override_settings(FIERFLY_AUTOSTART=False)
    def test_external_engine_mode_does_not_spawn(self):
        with patch.object(runtime, '_healthy') as probe, patch.object(runtime.subprocess, 'Popen') as spawn:
            runtime.ensure_desktop_runtime()
        probe.assert_not_called()
        spawn.assert_not_called()

    @override_settings(FIERFLY_AUTOSTART=True, FIERFLY_URL='http://example.invalid:3002')
    def test_does_not_launch_for_a_remote_address(self):
        with patch.object(runtime, '_healthy', return_value=False), patch.object(runtime.subprocess, 'Popen') as spawn:
            with self.assertRaises(runtime.DesktopRuntimeError):
                runtime.ensure_desktop_runtime()
        spawn.assert_not_called()

    def test_launches_hidden_child_with_platform_paths_and_cleans_it_up(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'integrations/fierfly/node_modules/tsx').mkdir(parents=True)
            child = Mock()
            child.poll.return_value = None
            with override_settings(FIERFLY_AUTOSTART=True, FIERFLY_URL='http://127.0.0.1:3002',
                                   BASE_DIR=root / 'backend', FIERFLY_DATA_DIR=root / 'data',
                                   FIERFLY_TOKEN_FILE=root / 'data/token', FIERFLY_TOKEN=''), \
                    patch.object(runtime, '_healthy', side_effect=[False, True]), \
                    patch.object(runtime.shutil, 'which', return_value='node'), \
                    patch.object(runtime.subprocess, 'Popen', return_value=child) as spawn:
                runtime.ensure_desktop_runtime()
                self.assertEqual(spawn.call_args.args[0], ['node', '--import', 'tsx', 'server/src/captain/main.ts'])
                self.assertEqual(spawn.call_args.kwargs['env']['CAPTAIN_PARENT_PID'], str(os.getpid()))
                self.assertEqual(spawn.call_args.kwargs['env']['FIERFLY_TOKEN_FILE'], str(root / 'data/token'))
                runtime.stop_desktop_runtime()
            child.terminate.assert_called_once()
            child.wait.assert_called_once()
