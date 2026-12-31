import threading
from unittest.mock import Mock

from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from system_management.serializers.settings_validators import validate_terminal_settings_value
from web_terminal.consumers.ssh import TerminalConsumer


class KeepaliveCommandTests(SimpleTestCase):
    def consumer(self):
        consumer = TerminalConsumer()
        consumer.terminal_settings = {"keepaliveCommandSeconds": 60, "keepaliveCommand": ":", "idleDisconnectMinutes": 0}
        consumer.connection = Mock()
        consumer.connection.channel.closed = False
        consumer.connection.channel.exit_status_ready.return_value = False
        consumer.stop_reader = threading.Event()
        consumer.keepalive_lock = threading.Lock()
        consumer.keepalive_prompt_ready = True
        consumer.alternate_screen_active = False
        consumer.command_buffer = ""
        consumer._is_authenticated = Mock(return_value=True)
        consumer._record_input = Mock()
        consumer._send_to_consumer = Mock()
        return consumer

    def test_sends_once_per_prompt_and_records_audit(self):
        consumer = self.consumer()
        consumer.terminal_keepalive({})
        consumer.terminal_keepalive({})
        consumer.connection.send_data.assert_called_once_with(":" + chr(13))
        consumer._record_input.assert_called_once_with(":" + chr(13))

    def test_skips_busy_editing_closed_and_expired_sessions(self):
        for state in ("busy", "editing", "alternate", "closed", "expired", "stopped"):
            with self.subTest(state=state):
                consumer = self.consumer()
                if state == "busy": consumer.keepalive_prompt_ready = False
                if state == "editing": consumer.command_buffer = "rm "
                if state == "alternate": consumer.alternate_screen_active = True
                if state == "closed": consumer.connection.channel.closed = True
                if state == "expired": consumer._is_authenticated.return_value = False
                if state == "stopped": consumer.stop_reader.set()
                consumer.terminal_keepalive({})
                consumer.connection.send_data.assert_not_called()

    def test_scheduler_obeys_interval_and_disabled_setting(self):
        consumer = self.consumer()
        consumer.keepalive_next_due = 60
        consumer._schedule_keepalive_command(59)
        consumer._send_to_consumer.assert_not_called()
        consumer._schedule_keepalive_command(60)
        consumer._send_to_consumer.assert_called_once_with({"type": "terminal.keepalive"})
        self.assertEqual(consumer.keepalive_next_due, 120)
        consumer.terminal_settings["keepaliveCommandSeconds"] = 0
        consumer._schedule_keepalive_command(200)
        self.assertEqual(consumer._send_to_consumer.call_count, 1)

    def test_settings_defaults_and_command_validation(self):
        self.assertEqual(validate_terminal_settings_value({})["keepaliveCommandSeconds"], 0)
        self.assertEqual(validate_terminal_settings_value({})["keepaliveCommand"], "")
        self.assertEqual(validate_terminal_settings_value({"keepaliveCommand": "  "})["keepaliveCommand"], "")
        for command in ("a" * 257, "ls" + chr(10) + "pwd", chr(27)):
            with self.assertRaises(ValidationError):
                validate_terminal_settings_value({"keepaliveCommand": command})

    def test_empty_command_sends_only_enter(self):
        consumer = self.consumer()
        consumer.terminal_settings["keepaliveCommand"] = ""
        consumer.terminal_keepalive({})
        consumer.connection.send_data.assert_called_once_with(chr(13))
