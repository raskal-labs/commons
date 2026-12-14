"""Bounded, offline reproduction using existing tools. Stops on first failed command.
No installs, secondary agents, automatic retries, integration or live systems.
"""
import argparse, os, subprocess, sys, json, hashlib, datetime
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/avatars/founder-candidate-v4';PRIVATE=ROOT/'.private-founder-v4'
parser=argparse.ArgumentParser();parser.add_argument('--build',action='store_true');parser.add_argument('--render',action='store_true');parser.add_argument('--web',action='store_true');args=parser.parse_args()
logs=PRIVATE/'logs'/('reproduce-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ'));logs.mkdir(parents=True)
env=os.environ.copy()
for key,name in [('XDG_DATA_HOME','godot-data'),('XDG_CONFIG_HOME','godot-config'),('XDG_CACHE_HOME','godot-cache')]:env[key]=str(PRIVATE/name)
blender=env.get('COMMONS_BLENDER','/usr/bin/blender');godot=env.get('COMMONS_GODOT','/var/tmp/commons-build.4xrN1C/godot')
steps=[]
def run(name,cmd):
 print(name,flush=True)
 with (logs/(name+'.log')).open('w') as log:result=subprocess.run(cmd,cwd=ROOT,env=env,stdout=log,stderr=subprocess.STDOUT)
 steps.append({'name':name,'command':cmd,'exitCode':result.returncode,'log':str((logs/(name+'.log')).relative_to(ROOT))})
 (logs/'steps.json').write_text(json.dumps(steps,indent=2)+'\n')
 if 'SCRIPT ERROR:' in (logs/(name+'.log')).read_text() or 'Traceback (most recent call last):' in (logs/(name+'.log')).read_text():raise SystemExit('Script failure in '+name+'; see private log.')
 if result.returncode:raise SystemExit('Failed '+name+'; see private log. No retry performed.')
def blend(name,script,*extra):run(name,[blender,'-b','-t','2','--python-exit-code','1','--python','tools/founder-art-v4/'+script,*extra])
if args.build:blend('build','build_founders.py')
run('binary',[sys.executable,'tools/founder-art-v4/check_assets.py'])
blend('source','check_source.py');blend('parity','check_export_parity.py');blend('clearance','check_clearance.py')
run('import',[godot,'--headless','--path',str(OUT),'--editor','--import','--quit'])
for name in ['import','palette','callbacks']:run('fixture-'+name,[godot,'--headless','--path',str(OUT),'--script','res://fixture/test_'+name+'.gd'])
for name in ['server/contracts.test.js','server/event-log.test.js','server/tv-launcher.test.js','tools/interface.test.mjs']:run('node-'+Path(name).stem,['node',name])
if args.web:
 (PRIVATE/'web').mkdir(exist_ok=True)
 run('web-export',[godot,'--headless','--path',str(OUT),'--export-release','Web Review',str(PRIVATE/'web/index.html')])
 run('packed-startup',[godot,'--headless','--main-pack',str(PRIVATE/'web/index.pck'),'--quit-after','60'])
if args.render:
 blend('render','render_review.py','--','all')
 run('sheets',[sys.executable,'tools/founder-art-v4/make_review_sheets.py'])
snapshot={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((OUT/'export').glob('*.glb'))}
(OUT/'validation-run.json').write_text(json.dumps({'status':'Verified','steps':steps,'assetSha256':snapshot,'note':'Headless logical/import checks and optional offline Web packaging; no graphical/device acceptance'},indent=2)+'\n')
run('manifest',[sys.executable,'tools/founder-art-v4/write_manifest.py'])
print('PASS; logs: '+str(logs.relative_to(ROOT)))
