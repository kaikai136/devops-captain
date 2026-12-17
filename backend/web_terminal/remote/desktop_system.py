"""Bounded system operations executed with the selected host's SSH identity."""
import base64
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys


def run(args, optional=False):
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=25, env=dict(os.environ, LC_ALL='C'), check=False)
    except FileNotFoundError:
        if optional: return ''
        raise ValueError('目标主机未安装 ' + args[0])
    if result.returncode and not optional:
        raise ValueError((result.stderr or result.stdout or '命令执行失败')[:2000])
    return result.stdout[:1024 * 1024]


def unit(value):
    if not isinstance(value, str) or not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_.@:\\-]{0,240}\.service', value):
        raise ValueError('无效服务名称')
    return value


def size_mb(value):
    if isinstance(value, bool) or not isinstance(value, int) or not 64 <= value <= 8192:
        raise ValueError('容量必须为 64 至 8192 MiB')
    return value


def mount_target(value):
    if not isinstance(value, str) or not re.fullmatch(r'/(mnt|media)/[A-Za-z0-9_.-]{1,80}', value) or value.endswith(('/.', '/..')):
        raise ValueError('挂载点必须是 /mnt 或 /media 下的单层目录')
    p = Path(value)
    if p.is_symlink() or p.parent.is_symlink():
        raise ValueError('挂载点不能是符号链接')
    return str(p)


def block_device(value):
    if not isinstance(value, str) or not value.startswith('/dev/') or '\0' in value:
        raise ValueError('无效块设备路径')
    p = Path(value).resolve()
    if not str(p).startswith('/dev/') or not stat.S_ISBLK(p.stat().st_mode):
        raise ValueError('请选择真实块设备')
    return str(p)


def device_info(device):
    result = json.loads(run(['lsblk', '--json', '-b', '-o', 'NAME,PATH,SIZE,FSTYPE,MOUNTPOINT,TYPE,RO', device]))
    return result['blockdevices'][0]


def is_mounted(device):
    return bool(device.get('mountpoint')) or any(is_mounted(child) for child in device.get('children', []))


