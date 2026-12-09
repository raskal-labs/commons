"""Verify and install only the already staged, authorized offline inputs."""
from pathlib import Path
import hashlib, subprocess, zipfile, shutil
ROOT=Path(__file__).resolve().parents[2];PRIVATE=ROOT/'.private-mpfb'
EXPECTED='d0a32e57a7f915cb2f2b95410e2117648c7bbb7e'
assert subprocess.check_output(['git','-C',str(PRIVATE/'upstream/mpfb2'),'rev-parse','HEAD'],text=True).strip()==EXPECTED
for path,digest in [('reference/faces.webp','35df1ba259909fc57afe765dce000dfd5cc0e85b640ee88d108cb00ece645e2c'),('upstream/system-assets.zip','b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107')]:
 assert hashlib.sha256((PRIVATE/path).read_bytes()).hexdigest()==digest,path
profile=PRIVATE/'profile';data=profile/'data';data.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(PRIVATE/'upstream/system-assets.zip') as z:
 assert z.testzip() is None
 for n in z.namelist():assert (data/n).resolve().is_relative_to(data.resolve()),n
 if not (data/'eyes/high-poly/high-poly.mhclo').is_file():z.extractall(data)
 # Verify extracted bytes rather than trusting a partial prior installation.
 for info in z.infolist():
  if not info.is_dir():assert hashlib.sha256((data/info.filename).read_bytes()).digest()==hashlib.sha256(z.read(info)).digest(),info.filename
repo=profile/'blender/extensions/offline';repo.mkdir(parents=True,exist_ok=True)
link=repo/'mpfb'
if not link.exists():link.symlink_to('../../../../upstream/mpfb2/src/mpfb',target_is_directory=True)
assert link.resolve()==(PRIVATE/'upstream/mpfb2/src/mpfb').resolve()
for p in ['config','cache','logs','blender/config']:(profile/p).mkdir(parents=True,exist_ok=True)
notices=PRIVATE/'output/licenses';notices.mkdir(parents=True,exist_ok=True)
for name in ['LICENSE.md','LICENSE.ASSETS.md','LICENSE.CODE.md']:
 shutil.copyfile(PRIVATE/'upstream/mpfb2'/name,notices/name)
print('Verified staged MPFB pin, archive CRC, extracted bytes and private reference hash. No network acquisition.')
