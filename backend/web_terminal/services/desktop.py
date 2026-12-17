import math
import re
import shlex

from .commands import run_one_shot_ssh_command


MAX_ROWS = 500
PROCESS_COMMAND = """export LC_ALL=C
rows=$(ps -eo pid=,ppid=,user=,pcpu=,pmem=,rss=,stat=,lstart=,comm= --sort=-pcpu) || exit $?
printf '%s\\n' "$rows" | head -n 501 | cut -c 1-2048
"""
SERVICE_COMMAND = """export LC_ALL=C
command -v systemctl >/dev/null 2>&1 || { printf 'systemd is not available' >&2; exit 1; }
rows=$(systemctl list-units --type=service --all --plain --no-legend --no-pager) || exit $?
printf '%s\\n' "$rows" | head -n 501 | cut -c 1-2048
"""
SERVICE_NAME = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_.@:\\-]{0,240}\.service")
START_TIME = re.compile(r"[A-Za-z]{3} [A-Za-z]{3} \d{1,2} \d{2}:\d{2}:\d{2} \d{4}")


def finite_number(value):
    number = float(value)
    if not math.isfinite(number) or number < 0:
        raise ValueError("Invalid process metric")
    return number


def parse_processes(output):
    rows = []
    lines = [line for line in output.splitlines() if line.strip()]
    for line in lines[:MAX_ROWS]:
        fields = line.split(None, 12)
        if len(fields) != 13:
            continue
        try:
            pid, ppid = int(fields[0]), int(fields[1])
            if pid < 1 or ppid < 0:
                continue
            rows.append({
                "pid": pid, "ppid": ppid, "user": fields[2],
                "cpuPercent": finite_number(fields[3]), "memoryPercent": finite_number(fields[4]),
                "memoryBytes": int(finite_number(fields[5])) * 1024,
                "state": fields[6], "startedAt": " ".join(fields[7:12]), "name": fields[12],
            })
        except (ValueError, OverflowError):
            continue
    return {"items": rows, "truncated": len(lines) > MAX_ROWS}


def parse_services(output):
    lines = [line.strip().lstrip("● ") for line in output.splitlines() if line.strip()]
    rows = []
    for line in lines[:MAX_ROWS]:
        fields = line.split(None, 4)
        if len(fields) >= 4 and SERVICE_NAME.fullmatch(fields[0]):
            rows.append({"name": fields[0], "load": fields[1], "active": fields[2], "state": fields[3], "description": fields[4] if len(fields) > 4 else ""})
    return {"items": rows, "truncated": len(lines) > MAX_ROWS}


def get_desktop_processes(host):
    return parse_processes(run_one_shot_ssh_command(host, PROCESS_COMMAND))


def get_desktop_services(host):
    return parse_services(run_one_shot_ssh_command(host, SERVICE_COMMAND))


def process_terminate_command(pid, started_at, signal='TERM'):
    if isinstance(pid, bool) or not isinstance(pid, int) or not 2 <= pid <= 2**31 - 1:
        raise ValueError("进程 ID 无效，不能终止系统初始化进程")
    if not isinstance(started_at, str) or not START_TIME.fullmatch(started_at):
        raise ValueError("缺少有效的进程启动时间，请刷新进程列表")
    if signal not in ('TERM', 'KILL'):
        raise ValueError('仅支持 TERM 或 KILL 信号')
    # Compare the displayed process identity immediately before sending SIGTERM.
    return (
        f"current=$(LC_ALL=C ps -p {pid} -o lstart=) || exit 1; "
        f"[ \"$(printf '%s' \"$current\" | xargs)\" = {shlex.quote(started_at)} ] || "
        "{ printf 'Process has changed; refresh the list' >&2; exit 1; }; "
        f"kill -s {signal} {pid}"
    )


def service_action_command(name, action):
    if not isinstance(name, str) or not SERVICE_NAME.fullmatch(name):
        raise ValueError("服务名称无效")
    if not isinstance(action, str) or action not in {"start", "stop", "restart"}:
        raise ValueError("不支持的服务操作")
    return f"systemctl --no-ask-password {action} -- {shlex.quote(name)}"
