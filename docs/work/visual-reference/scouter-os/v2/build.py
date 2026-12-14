from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import base64,io,hashlib,json
p=Path(__file__).resolve().parent
src=Path('/lab/pocket-ui/assets/sprites/raskal/v002/raskal-filled-cutout-smirk-32.png')
arcade=Path('/lab/pocket-2.0-review-20261210/type/baselines/Arcade-1.804/arcade-build/PocketArcade-Black.ttf')
logo=Image.open(src).convert('RGBA'); assert logo.size==(32,32)
# Move only the raised mouth corner from the right to the left. Preserve the terminal chevron and every other pixel.
for x in (23,24):
 assert logo.getpixel((x,22))[3]==0
 logo.putpixel((x,22),(255,255,255,255))
for x in (16,17):
 assert logo.getpixel((x,22))[3]==255
 logo.putpixel((x,22),(0,0,0,0))
logo.save(p/'raskal-head-cutout-smirk-32.png')
def data(im):
 b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
yellow=(255,226,117,255)
tint=Image.new('RGBA',logo.size,yellow);tint.putalpha(logo.getchannel('A'))
def heading(s):
 f=ImageFont.truetype(str(arcade),32); box=f.getbbox(s); im=Image.new('RGBA',(box[2]-box[0]+4,box[3]-box[1]+4));ImageDraw.Draw(im).text((2-box[0],2-box[1]),s,font=f,fill=yellow,stroke_width=0);return data(im)
html=(p/'index.template.html').read_text()
for k,v in {'__HEAD__':data(tint),'__HEAD_CLEAN__':data(logo),'__BRAND__':heading('RASKAL LABS'),'__SCOUTER__':heading('SCOUTER OS  V0.01'),'__VISOR__':heading('VISOR OS  V0.01')}.items():html=html.replace(k,v)
(p/'index.html').write_text(html)
(p/'asset-provenance.json').write_text(json.dumps({'logo_source':str(src),'logo_source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'logo_change':'row 22, fill x23-24, cut out x16-17; left smile corner; other pixels unchanged','arcade_preview_source':str(arcade),'arcade_preview_sha256':hashlib.sha256(arcade.read_bytes()).hexdigest(),'font_note':'Rendered raster headings only; Pocket Arcade 1.804 candidate, not confirmed exact Raskal Arcade release. Dynamic text uses system monospace.','html_sha256':hashlib.sha256((p/'index.html').read_bytes()).hexdigest()},indent=2)+'\n')
