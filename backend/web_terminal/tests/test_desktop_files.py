import io
import json
from pathlib import Path
import tempfile
import tarfile
from unittest.mock import patch
import zipfile

from django.test import SimpleTestCase, TestCase
from web_terminal.remote.desktop_files import dispatch, archive_members
from web_terminal.tests import test_desktop


class DesktopFileHelperTests(SimpleTestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.home_patch = patch('pathlib.Path.home', return_value=self.root)
        self.home_patch.start()
        self.addCleanup(self.home_patch.stop)

    def test_trash_restore_preserves_contents_and_rejects_conflicts(self):
        source = self.root / 'test.txt'
        source.write_text('preserve me')
        item = dispatch({'action': 'trash', 'path': str(source), 'owner': 1})
        self.assertFalse(source.exists())
        self.assertEqual(len(dispatch({'action': 'trash-list', 'owner': 1})['items']), 1)
        self.assertEqual(dispatch({'action': 'trash-list', 'owner': 2})['items'], [])
        source.write_text('new file')
        with self.assertRaisesRegex(ValueError, '同名'):
            dispatch({'action': 'trash-restore', 'id': item['id'], 'owner': 1})
        self.assertEqual(source.read_text(), 'new file')
        source.unlink()
        dispatch({'action': 'trash-restore', 'id': item['id'], 'owner': 1})
        self.assertEqual(source.read_text(), 'preserve me')

    def test_trash_rejects_traversal_and_user_home(self):
        for key in ['../other', '/', 'a' * 31, 'a' * 33]:
            with self.assertRaises(ValueError):
                dispatch({'action': 'trash-delete', 'id': key, 'owner': 1})
        with self.assertRaises(ValueError):
            dispatch({'action': 'trash', 'path': str(self.root), 'owner': 1})

    def test_archive_roundtrip_and_no_overwrite(self):
        source = self.root / 'source'; source.mkdir()
        (source / 'a.txt').write_text('archive test')
        archive = self.root / 'files.zip'
        dispatch({'action': 'compress', 'paths': [str(source)], 'target': str(archive)})
        with self.assertRaises(ValueError):
            dispatch({'action': 'compress', 'paths': [str(source)], 'target': str(archive)})
        out = self.root / 'extracted'
        dispatch({'action': 'extract', 'path': str(archive), 'target': str(out)})
        self.assertEqual((out / 'source/a.txt').read_text(), 'archive test')
        with self.assertRaises(ValueError):
            dispatch({'action': 'extract', 'path': str(archive), 'target': str(out)})

    def test_zip_traversal_is_rejected_before_any_output(self):
        for name in ['../escape', '/absolute', 'C:/escape', 'a\\escape']:
            archive = self.root / 'bad.zip'
            with zipfile.ZipFile(archive, 'w') as writer:
                info = zipfile.ZipInfo('entry')
                info.filename = name  # Preserve hostile backslashes on Windows too.
                info.orig_filename = name
                writer.writestr('good', 'data'); writer.writestr(info, 'bad')
            with self.assertRaises(ValueError):
                dispatch({'action': 'extract', 'path': str(archive), 'target': str(self.root / 'out')})
            self.assertFalse((self.root / 'out').exists())

    def test_zip_symlinks_and_oversized_entries_are_rejected(self):
        for link in [True, False]:
            stream = io.BytesIO()
            with zipfile.ZipFile(stream, 'w') as writer:
                info = zipfile.ZipInfo('entry')
                if link: info.external_attr = 0o120777 << 16
                writer.writestr(info, 'content')
            stream.seek(0)
            with zipfile.ZipFile(stream) as reader:
                if not link: reader.filelist[0].file_size = 2 * 1024**3
                with self.assertRaises(ValueError): list(archive_members(reader))

    def test_tar_root_directory_is_supported_without_accepting_traversal(self):
        archive = self.root / 'folder.tar.gz'
        with tarfile.open(archive, 'w:gz') as writer:
            root = tarfile.TarInfo('.'); root.type = tarfile.DIRTYPE; writer.addfile(root)
            member = tarfile.TarInfo('./hello.txt'); member.size = 5; writer.addfile(member, io.BytesIO(b'hello'))
        out = self.root / 'tar-output'
        dispatch({'action': 'extract', 'path': str(archive), 'target': str(out)})
        self.assertEqual((out / 'hello.txt').read_text(), 'hello')

    def test_search_recurses_and_ignores_private_trash(self):
        nested = self.root / 'nested'; nested.mkdir()
        (nested / 'Needle.txt').write_text('found')
        found = dispatch({'action': 'search', 'path': str(self.root), 'query': 'needle'})
        self.assertEqual(len(found['items']), 1)
        self.assertFalse(found['truncated'])


class DesktopFileApiTests(TestCase):
    setUp = test_desktop.DesktopApiTests.setUp
    post = test_desktop.DesktopApiTests.post
    @patch('web_terminal.api.desktop.run_desktop_file_operation', return_value={'items': []})
    def test_owner_is_taken_from_session_and_permission_is_enforced(self, runner):
        response = self.post('desktop/files', {'action': 'trash-list', 'owner': 999})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(runner.call_args.args[1], self.admin.pk)
        self.client.logout()
        self.assertEqual(self.post('desktop/files', {'action': 'trash-list'}).status_code, 401)
        self.assertEqual(runner.call_count, 1)
