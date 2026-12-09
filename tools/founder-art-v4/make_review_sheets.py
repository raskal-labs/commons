"""Lay out actual Blender renders; no generated illustration or reference-media compositing.
Uses installed Pillow, development-only. All sheets and metadata remain private/ignored.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'.private-founder-v4';R=P/'renders';S=P/'sheets';S.mkdir(exist_ok=True)
font=ImageFont.load_default(size=18)
small=ImageFont.load_default(size=14)
def sheet(name,title,items,cols=3,w=360,h=390):
 rows=(len(items)+cols-1)//cols;canvas=Image.new('RGB',(cols*w,rows*(h+30)+65),'#19262b');d=ImageDraw.Draw(canvas);d.text((16,10),title,font=font,fill='#e6e8dc');d.text((16,35),'Actual Blender CPU renders | candidate, resident approval pending | no film stills',font=small,fill='#bccbc8')
 for i,(fn,label) in enumerate(items):
  p=R/(fn+'.png');assert p.exists(),p
  im=Image.open(p).convert('RGB');im.thumbnail((w,h));x=(i%cols)*w+(w-im.width)//2;y=(i//cols)*(h+30)+65
  canvas.paste(im,(x,y));d.text(((i%cols)*w+10,y+h+5),label,font=small,fill='#e6e8dc')
 canvas.save(S/(name+'.jpg'),quality=90)
for id,label in [('flight-pilot','James - Flight Pilot'),('bridge-officer','Stephen - Bridge Officer')]:
 sheet(id+'-body',label+' | turntable and rig',[(id+'-'+view,view) for view in ['front','side','back','three-quarter','seated','walk']],3,320,425)
 sheet(id+'-face-hands',label+' | eyes, matching arms and hands',[(id+'-'+v,v) for v in ['face','eyes','hands','first-person','first-person-overview','interact']],3,360,360)
 sheet(id+'-optical-clearance',label+' | side hinge / seated fit',[(id+'-'+v,v) for v in ['optical-side-up','optical-side-down','optical-seated-up','optical-seated-down']],2,400,400)
 sheet(id+'-optical',label+' | identical source geometry, fixed earpiece',[(id+'-'+v,v) for v in ['face','optical-up','optical-down','face','generic-optical-up','generic-optical-down']],3,360,360)
sheet('comparison','Founder proportions / seating / same-source first-person',[(id+'-'+v,label+' / '+v) for v in ['front','seated','first-person'] for id,label in [('flight-pilot','James'),('bridge-officer','Stephen')]],2,400,480)
sheet('equipment','Single-eye pink / full-width teal / neutral',[(k+'-presentation',k+' same source for inventory/world/reveal') for k in ['scouter','visor','generic']],3,400,360)
for id,label in [('flight-pilot','James'),('bridge-officer','Stephen')]:
 sheet(id+'-palettes',label+' | original + dark + field / matching arms (Blender previews)',[(id+'-palette-'+str(i)+'-'+v,['film-default','coordinated-dark','field'][i]+' / '+v) for v in ['front','first-person'] for i in range(3)],3,360,390)
# Compare the actual retained preliminary render sheet with the final rendered source.
preliminary=Image.open(P/'approved-preliminary-review.jpg').convert('RGB');preliminary.thumbnail((720,760))
canvas=Image.new('RGB',(1440,850),'#20242c');canvas.paste(preliminary,(0,60));d=ImageDraw.Draw(canvas)
d.text((15,15),'ACTUAL APPROVED PRELIMINARY (checkpoint render)',font=small,fill='white')
for i,id in enumerate(['flight-pilot','bridge-officer']):
 for v,y in [('front',60),('face',420)]:
  im=Image.open(R/(id+'-'+v+'.png')).convert('RGB');im.thumbnail((350,350));canvas.paste(im,(725+i*355,y))
d.text((735,15),'FINAL SOURCE: mouth artifact corrected; preserved direction',font=small,fill='white')
d.text((735,800),'Chat concept board unavailable. Artistic acceptance pending.',font=small,fill='white')
canvas.save(S/'approved-preliminary-comparison.jpg',quality=92)
items=[]
for path in sorted(list(R.glob('*.png'))+list(S.glob('*.jpg'))):
 items.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size})
(P/'review-evidence.json').write_text(json.dumps({'status':'Verified','kind':'Actual headless Blender 4.3.2 Cycles CPU renders, 2 threads, 24 samples, denoising disabled; studio warm Hall-style key and cool Garden-style fill, not a render of actual rooms','renderInput':json.loads((P/'render-source.json').read_text()),'paletteMeaning':'Blender previews of same linear colour-ratio operation; not Godot graphical shader acceptance','artApproval':'Unknown; resident review pending','files':items},indent=2)+'\n')
print('REVIEW_SHEETS',len(items),'private files,',len(list(S.glob('*.jpg'))),'sheets')
