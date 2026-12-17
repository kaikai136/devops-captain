import base64
import json
from pathlib import Path
import shlex

from .commands import run_one_shot_ssh_command
from .errors import TerminalConnectionError

READ_ACTIONS = {'overview', 'storage', 'journal', 'startup-list', 'dns-test', 'process-info'}
WRITE_ACTIONS = {'startup-enable', 'startup-disable', 'dns-set', 'timezone-set', 'ntp-enable', 'memory-release', 'mount', 'unmount', 'tmpfs-create', 'swap-create', 'swap-enable', 'swap-disable', 'format-partition', 'expand-ext4'}


def run_desktop_system_operation(host, payload):
    if not isinstance(payload, dict) or not isinstance(payload.get('action'), str) or payload.get('action') not in READ_ACTIONS | WRITE_ACTIONS:
        raise ValueError('不支持的系统操作')
    encoded = base64.b64encode(json.dumps(payload).encode()).decode()
    if len(encoded) > 16384: raise ValueError('参数过长')
    script = (Path(__file__).parent.parent / 'remote' / 'desktop_system.py').read_text(encoding='utf8')
    output = run_one_shot_ssh_command(host, 'python3 -c ' + shlex.quote(script) + ' ' + shlex.quote(encoded))
    try: result = json.loads(output)
    except ValueError: raise TerminalConnectionError('系统操作返回数据无效')
    if not isinstance(result, dict) or not ('data' in result or 'error' in result):
        raise TerminalConnectionError('系统操作返回数据无效')
    if 'error' in result: raise ValueError(result['error'])
    return result['data']
