"""Private comparison layout; original Blender pixels and private crop remain intact."""
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'.private-mpfb';E=P/'evidence'
out=Image.new('RGB',(1200,1030),'#1e252d');draw=ImageDraw.Draw(out)
ref=Image.open(P/'reference/faces.webp').convert('RGB').resize((400,248))
out.paste(ref,(10,35));draw.text((10,12),'SUPPLIED FACES CROP (200x124); original full board remains with supervisor',fill='white')
draw.text((430,50),'MPFB candidates: actual Blender meshes and neutral studio renders',fill='white')
draw.text((430,80),'Unapproved. Beard/moustache assets missing; hair silhouettes need art review.',fill='white')
draw.text((430,110),'Casual clothing is a placeholder; original distinct uniform requirements remain.',fill='white')
draw.text((430,140),'Front / three-quarter / profile. Same camera scale, lighting and exposure.',fill='white')
for row,ident in enumerate(['flight-pilot','bridge-officer']):
 for col,view in enumerate(['front','three-quarter','profile']):
  path=E/f'{ident}-{view}.png'
  if path.exists():
   im=Image.open(path).convert('RGB');im.thumbnail((390,350))
  else:
   im=Image.new('RGB',(350,350),'#28313a');ImageDraw.Draw(im).text((15,150),'MISSING: current render interrupted',fill='white')
  x=10+col*398;y=320+row*355;out.paste(im,(x,y));draw.text((x,y-22),f'{ident} | {view}',fill='white')
out.save(E/'reference-comparison-private.jpg',quality=95)
