import shlex
from uuid import uuid4

from django.core import signing

from .connections import borrow_sftp_client, borrow_ssh_client
from .errors import TerminalConnectionError
from .file_audit import record_file_audit
from .file_parsers import (
    join_remote_path,
    normalize_remote_file_name,
    normalize_remote_file_path,
    normalize_remote_relative_file_path,
    parent_remote_path,
)
from .files import ensure_remote_sftp_directory, iter_upload_chunks, run_remote_file_operation


SALT = 'web_terminal.chunk_upload'


def handle_upload_chunk(host, user, data, source):
    action = data.get('action')
    owner = [host.pk, user.pk]
    if action == 'init':
        directory = normalize_remote_file_path(data.get('directory') or '.')
        relative = data.get('relativePath')
        name = normalize_remote_relative_file_path(relative) if relative else normalize_remote_file_name(data.get('filename'))
        path = join_remote_path(directory, name)
        try:
            total = int(data.get('size'))
        except (ValueError, TypeError) as error:
            raise TerminalConnectionError('文件大小无效') from error
        if total <= 0:
            raise TerminalConnectionError('文件大小无效')
        temp = join_remote_path(parent_remote_path(path), f'.upload-{uuid4().hex}')
        return {'token': signing.dumps([owner, path, temp, total, 0], salt=SALT)}

    try:
        identity, path, temp, total, offset = signing.loads(str(data.get('token', '')), salt=SALT)
    except signing.BadSignature as error:
        raise TerminalConnectionError('上传任务无效') from error
    if identity != owner:
        raise TerminalConnectionError('上传任务不属于当前主机或用户')
    if action == 'cancel':
        run_remote_file_operation('清理临时文件失败', (
            ('sftp', lambda: remove_partial(host, temp)),
            ('ssh', lambda: ssh_command(host, f'rm -f -- {shlex.quote(temp)}')),
        ), temp)
        return {'canceled': True}
    if action != 'write' or not source or not source.size or offset + source.size > total:
        raise TerminalConnectionError('上传分片无效')

    end = offset + source.size
    final = end == total
    try:
        result = run_remote_file_operation('分片写入失败', (
            ('sftp', lambda: write_sftp(host, temp, path, source, offset, end, final)),
            ('ssh', lambda: write_ssh(host, temp, path, source, offset, end, final)),
        ), path)
    except TerminalConnectionError as error:
        record_file_audit(operation='write', host=host, user=user, path=path, size=offset,
                          protocol='auto', status='failed', error_message=str(error))
        raise
    if final:
        record_file_audit(operation='write', host=host, user=user, path=path, size=end, protocol=result['protocol'])
    else:
        result['token'] = signing.dumps([owner, path, temp, total, end], salt=SALT)
    result['size'] = end
    return result


def remove_partial(host, temp):
    with borrow_sftp_client(host) as (_, sftp, _):
        try:
            sftp.remove(temp)
        except FileNotFoundError:
            pass
    return {}


def write_sftp(host, temp, path, source, offset, end, final):
    with borrow_sftp_client(host) as (_, sftp, _):
        if offset == 0:
            ensure_remote_sftp_directory(sftp, parent_remote_path(path))
        elif sftp.lstat(temp).st_size != offset:
            raise TerminalConnectionError('远程文件长度与分片位置不一致')
        with sftp.open(temp, 'r+b' if offset else 'wx') as remote:
            remote.seek(offset)
            remote.set_pipelined(True)
            for block in iter_upload_chunks(source):
                remote.write(block)
        if sftp.stat(temp).st_size != end:
            raise TerminalConnectionError('远程分片长度校验失败')
        if final:
            try:
                sftp.posix_rename(temp, path)
            except OSError:
                # Standard SFTP rename refuses to replace an existing destination.
                sftp.rename(temp, path)
    return {}


def write_ssh(host, temp, path, source, offset, end, final):
    quoted = shlex.quote(temp)
    if offset:
        command = f'test ! -L {quoted} && test "$(stat -c %s -- {quoted})" = {offset} && cat >> {quoted}'
    else:
        parent = shlex.quote(parent_remote_path(path))
        command = f'set -C && mkdir -p -- {parent} && cat > {quoted}'
    command += f' && test "$(stat -c %s -- {quoted})" = {end}'
    if final:
        command += f' && mv -fT -- {quoted} {shlex.quote(path)}'
    source.seek(0)
    return ssh_command(host, command, source)


def ssh_command(host, command, source=None):
    with borrow_ssh_client(host) as client:
        stdin, stdout, stderr = client.exec_command(command, timeout=60)
        if source is not None:
            for block in iter_upload_chunks(source):
                stdin.write(block)
        stdin.channel.shutdown_write()
        message = stderr.read().decode('utf-8', errors='replace').strip()
        if stdout.channel.recv_exit_status() != 0:
            raise TerminalConnectionError(message or '远程分片位置或长度校验失败')
    return {}
