"""Lightweight rig measurement from the saved candidate; no rendering or source edits."""
import bpy,json,sys
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'.private-mpfb/output'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'founders-mpfb-candidate-01.blend'))
config=json.loads(Path(__file__).with_name('presets.json').read_text())
measurements=json.loads((OUT/'measurements.json').read_text())
chars=[]
for cfg in config['characters']:
 ident=cfg['id'];rig=bpy.data.objects[ident+'-rig']
 chars.append((cfg,bpy.data.objects[ident],rig,list(rig.children_recursive)))
sys.argv.append('--no-render')
source=Path(__file__).with_name('author.py').read_text()
source=source[source.index('# Measured upright seated rig fixture.'):source.index('# Export each character independently.')]
exec(compile(source,str(Path(__file__).with_name('author.py')),'exec'))
print('SEATED_MEASUREMENTS',json.dumps({k:{field:value for field,value in v.items() if field.startswith('seated')} for k,v in measurements.items()}))