def dispatch(p):
    action = p.get('action')
    if action == 'process-info':
        pid = p.get('pid')
        if isinstance(pid, bool) or not isinstance(pid, int) or not 1 <= pid <= 2**31 - 1:
            raise ValueError('无效进程 ID')
        started = ' '.join(run(['ps', '-p', str(pid), '-o', 'lstart=']).split())
        if started != p.get('startedAt'): raise ValueError('进程已经变化，请刷新列表')
        root = Path('/proc') / str(pid)
        parts = [root.joinpath('status').read_text()[:16384]]
        for name in ('exe', 'cwd'):
            try: parts.append(name + ': ' + os.readlink(root / name))
            except OSError: parts.append(name + ': 无权读取或进程已退出')
        try: parts.append('打开文件数: ' + str(len(list(root.joinpath('fd').iterdir()))))
        except OSError: pass
        return {'text': '\n'.join(parts)}
    if action == 'overview':
        return {'time': run(['date', '--iso-8601=seconds']), 'timezone': run(['timedatectl', 'show', '-p', 'Timezone', '--value'], True).strip(), 'dns': run(['resolvectl', 'status'], True), 'interfaces': json.loads(run(['ip', '-j', 'link'])), 'gpu': run(['nvidia-smi', '--query-gpu=name,memory.total,memory.used,utilization.gpu,temperature.gpu', '--format=csv,noheader'], True), 'swap': run(['swapon', '--show', '--bytes'], True)}
    if action == 'storage':
        return {'devices': json.loads(run(['lsblk', '--json', '-b', '-o', 'NAME,PATH,SIZE,FSTYPE,MOUNTPOINT,TYPE,RO'])).get('blockdevices', []), 'mounts': run(['findmnt', '-o', 'TARGET,SOURCE,FSTYPE,OPTIONS']), 'swap': run(['swapon', '--show', '--bytes'], True)}
    if action == 'journal':
        service = p.get('service', '')
        args = ['journalctl', '--no-pager', '-n', '300', '-o', 'short-iso']
        if service: args += ['-u', unit(service)]
        return {'text': run(args)}
    if action == 'startup-list':
        output = run(['systemctl', 'list-unit-files', '--type=service', '--no-legend', '--no-pager'])
        return {'items': [{'name': fields[0], 'state': fields[1]} for line in output.splitlines() if len(fields := line.split()) >= 2][:1000]}
    if action in ('startup-enable', 'startup-disable'):
        return {'text': run(['systemctl', '--no-ask-password', action.split('-')[1], '--', unit(p.get('service'))])}
    if action == 'dns-set':
        interface = p.get('interface')
        if not isinstance(interface, str) or not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_.:-]{0,31}', interface):
            raise ValueError('无效网卡名称')
        addresses = p.get('addresses')
        if not isinstance(addresses, list) or not 1 <= len(addresses) <= 3:
            raise ValueError('请输入 1 至 3 个 DNS 地址')
        addresses = [str(ipaddress.ip_address(value)) for value in addresses]
        return {'text': run(['resolvectl', 'dns', interface, *addresses])}
    if action == 'dns-test':
        name = p.get('name', '')
        if not isinstance(name, str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9.-]{0,252}', name):
            raise ValueError('无效测试域名')
        return {'text': run(['resolvectl', 'query', '--', name])}
    if action == 'timezone-set':
        zone = p.get('zone', '')
        if not isinstance(zone, str) or not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_+-]*(?:/[A-Za-z0-9_+-]+){0,3}', zone):
            raise ValueError('无效时区')
        if not (Path('/usr/share/zoneinfo') / zone).is_file():
            raise ValueError('目标主机不存在该时区')
        return {'text': run(['timedatectl', 'set-timezone', zone])}
    if action == 'ntp-enable':
        return {'text': run(['timedatectl', 'set-ntp', 'true'])}
    if action == 'memory-release':
        os.sync()
        Path('/proc/sys/vm/drop_caches').write_text('3\n')
        return {'text': '已释放文件系统缓存；进程内存不会被释放'}
    if action in ('mount', 'tmpfs-create'):
        target = mount_target(p.get('target'))
        if os.path.ismount(target): raise ValueError('该目录已经挂载')
        if Path(target).exists() and any(Path(target).iterdir()): raise ValueError('挂载目录必须为空')
        if action == 'mount':
            device = block_device(p.get('device'))
            if is_mounted(device_info(device)): raise ValueError('设备或子设备已挂载')
            args = ['mount', '--', device, target]
        else:
            args = ['mount', '-t', 'tmpfs', '-o', f'size={size_mb(p.get("size"))}M,nodev,nosuid', 'tmpfs', target]
        Path(target).mkdir(exist_ok=True)
        return {'text': run(args)}
    if action == 'unmount':
        target = mount_target(p.get('target'))
        if not os.path.ismount(target): raise ValueError('目录未挂载')
        return {'text': run(['umount', '--', target])}
    if action == 'swap-create':
        size = size_mb(p.get('size'))
        root = Path('/var/lib/devops-captain')
        if root.is_symlink(): raise ValueError('Swap 目录不能是链接')
        root.mkdir(mode=0o700, exist_ok=True)
        destination = root / 'desktop.swap'
        if os.path.lexists(destination): raise ValueError('桌面 Swap 文件已经存在')
        if shutil.disk_usage(root).free < (size + 1024) * 1024 * 1024: raise ValueError('磁盘剩余空间不足')
        created = False
        try:
            with destination.open('xb') as stream:
                created = True; os.chmod(destination, 0o600)
                os.posix_fallocate(stream.fileno(), 0, size * 1024 * 1024)
            run(['mkswap', str(destination)])
            run(['swapon', '--', str(destination)])
        except Exception:
            if created: destination.unlink(missing_ok=True)
            raise
        return {'text': 'Swap 已启用，重启后需重新启用'}
    if action in ('swap-enable', 'swap-disable'):
        destination = Path('/var/lib/devops-captain/desktop.swap')
        if destination.is_symlink() or destination.parent.is_symlink() or not destination.is_file(): raise ValueError('桌面 Swap 文件不存在或不安全')
        return {'text': run(['swapon' if action == 'swap-enable' else 'swapoff', '--', str(destination)])}
    if action in ('format-partition', 'expand-ext4'):
        device = block_device(p.get('device'))
        info = device_info(device)
        if p.get('confirmDevice') != device: raise ValueError('设备名称确认不匹配')
        if info.get('ro') or info.get('type') != 'part': raise ValueError('仅支持可写分区，不能操作整盘')
        if action == 'format-partition':
            if is_mounted(info): raise ValueError('不能格式化已挂载分区')
            if info.get('fstype'): raise ValueError('仅允许初始化没有文件系统的新分区')
            return {'text': run(['mkfs.ext4', device])}
        if info.get('fstype') != 'ext4': raise ValueError('仅支持 ext4 文件系统扩容')
        return {'text': run(['resize2fs', device])}
    raise ValueError('不支持的系统操作')


if __name__ == '__main__':
    try:
        print(json.dumps({'data': dispatch(json.loads(base64.b64decode(sys.argv[1])))}, ensure_ascii=False))
    except Exception as error:
        print(json.dumps({'error': str(error)}, ensure_ascii=False))
