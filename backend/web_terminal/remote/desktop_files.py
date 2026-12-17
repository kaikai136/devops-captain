"""Standard-library-only helper, sent to the selected SSH host without installation."""
import base64
import datetime
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import sys
import tarfile
import tempfile
import time
import urllib.parse
import urllib.request
import uuid
import zipfile

MAX_FILES = 10000
MAX_BYTES = 1024 * 1024 * 1024
PROTECTED = {"/", "/etc", "/usr", "/var", "/bin", "/sbin", "/lib", "/lib64", "/boot", "/dev", "/proc", "/sys", "/run", "/home", "/root", "/tmp"}


def path_value(value):
    if not isinstance(value, str) or not value.strip() or "\0" in value or len(value) > 4096:
        raise ValueError("请输入有效路径")
    p = Path(os.path.abspath(os.path.expanduser(value)))
    return p.parent.resolve() / p.name


def writable_path(value):
    p = path_value(value)
    if str(p) in PROTECTED or p == Path.home().resolve() or p.name.startswith('.devops-captain-trash'):
        raise ValueError("不能操作系统核心目录、用户主目录或回收站目录")
    return p


def trash_root(owner):
    if not isinstance(owner, int) or isinstance(owner, bool) or owner < 1:
        raise ValueError("无效用户")
    parent = Path.home().resolve()
    for name in ('.devops-captain-trash', str(owner)):
        parent = parent / name
        if parent.is_symlink():
            raise ValueError("回收站路径不能是符号链接")
        parent.mkdir(mode=0o700, exist_ok=True)
        if parent.stat().st_uid != getattr(os, 'getuid', lambda: parent.stat().st_uid)():
            raise ValueError("回收站目录所有者不匹配")
        parent.chmod(0o700)
    return parent


def trash_entry(root, key):
    if not isinstance(key, str) or not re.fullmatch(r'[a-f0-9]{32}', key):
        raise ValueError("无效回收站条目")
    entry = root / key
    if entry.is_symlink() or not entry.is_dir():
        raise ValueError("回收站条目不存在")
    meta = entry / 'info.json'
    if meta.is_symlink() or meta.stat().st_size > 16384:
        raise ValueError("回收站元数据无效")
    return entry, json.loads(meta.read_text(encoding='utf8'))


def trash_operation(payload):
    root = trash_root(payload['owner'])
    operation = payload['action']
    if operation == 'trash-list':
        items = []
        for child in sorted(root.iterdir(), key=lambda p: p.name):
            if not re.fullmatch(r'[a-f0-9]{32}', child.name):
                continue
            try:
                entry, meta = trash_entry(root, child.name)
                if not os.path.lexists(entry / 'content'):
                    continue
                items.append(dict(meta, id=child.name))
            except (ValueError, OSError):
                continue
        return {'items': sorted(items, key=lambda x: x['deletedAt'], reverse=True)}
    if operation == 'trash':
        source = writable_path(payload.get('path'))
        if root.parent == source or root.parent in source.parents or source in root.parents:
            raise ValueError("不能将回收站或其父目录移入回收站")
        info = source.lstat()
        key = uuid.uuid4().hex
        entry = root / key
        entry.mkdir(mode=0o700)
        meta = {'path': str(source), 'name': source.name, 'size': info.st_size, 'directory': stat.S_ISDIR(info.st_mode), 'deletedAt': datetime.datetime.now(datetime.timezone.utc).isoformat()}
        try:
            (entry / 'info.json').write_text(json.dumps(meta), encoding='utf8')
            os.rename(source, entry / 'content')
        except OSError:
            shutil.rmtree(entry)
            raise ValueError("移入回收站失败；请检查权限，文件与主目录需位于同一文件系统")
        return dict(meta, id=key)
    entry, meta = trash_entry(root, payload.get('id'))
    if operation == 'trash-restore':
        destination = writable_path(meta['path'])
        if os.path.lexists(destination):
            raise ValueError("原位置已有同名文件，请先重命名冲突文件后再还原")
        if not destination.parent.is_dir():
            raise ValueError("原目录不存在，请先创建原目录后再还原")
        os.rename(entry / 'content', destination)
        shutil.rmtree(entry)
        return {'path': str(destination)}
    if operation == 'trash-delete':
        shutil.rmtree(entry)
        return {'deleted': True}
    raise ValueError("不支持的回收站操作")


def search_files(payload):
    root = path_value(payload.get('path'))
    query = payload.get('query')
    if not isinstance(query, str) or not 1 <= len(query.strip()) <= 100:
        raise ValueError("请输入 1 至 100 字符搜索词")
    query = query.casefold()
    items, scanned, skipped = [], 0, []
    started = time.monotonic()
    for directory, dirs, files in os.walk(root, followlinks=False, onerror=lambda e: skipped.append(str(e.filename))):
        dirs[:] = [name for name in dirs if name != '.devops-captain-trash']
        for name in dirs + files:
            scanned += 1
            if query in name.casefold():
                p = Path(directory) / name
                try:
                    info = p.lstat()
                    items.append({'path': str(p), 'name': name, 'directory': stat.S_ISDIR(info.st_mode), 'size': info.st_size, 'modifiedAt': info.st_mtime})
                except OSError:
                    pass
            if len(items) >= 500 or scanned >= 20000 or time.monotonic() - started > 10:
                return {'items': items, 'truncated': True, 'skipped': len(skipped)}
    return {'items': items, 'truncated': False, 'skipped': len(skipped)}


