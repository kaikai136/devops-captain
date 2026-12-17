from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from host_management.models import ManagedHost
from operations.responses import bad_request, get_object_or_error
from system_management.services import record_operation_log

from ..models import TerminalSession
from ..services.audit import create_command_audit
from ..services.commands import run_one_shot_ssh_command
from ..services.desktop import get_desktop_processes, get_desktop_services, process_terminate_command, service_action_command
from ..services.errors import TerminalConnectionError
from ..services.desktop_files import run_desktop_file_operation, ACTIONS as FILE_ACTIONS
from ..services.desktop_system import run_desktop_system_operation, READ_ACTIONS, WRITE_ACTIONS
from .common import terminal_permission_required


def desktop_host(host_id):
    host, error = get_object_or_error(ManagedHost, id=host_id, error_message="主机不存在")
    if error is None and host.os == "windows":
        return None, bad_request("此功能需要 Linux SSH 主机")
    return host, error


def audit_desktop_action(request, host, command, success):
    result = "操作成功" if success else "操作失败"
    session = TerminalSession.objects.create(
        host=host, user=request.user, username=request.user.username,
        entrypoint="host-desktop", status="closed", ended_at=timezone.now(),
    )
    create_command_audit(session, command, request.user, output=result)
    record_operation_log(request, "主机桌面", result, host.name, command)


@api_view(["POST"])
@terminal_permission_required
def terminal_processes(request, host_id):
    return desktop_list(host_id, get_desktop_processes)


@api_view(["POST"])
@terminal_permission_required
def terminal_services(request, host_id):
    return desktop_list(host_id, get_desktop_services)


def desktop_list(host_id, loader):
    host, error = desktop_host(host_id)
    if error is not None:
        return error
    try:
        return Response(loader(host))
    except (TerminalConnectionError, OSError) as error:
        return bad_request(error)


def desktop_action(request, host_id, builder):
    host, error = desktop_host(host_id)
    if error is not None:
        return error
    command = ""
    try:
        command = builder()
        run_one_shot_ssh_command(host, command)
    except (ValueError, TypeError, TerminalConnectionError, OSError) as error:
        audit_desktop_action(request, host, command or "拒绝无效桌面操作", False)
        return bad_request(error)
    audit_desktop_action(request, host, command, True)
    return Response({"success": True})


@api_view(["POST"])
@terminal_permission_required
def terminal_process_terminate(request, host_id):
    return desktop_action(request, host_id, lambda: process_terminate_command(request.data.get("pid"), request.data.get("startedAt"), request.data.get('signal', 'TERM')))


@api_view(["POST"])
@terminal_permission_required
def terminal_service_action(request, host_id):
    return desktop_action(request, host_id, lambda: service_action_command(request.data.get("name"), request.data.get("action")))


@api_view(["POST"])
@terminal_permission_required
def terminal_desktop_files(request, host_id):
    if not isinstance(request.data, dict) or not isinstance(request.data.get('action'), str):
        return bad_request('请提供有效的操作参数')
    host, error = desktop_host(host_id)
    if error is not None:
        return error
    action = request.data.get('action', '')
    mutation = action not in ('search', 'trash-list')
    label = '桌面文件操作 ' + (action if action in FILE_ACTIONS else '拒绝无效操作')
    try:
        result = run_desktop_file_operation(host, request.user.pk, dict(request.data))
    except (ValueError, TypeError, OSError, TerminalConnectionError) as error:
        if mutation:
            audit_desktop_action(request, host, label, False)
        return bad_request(error)
    if mutation:
        audit_desktop_action(request, host, label, True)
    return Response(result)


@api_view(["POST"])
@terminal_permission_required
def terminal_desktop_system(request, host_id):
    if not isinstance(request.data, dict) or not isinstance(request.data.get('action'), str):
        return bad_request('请提供有效的操作参数')
    host, error = desktop_host(host_id)
    if error is not None:
        return error
    payload = dict(request.data)
    mutation = payload.get('action') not in READ_ACTIONS
    action = payload['action']
    label = '桌面系统操作 ' + (action if action in READ_ACTIONS | WRITE_ACTIONS else '拒绝无效操作')
    try:
        result = run_desktop_system_operation(host, payload)
    except (ValueError, TypeError, OSError, TerminalConnectionError) as error:
        if mutation: audit_desktop_action(request, host, label, False)
        return bad_request(error)
    if mutation: audit_desktop_action(request, host, label, True)
    return Response(result)
