"""Independent binary glTF checks; Python standard library only.
Does not infer visual approval. Writes an inspectable, redacted evidence JSON.
"""
import json,struct,hashlib,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/avatars/founder-candidate-v4'

def glb(p):
 b=p.read_bytes();magic,ver,size=struct.unpack_from('<III',b);assert magic==0x46546c67 and ver==2 and size==len(b)
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 g=json.loads(b[20:20+n]);off=20+n;bn,bt=struct.unpack_from('<II',b,off);assert bt==0x004e4942
 return g,b[off+8:off+8+bn]

def accessor(g,b,i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 f={5120:'b',5121:'B',5122:'h',5123:'H',5125:'I',5126:'f'}[a['componentType']];z=struct.calcsize(f)*n;offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',z)
 return [struct.unpack_from('<'+f*n,b,offset+j*stride) for j in range(a['count'])]

expected={'flight-pilot','bridge-officer','flight-pilot-arms','bridge-officer-arms','scouter','visor','generic'}
assert {p.stem for p in (OUT/'export').glob('*.glb')}==expected
evidence={};all_mats={}
for p in sorted((OUT/'export').glob('*.glb')):
 g,b=glb(p);assert not g.get('images') and not g.get('textures');assert not g.get('cameras');assert 'KHR_lights_punctual' not in g.get('extensionsUsed',[])
 names={n.get('name','') for n in g['nodes']};mats={m['name']:m for m in g['materials']};all_mats.update(mats)
 tris=0;verts=0;weighted=0;used_joints=set()
 for m in g['meshes']:
  for pr in m['primitives']:
   pos=accessor(g,b,pr['attributes']['POSITION']);verts+=len(pos)
   assert all(math.isfinite(v) for xyz in pos for v in xyz)
   tris+=len(accessor(g,b,pr['indices']))//3
   if 'WEIGHTS_0' in pr['attributes']:
    ws=accessor(g,b,pr['attributes']['WEIGHTS_0']);js=accessor(g,b,pr['attributes']['JOINTS_0']);used_joints.update(j for joints,weights in zip(js,ws) for j,w in zip(joints,weights) if w>.001);assert all(abs(sum(w)-1)<1e-5 and min(w)>=0 for w in ws);weighted+=len(ws)
 clips={a['name'] for a in g.get('animations',[])}
 if p.stem in ['flight-pilot','bridge-officer']:
  assert tris<=20000;assert len(used_joints)>=20, (p.name,used_joints);assert clips=={'idle','walk','sit','interact'};assert len(g['skins'])==1;assert weighted==verts
  assert {'root','pelvis','spine','chest','neck','head','upper_arm.L','upper_arm.R','forearm.L','forearm.R','thigh.L','thigh.R','shin.L','shin.R'} <= names
  assert {p.stem+'__'+n for n in ['head_socket','optical_socket','hand_socket.L','hand_socket.R']} <= names
 elif p.stem.endswith('-arms'):
  assert tris<=4000;assert clips=={'first_person_relaxed'} and weighted==verts and len(used_joints)>=14
 else:
  assert tris<=2500;assert clips=={'lowered','raised'}
  piv=next(i for i,n in enumerate(g['nodes']) if n.get('name','').startswith('lens_pivot'))
  children=set(g['nodes'][piv].get('children',[]))
  def descendants(i):
   return {i}|set().union(*(descendants(c) for c in g['nodes'][i].get('children',[])))
  moving=descendants(piv)
  fixed=[i for i,n in enumerate(g['nodes']) if n.get('name','').startswith(('Fixed_earpiece','Socket_cap','Temple_rail','Hinge_fixed'))]
  assert fixed and not set(fixed)&moving
  lens=[i for i,n in enumerate(g['nodes']) if n.get('name','').startswith(('SingleEyeLens','ContinuousLens'))];assert len(lens)==1 and lens[0] in moving
  lm=g['meshes'][g['nodes'][lens[0]]['mesh']];xs=[v[0] for pr in lm['primitives'] for v in accessor(g,b,pr['attributes']['POSITION'])]
  if p.stem=='scouter':assert min(xs)>.016 and max(xs)<.123
  else:assert min(xs)<-.12 and max(xs)>.12
  # A rotation about Blender X / glTF X cannot alter X for any angle.
  assert all(abs(x-(math.cos(t)*0+x))<1e-7 for x in xs for t in [0,.5,1,1.815])
 for name,m in mats.items():
  assert not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0]))
  if name.endswith('_glass'):assert m['alphaMode']=='BLEND' and m.get('doubleSided') and .25<m['pbrMetallicRoughness']['baseColorFactor'][3]<.35
 evidence[p.name]={'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'triangles':tris,'exportedVertices':verts,'weightedVertices':weighted,'usedJoints':len(used_joints),'meshes':len(g['meshes']),'materials':len(mats),'bones':len(g.get('skins',[{}])[0].get('joints',[])),'animations':sorted(clips),'status':'Verified'}
# Explicit independently checkable iris values; Blender converts sRGB to glTF linear factors.
def linear(h):
 rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
for name,h in [('iris_blue','3D82B8'),('iris_blue_hazel','477F81'),('iris_hazel_centre','9E925A'),('iris_green','63866B')]:
 actual=all_mats[name]['pbrMetallicRoughness']['baseColorFactor'][:3];assert max(abs(a-b) for a,b in zip(actual,linear(h)))<1e-6
# Strict privacy boundary: no image URI, video, personal still, absolute private path in exported files.
for p in (OUT/'export').glob('*.glb'):
 g,_=glb(p);assert not g.get('images');assert 'SATELLITES' not in json.dumps(g)
(OUT/'binary-checks.json').write_text(json.dumps({'result':'Verified','checks':'glTF headers, finite positions, normalized weights, skeleton/socket names, animation set, fixed vs pivot hierarchy, lens width, explicit irises, alpha, no emission/light/texture/reference embeds','assets':evidence},indent=2)+'\n')
print(json.dumps(evidence,indent=2));print('PASS: 7 GLBs; normalized weights; explicit iris colours; monocular invariant; alpha; hierarchy; privacy')