def archive_members(archive):
    """Validate every member before writing anything; never extract links/devices."""
    members = archive.infolist() if isinstance(archive, zipfile.ZipFile) else archive.getmembers()
    if len(members) > MAX_FILES:
        raise ValueError("压缩包超过 10000 个条目")
    total, seen = 0, set()
    for member in members:
        zipped = isinstance(member, zipfile.ZipInfo)
        name = member.orig_filename if zipped else member.name
        if not zipped and name in ('.', './') and member.isdir():
            continue
        p = PurePosixPath(name)
        if p.is_absolute() or '..' in p.parts or chr(92) in name or chr(0) in name or not p.parts or ':' in p.parts[0]:
            raise ValueError("压缩包包含不安全路径")
        if zipped:
            mode = member.external_attr >> 16
            if stat.S_ISLNK(mode) or member.flag_bits & 1:
                raise ValueError("不支持符号链接或加密压缩包")
            size, directory = member.file_size, member.is_dir()
        else:
            if not (member.isfile() or member.isdir()):
                raise ValueError("压缩包包含链接或设备文件")
            size, directory = member.size, member.isdir()
        if str(p) in seen:
            raise ValueError("压缩包存在重复路径")
        seen.add(str(p))
        total += size
        if total > MAX_BYTES:
            raise ValueError("解压后大小超过 1 GiB")
        yield member, p, directory, size


def extract_archive(payload):
    source = path_value(payload.get('path'))
    destination = writable_path(payload.get('target'))
    if os.path.lexists(destination):
        raise ValueError("解压目标必须是尚不存在的新目录")
    opener = zipfile.ZipFile if zipfile.is_zipfile(source) else tarfile.open
    with opener(source, 'r') as archive:
        members = list(archive_members(archive))
        staging = Path(tempfile.mkdtemp(prefix='.captain-extract-', dir=destination.parent))
        try:
            for member, relative, directory, expected_size in members:
                target = staging.joinpath(*relative.parts)
                if directory:
                    target.mkdir(parents=True, exist_ok=True)
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                reader = archive.open(member) if isinstance(archive, zipfile.ZipFile) else archive.extractfile(member)
                with reader, target.open('xb') as writer:
                    written = 0
                    while True:
                        chunk = reader.read(1024 * 1024)
                        if not chunk:
                            break
                        written += len(chunk)
                        if written > expected_size:
                            raise ValueError("压缩条目实际大小超出声明")
                        writer.write(chunk)
            if os.path.lexists(destination):
                raise ValueError("目标目录已被其他操作创建")
            os.rename(staging, destination)
        finally:
            if staging.exists():
                shutil.rmtree(staging)
    return {'path': str(destination), 'count': len(members)}


def compress_files(payload):
    values = payload.get('paths')
    if not isinstance(values, list) or not 1 <= len(values) <= 100:
        raise ValueError("请选择 1 至 100 个路径")
    sources = [path_value(value) for value in values]
    destination = writable_path(payload.get('target'))
    if destination.suffix.lower() != '.zip' or os.path.lexists(destination):
        raise ValueError("目标必须是尚不存在的 .zip 文件")
    if len({p.name for p in sources}) != len(sources):
        raise ValueError("所选路径存在相同名称")
    entries, total = [], 0
    for source in sources:
        if source == destination or source in destination.parents:
            raise ValueError("压缩输出不能位于源目录内")
        candidates = [source]
        if source.is_dir() and not source.is_symlink():
            for directory, dirs, files in os.walk(source, followlinks=False):
                candidates.extend(Path(directory) / name for name in dirs + files)
                if len(candidates) > MAX_FILES:
                    raise ValueError("压缩条目超过 10000 个")
        for p in candidates:
            info = p.lstat()
            if not (stat.S_ISREG(info.st_mode) or stat.S_ISDIR(info.st_mode)):
                raise ValueError("压缩不支持链接或设备文件")
            total += info.st_size
            entries.append((p, str(p.relative_to(source.parent))))
            if total > MAX_BYTES or len(entries) > MAX_FILES:
                raise ValueError("压缩输入超过 1 GiB 或 10000 个条目")
    created = False
    try:
        with destination.open('xb') as stream:
            created = True
            with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
                for p, name in entries:
                    archive.write(p, name)
    except Exception:
        if created and destination.is_file():
            destination.unlink()
        raise
    return {'path': str(destination), 'count': len(entries)}


def download_url(payload):
    url = payload.get('url', '')
    parts = urllib.parse.urlsplit(url)
    if parts.scheme not in ('http', 'https') or not parts.hostname or parts.username or parts.password or len(url) > 4096:
        raise ValueError("请输入不含账号密码的 HTTP / HTTPS 下载地址")
    destination = writable_path(payload.get('target'))
    if os.path.lexists(destination):
        raise ValueError("目标文件已存在")
    size = 0
    created = False
    try:
        with urllib.request.urlopen(url, timeout=10) as response:
            with destination.open('xb') as writer:
                created = True
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    size += len(chunk)
                    if size > 100 * 1024 * 1024:
                        raise ValueError("远程下载超过 100 MiB")
                    writer.write(chunk)
    except Exception:
        if created:
            destination.unlink(missing_ok=True)
        raise
    return {'path': str(destination), 'size': size}


def dispatch(payload):
    action = payload.get('action')
    if action in ('trash', 'trash-list', 'trash-restore', 'trash-delete'):
        return trash_operation(payload)
    functions = {'search': search_files, 'compress': compress_files, 'extract': extract_archive, 'download': download_url}
    if action not in functions:
        raise ValueError("不支持的文件操作")
    return functions[action](payload)


if __name__ == '__main__':
    try:
        data = json.loads(base64.b64decode(sys.argv[1]))
        print(json.dumps({'data': dispatch(data)}, ensure_ascii=False))
    except Exception as error:
        print(json.dumps({'error': str(error)}, ensure_ascii=False))
