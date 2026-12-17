import base64
import json
from pathlib import Path
import shlex

from .commands import run_one_shot_ssh_command
from .errors import TerminalConnectionError

ACTIONS = {'trash', 'trash-list', 'trash-restore', 'trash-delete', 'search', 'compress', 'extract', 'download'}


def run_desktop_file_operation(host, user_id, payload):
    if not isinstance(payload, dict) or not isinstance(payload.get('action'), str) or payload.get('action') not in ACTIONS:
        raise ValueError('不支持的文件操作')
    data = dict(payload, owner=user_id)
    encoded = base64.b64encode(json.dumps(data).encode()).decode()
    if len(encoded) > 32768:
        raise ValueError('操作参数过大')
    script = (Path(__file__).parent.parent / 'remote' / 'desktop_files.py').read_text(encoding='utf8')
    command = "command -v python3 >/dev/null 2>&1 || { printf '此功能需要目标主机安装 Python 3' >&2; exit 1; }; "
    result = run_one_shot_ssh_command(host, command + 'python3 -c ' + shlex.quote(script) + ' ' + shlex.quote(encoded))
    try:
        result = json.loads(result)
    except (TypeError, ValueError):
        raise TerminalConnectionError('主机返回了无效的文件操作响应')
    if not isinstance(result, dict) or not ('data' in result or 'error' in result):
        raise TerminalConnectionError('主机返回了无效的文件操作响应')
    if 'error' in result:
        raise ValueError(result['error'])
    return result['data']
