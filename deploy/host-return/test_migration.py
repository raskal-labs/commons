"""Disposable offline safety tests; never calls systemctl/pct/ip/nft or live state."""
import json
import os
from pathlib import Path
import sqlite3
import shutil
import subprocess
import tempfile
import unittest

import migration as m


class MigrationTests(unittest.TestCase):
    def setUp(self):
        review = m.ROOT / '.review'
        review.mkdir(exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(prefix='host-return-test-', dir=review)
        self.root = Path(self.tmp.name)
        self.bundle = self.root / 'bundle'
        self.bundle.mkdir()
        for name in m.REQUIRED:
            path = self.bundle / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(('synthetic fixture ' + name).encode())
        (self.bundle / 'metadata/REVISION').write_text(m.LIVE + '\n')
        self.pin = self.seal()
        self.evidence = {'release': m.LIVE, 'stream_ip': '10.64.0.253',
                         'input_names': ['Synthetic Sunshine Gamepad'],
                         'stage_sha256': 'a' * 64, 'host_uid': 999,
                         'host_gid': 999, 'ct_mapped_uid': 100999, 'ct_mapped_gid': 100999,
                         **dict.fromkeys(m.GATES, True)}

    def tearDown(self):
        self.tmp.cleanup()

    def seal(self):
        files = {k: v for k, v in m.inventory(self.bundle).items() if k != 'release.json'}
        (self.bundle / 'release.json').write_text(json.dumps({'release': m.LIVE, 'files': files}))
        return m.digest(self.bundle / 'release.json')

    def stage(self):
        return m.stage(self.bundle, self.root / 'stage', self.pin,
                       self.evidence['stream_ip'], self.evidence['input_names'])

    def test_idempotent_exact_stage(self):
        first = self.stage()
        self.assertEqual(first, self.stage())
        self.assertEqual(m.inventory(self.bundle), m.inventory(self.root / 'stage/release'))
        route = (self.root / 'stage/config/commons-tv.caddy.fragment').read_text()
        self.assertIn('remote_ip 10.64.0.253/32', route)
        self.assertNotIn('remote_ip 10.64.0.4', route)
        self.assertIn('path /tv/*', route)
        self.assertIn('forward_auth', route)

    def test_corrupt_release_and_extra_file_rejected(self):
        (self.bundle / 'web/index.pck').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.stage()
        self.pin = self.seal()
        (self.bundle / 'extra').write_bytes(b'not manifested')
        with self.assertRaises(ValueError):
            self.stage()

    def test_wrong_release_or_pin_rejected(self):
        self.pin = '0' * 64
        with self.assertRaises(ValueError):
            self.stage()
        manifest = self.bundle / 'release.json'
        data = json.loads(manifest.read_text())
        data['release'] = m.BASE
        manifest.write_text(json.dumps(data))
        self.pin = m.digest(manifest)
        with self.assertRaises(ValueError):
            self.stage()

    def test_symlink_and_private_manifest_rejected(self):
        (self.bundle / 'web/alias').symlink_to('index.html')
        with self.assertRaises(ValueError):
            self.stage()
        (self.bundle / 'web/alias').unlink()
        (self.bundle / 'runtime/commons.sqlite').write_bytes(b'synthetic private sentinel')
        self.pin = self.seal()
        with self.assertRaises(ValueError):
            self.stage()

    def test_destination_drift_preserved(self):
        self.stage()
        path = self.root / 'stage/config/hosts'
        path.write_text('operator edit')
        with self.assertRaises(ValueError):
            self.stage()
        self.assertEqual(path.read_text(), 'operator edit')

    def test_workspace_and_source_overlap_rejected(self):
        with self.assertRaises(ValueError):
            m.inside('/bank/commons/live')
        with self.assertRaises(ValueError):
            m.stage(self.bundle, self.bundle / 'stage', self.pin, '10.64.0.253', ['Virtual'])

    def test_no_host_or_ct_trust_or_udev_wildcards(self):
        for ip in ('10.64.0.4', '10.64.0.214', '10.64.0.202', '10.64.0.1', '10.65.0.9'):
            with self.assertRaises(ValueError):
                m.validate_identity(ip, ['Virtual'])
        for name in ('*', 'Sunshine?', 'bad"', 'bad\\', 'bad\nname'):
            with self.assertRaises(ValueError):
                m.validate_identity('10.64.0.253', [name])

    def test_every_acceptance_gate_fails_closed(self):
        for phase in ('cutover', 'rollback'):
            for gate in m.GATES:
                with self.subTest(phase=phase, gate=gate), self.assertRaises(ValueError):
                    m.plan(phase, {**self.evidence, gate: False})
            with self.assertRaises(ValueError):
                m.plan(phase, {**self.evidence, 'ct_mapped_uid': None})

    def test_plans_order_fence_snapshot_ownership_start(self):
        for phase, target, owner in (('cutover', 'GameCube', '999:999'), ('rollback', 'CT108', '100999:100999')):
            plan = m.plan(phase, self.evidence)
            self.assertFalse(plan['automatic_execution'])
            steps = plan['steps']
            fence = next(i for i, s in enumerate(steps) if 'Fence both' in s['action'])
            checkpoint = next(i for i, s in enumerate(steps) if 'Snapshot CURRENT' in s['action'])
            ownership = next(i for i, s in enumerate(steps) if s['argv'] and s['argv'][0] == 'chown')
            start = next(i for i, s in enumerate(steps) if s['argv'] == ['systemctl', 'start', 'commons-live.service'])
            self.assertLess(fence, checkpoint)
            self.assertLess(checkpoint, ownership)
            self.assertLess(ownership, start)
            self.assertEqual(steps[ownership]['argv'][2], owner)
            self.assertEqual(steps[start]['target'], target)

    def test_existing_snapshot_helper_wal_restore_and_latest_rollback(self):
        # Stub ONLY service-state observation. All DB/backup/hash operations use
        # the repository helper, real sqlite3, and this synthetic WAL-backed DB.
        bindir = self.root / 'bin'
        bindir.mkdir()
        fake = bindir / 'systemctl'
        fake.write_text('#!/bin/sh\ncase "$*" in *MainPID*) echo 0;; *ActiveState*) echo inactive;; *) exit 2;; esac\n')
        fake.chmod(0o700)
        env = {**os.environ, 'PATH': str(bindir) + ':' + os.environ['PATH']}
        state = self.root / 'state'
        state.mkdir()
        (state / 'captures').mkdir()
        media = state / 'captures/preserved.jpg'
        media.write_bytes(b'synthetic capture bytes')
        db = sqlite3.connect(state / 'commons.sqlite')
        db.execute('pragma journal_mode=wal')
        db.execute('create table characters(id text primary key, revision integer)')
        db.execute("insert into characters values ('stable-founder-id', 1)")
        db.commit()
        for revision, name in ((1, 'cutover-checkpoint'), (2, 'rollback-current-checkpoint')):
            if revision == 2:
                db.execute('update characters set revision=2')
                db.commit()
            output = self.root / name
            result = subprocess.run(['sh', str(m.ROOT / 'deploy/live-snapshot.sh'),
                                     'synthetic.service', str(state / 'commons.sqlite'), str(output)],
                                    env=env, capture_output=True, text=True)
            if result.returncode and 'preserving permissions' in result.stderr and 'Invalid argument' in result.stderr:
                db.close()
                self.skipTest('Runner filesystem rejects existing helper cp -a permission preservation; supervisor must rehearse on target filesystem')
            self.assertEqual(result.returncode, 0, result.stderr)
            with sqlite3.connect(output / 'commons.sqlite') as restored:
                self.assertEqual(restored.execute('pragma integrity_check').fetchone()[0], 'ok')
                self.assertEqual(restored.execute('select * from characters').fetchone(), ('stable-founder-id', revision))
            self.assertEqual(m.digest(media), m.digest(output / 'captures/preserved.jpg'))
        db.close()
        # Snapshot helper rejects an existing checkpoint rather than replacing it.
        repeated = subprocess.run(['sh', str(m.ROOT / 'deploy/live-snapshot.sh'),
                                  'synthetic.service', str(state / 'commons.sqlite'), str(output)],
                                 env=env, capture_output=True)
        self.assertNotEqual(repeated.returncode, 0)

    def test_sqlite_backup_preserves_wal_and_post_cutover_writes(self):
        state = self.root / 'synthetic-state'
        state.mkdir()
        media = state / 'capture.jpg'
        media.write_bytes(b'fixture capture')
        source = sqlite3.connect(state / 'world.sqlite')
        try:
            source.execute('pragma journal_mode=wal')
            source.execute('create table characters(id text primary key, revision integer)')
            source.execute("insert into characters values ('stable-id',1)")
            source.commit()
            for revision, phase in ((1, 'cutover'), (2, 'rollback')):
                source.execute('update characters set revision=?', (revision,))
                source.commit()
                checkpoint = self.root / phase
                checkpoint.mkdir()
                with sqlite3.connect(checkpoint / 'world.sqlite') as target:
                    source.backup(target)
                    self.assertEqual(target.execute('pragma integrity_check').fetchone()[0], 'ok')
                    self.assertEqual(target.execute('pragma foreign_key_check').fetchall(), [])
                    self.assertEqual(target.execute('select * from characters').fetchone(), ('stable-id', revision))
                shutil.copyfile(media, checkpoint / 'capture.jpg')
                self.assertEqual(m.digest(media), m.digest(checkpoint / 'capture.jpg'))
            self.assertNotEqual(m.digest(self.root / 'cutover/world.sqlite'), m.digest(self.root / 'rollback/world.sqlite'))
        finally:
            source.close()

    def test_snapshot_helper_refuses_active_writer_before_output(self):
        bindir = self.root / 'fence-bin'
        bindir.mkdir()
        fake = bindir / 'systemctl'
        fake.write_text('#!/bin/sh\necho 1234\n')
        fake.chmod(0o700)
        env = {**os.environ, 'PATH': str(bindir) + ':' + os.environ['PATH']}
        output = self.root / 'must-not-exist'
        result = subprocess.run(['sh', str(m.ROOT / 'deploy/live-snapshot.sh'),
                                 'synthetic.service', str(self.root / 'not-a-live-db'), str(output)],
                                env=env, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(output.exists())


if __name__ == '__main__':
    unittest.main()
