#!/usr/bin/env python3
"""Offline checks, packages and additive patch replacement. No acquisition or retry."""
from pathlib import Path
import hashlib, json, os, shutil, subprocess, sys, zipfile
PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT.parent
EVIDENCE = Path(os.environ.get('SCOUTER_EVIDENCE', str(ROOT / '.review/scouter-os/final-02'))).resolve()
if not EVIDENCE.is_relative_to(ROOT):
    raise SystemExit('Evidence must remain inside assigned workspace')
GODOT = '/lab/commons-toolchain/bin/godot'
ENV = dict(os.environ, XDG_DATA_HOME=str(EVIDENCE/'xdg-data'),
           XDG_CONFIG_HOME=str(EVIDENCE/'xdg-config'), XDG_CACHE_HOME=str(EVIDENCE/'xdg-cache'),
           TMPDIR=str(EVIDENCE/'artifacts'))
RESULTS = []

def run(name, args, timeout=120):
    env = dict(ENV)
    # Private user data plus a read-only symlink to the exact matching template.
    # Godot export also initializes user://; a literal shared XDG root is read-only.
    try:
        result = subprocess.run(args, cwd=ROOT, env=env, capture_output=True, timeout=timeout)
        output = result.stdout+result.stderr
        code = result.returncode
    except subprocess.TimeoutExpired as error:
        output=(error.stdout or b'')+(error.stderr or b'')+b'\nTIMEOUT; no retry\n'
        code=124
    (EVIDENCE/'logs'/f'{name}.log').write_bytes(output)
    item={'name':name,'argv':args,'exit':code,'log':str((EVIDENCE/'logs'/f'{name}.log').relative_to(ROOT)),
          'xdg_data_home':env['XDG_DATA_HOME']}
    RESULTS.append(item)
    print(name, code, flush=True)
    return code == 0 and b'SCRIPT ERROR' not in output and b'Parse Error' not in output

def filehash(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def package(path):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as archive:
        for file in sorted((PROJECT/'addons').rglob('*')):
            if file.is_file(): archive.write(file,file.relative_to(PROJECT))

def main():
    for directory in ['logs','artifacts','xdg-config','xdg-cache','xdg-data/godot']:
        (EVIDENCE/directory).mkdir(parents=True,exist_ok=True)
    templates=EVIDENCE/'xdg-data/godot/export_templates'
    if not templates.exists(): templates.symlink_to('/lab/commons-toolchain/xdg-data/godot/export_templates')
    ok = run('import-final',[GODOT,'--headless','--editor','--path',str(PROJECT),'--import'])
    ok = run('addon-tests-final',[GODOT,'--headless','--path',str(PROJECT),'--script','res://tests/run.gd']) and ok
    for variant in ['field','lab']:
        ok=run('startup-'+variant,[GODOT,'--headless','--path',str(PROJECT),'--quit-after','10','--','--host='+variant]) and ok
    # Reinstall actual package, then an explicitly synthetic compatible patch into a copy.
    baseline=EVIDENCE/'artifacts/scouter-os-1.0.0.zip'
    package(baseline)
    upgrade=EVIDENCE/'upgrade-host'
    if upgrade.exists():
        raise SystemExit('Refusing to overwrite prior upgrade evidence; use a fresh evidence directory')
    shutil.copytree(PROJECT,upgrade,ignore=shutil.ignore_patterns('.godot','addons'))
    host_hashes={str(p.relative_to(upgrade)):filehash(p) for p in (upgrade/'demo').rglob('*') if p.is_file()}
    with zipfile.ZipFile(baseline) as archive: archive.extractall(upgrade)
    ok=run('replacement-baseline-import',[GODOT,'--headless','--editor','--path',str(upgrade),'--import']) and ok
    ok=run('replacement-baseline-tests',[GODOT,'--headless','--path',str(upgrade),'--script','res://tests/run.gd']) and ok
    patch=EVIDENCE/'artifacts/scouter-os-1.0.1-synthetic.zip'
    with zipfile.ZipFile(baseline) as source, zipfile.ZipFile(patch,'w',zipfile.ZIP_DEFLATED) as dest:
        for name in source.namelist():
            data=source.read(name)
            if name.endswith('/api.gd'): data=data.replace(b'VERSION := "1.0.0"',b'VERSION := "1.0.1"')+b'\nconst SYNTHETIC_ADDITIVE_PATCH := true\n'
            if name.endswith('/plugin.cfg'): data=data.replace(b'version="1.0.0"',b'version="1.0.1"')
            dest.writestr(name,data)
    shutil.rmtree(upgrade/'addons') # Only the disposable test copy, never a worktree.
    with zipfile.ZipFile(patch) as archive: archive.extractall(upgrade)
    ok=run('replacement-patch-import',[GODOT,'--headless','--editor','--path',str(upgrade),'--import']) and ok
    ok=run('replacement-patch-tests',[GODOT,'--headless','--path',str(upgrade),'--script','res://tests/run.gd']) and ok
    unchanged=all(filehash(upgrade/name)==digest for name,digest in host_hashes.items())
    RESULTS.append({'name':'upgrade-host-files-unchanged','passed':unchanged,'files':len(host_hashes),'hashes':host_hashes})
    ok=unchanged and ok
    web=EVIDENCE/'artifacts/web'
    web.mkdir(exist_ok=True)
    ok=run('standalone-web-export',[GODOT,'--headless','--path',str(PROJECT),'--export-release','Web',str(web/'index.html')]) and ok
    ok=run('packaged-startup',[GODOT,'--headless','--main-pack',str(web/'index.pck'),'--quit-after','10']) and ok
    # Tests remain external and are development-only; exercise same exported runtime bytes.
    ok=run('packaged-tests',[GODOT,'--headless','--main-pack',str(web/'index.pck'),'--script',str(PROJECT/'tests/run.gd')]) and ok
    ok=run('pack-boundary',[GODOT,'--headless','--main-pack',str(web/'index.pck'),'--script',str(PROJECT/'tests/pack_probe.gd')]) and ok
    (EVIDENCE/'artifacts/checks.json').write_text(json.dumps({'passed':ok,'results':RESULTS},indent=2)+'\n')
    artifacts={str(p.relative_to(EVIDENCE)):filehash(p) for p in (EVIDENCE/'artifacts').rglob('*') if p.is_file()}
    (EVIDENCE/'artifacts/SHA256SUMS').write_text(''.join(f'{digest}  {name}\n' for name,digest in sorted(artifacts.items())))
    return 0 if ok else 1
if __name__=='__main__':sys.exit(main())
