"""Original Commons founder candidate. Blender 4.3.2; no external assets/dependencies.
Run from repo: blender -b -t 2 --python tools/founder-art-v4/build_founders.py
All shapes, skin weights, actions and optical assemblies authored here. Metres, +Y forward
in Blender -> -Z forward in glTF/Godot, +Z up -> +Y up. Private references never embedded.
"""
import bpy, math, json, os, sys, hashlib
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/avatars/founder-candidate-v4'
PRIVATE=ROOT/'.private-founder-v4'
for d in ('source','export'): (OUT/d).mkdir(parents=True,exist_ok=True)
(OUT/'source/.gdignore').touch()
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for d in bpy.data.materials: bpy.data.materials.remove(d)
scene=bpy.context.scene
scene.render.engine='CYCLES'; scene.cycles.device='CPU'; scene.cycles.samples=20; scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED'; scene.render.threads=2
scene.render.resolution_x=480; scene.render.resolution_y=640; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'; scene.render.film_transparent=False
scene.world.color=(.19,.19,.19)
scene.view_settings.view_transform='AgX'
scene.render.fps=24
M={}; records={}; rigs={}; arm_sources={}; optics={}
def material(name,h,rough=.7,metal=0,alpha=1):
    h=h.lstrip('#'); rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    linear=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    m=bpy.data.materials.new(name); m.diffuse_color=(*linear,alpha); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*linear,alpha)
    p.inputs['Specular IOR Level'].default_value=.22
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Alpha'].default_value=alpha
    if alpha<1:
        m.surface_render_method='DITHERED'; m.use_transparency_overlap=False
    M[name]=m; return m
for a in [('skin_pilot','#BC9278',.83),('skin_officer','#CAA58D',.83),('lip','#966F60',.86),('ear_inner','#A87C67',.86),('jacket','#885039',.86),('jacket_edge','#623B2C',.8),('uniform','#222C31',.87),('teal_piping','#397A7B',.69),('harness','#333333',.76),('trousers_pilot','#3B3B3A',.91),('trousers_officer','#252D32',.91),('boot','#2C3031',.65),('sole','#1C2022',.94),('hair_pilot','#30241D',.88),('hair_officer','#49372A',.88),('beard_pilot','#3E3530',.91),('beard_officer','#4D3E33',.91),('sclera','#D6D6CB',.64),('iris_blue','#3D82B8',.62),('iris_blue_hazel','#477F81',.62),('iris_hazel_centre','#9E925A',.64),('iris_green','#63866B',.62),('pupil','#111C23',.66),('metal','#A8AFB0',.34,.68),('hinge_dark','#424B50',.46,.55),('pink_glass','#FF78BC',.24,.08,.33),('teal_glass','#5CE5DD',.24,.08,.30),('neutral_glass','#C6C1AE',.28,.06,.29)]: material(*a)
material('uniform_palette','#FFFFFF',.82)
uniform_node=M['uniform_palette'].node_tree.nodes.new('ShaderNodeVertexColor');uniform_node.layer_name='Color'
M['uniform_palette'].node_tree.links.new(uniform_node.outputs['Color'],M['uniform_palette'].node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
material('face_palette','#FFFFFF',.85)
face_node=M['face_palette'].node_tree.nodes.new('ShaderNodeVertexColor');face_node.layer_name='Color'
M['face_palette'].node_tree.links.new(face_node.outputs['Color'],M['face_palette'].node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
CURRENT=None; objects=[]; arm_objects=[]
def mesh(name,vs,fs,mat,weights=None,arm=False):
    data=bpy.data.meshes.new(name); data.from_pydata(vs,[],fs); data.update()
    o=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(o); o.data.materials.append(M[mat]); objects.append(o)
    for p in data.polygons: p.use_smooth=True
    if weights:
        groups={n:o.vertex_groups.new(name=n) for n in sorted({n for w in weights for n in w})}
        for i,w in enumerate(weights):
            for n,v in w.items():
                if v>0: groups[n].add([i],v,'REPLACE')
    if arm: arm_objects.append(o)
    return o

def ell(name,c,r,mat,bone=None,seg=16,rings=10,arm=False):
    vs=[]; fs=[]
    for j in range(rings+1):
        t=math.pi*j/rings
        for i in range(seg):
            a=2*math.pi*i/seg; vs.append((c[0]+r[0]*math.sin(t)*math.cos(a),c[1]+r[1]*math.sin(t)*math.sin(a),c[2]+r[2]*math.cos(t)))
    for j in range(rings):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;fs.append((a,b,b+seg,a+seg))
    return mesh(name,vs,[tuple(reversed(f)) for f in fs],mat,[{bone:1} for _ in vs] if bone else None,arm)

def tube(name,points,radii,mat,bone=None,seg=8,weights=None,arm=False,flat=1):
    if name.startswith(('Hair_', 'Beard_lock')) and len(points)>2:
        # Catmull-Rom sculpted clumps; retain tapered ends without rigid angular spikes.
        smooth=[];rr=[]
        for j in range(len(points)-1):
            p0=Vector(points[max(0,j-1)]);p1=Vector(points[j]);p2=Vector(points[j+1]);p3=Vector(points[min(len(points)-1,j+2)])
            for k in range(3):
                t=k/3;smooth.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)))
                rr.append(radii[j]*(1-t)+radii[j+1]*t)
        points=smooth+[points[-1]];radii=rr+[radii[-1]]
    vs=[];fs=[]
    for j,p in enumerate(points):
        p=Vector(p); tangent=Vector(points[min(j+1,len(points)-1)])-Vector(points[max(0,j-1)])
        tangent.normalize(); u=tangent.cross(Vector((0,1,0)))
        if u.length<.01:u=tangent.cross(Vector((1,0,0)))
        u.normalize();v=tangent.cross(u).normalized()
        for i in range(seg):
            a=i*math.tau/seg; vs.append(tuple(p+radii[j]*(math.cos(a)*u+flat*math.sin(a)*v)))
    for j in range(len(points)-1):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;fs.append((a,b,b+seg,a+seg))
    fs.extend([tuple(reversed(range(seg))),tuple((len(points)-1)*seg+i for i in range(seg))])
    w=None
    if weights:w=[weights[j] for j in range(len(points)) for _ in range(seg)]
    elif bone:w=[{bone:1} for _ in vs]
    return mesh(name,vs,fs,mat,w,arm)

def loft(name,rows,mat,bones=None,seg=24):
    # rows: z, rx, ry, ycentre, xcentre(optional). Elliptic organic sections.
    vs=[];fs=[];w=[]
    for j,row in enumerate(rows):
        z,rx,ry,y=row[:4]; x=row[4] if len(row)>4 else 0
        for i in range(seg):
            a=math.tau*i/seg;vs.append((x+rx*math.cos(a),y+ry*math.sin(a),z));w.append(bones[j] if bones else {})
    for j in range(len(rows)-1):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;fs.append((a,b,b+seg,a+seg))
    fs.extend([tuple(reversed(range(seg))),tuple((len(rows)-1)*seg+i for i in range(seg))])
    return mesh(name,vs,[tuple(reversed(f)) for f in fs] if rows[0][0]>rows[-1][0] else fs,mat,w if bones else None)

def rounded_box(name,c,dim,mat,bone=None,bevel=.006,arm=False):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.name=name;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(M[mat]);mod=o.modifiers.new('Shaped edges','BEVEL');mod.width=bevel;mod.segments=2
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
    for p in o.data.polygons:p.use_smooth=True
    if bone:g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
    objects.append(o)
    if arm:arm_objects.append(o)
    return o

def ribbon(name,pts,width,mat,bone):
    return tube(name,pts,[width]*len(pts),mat,bone,seg=6,flat=.20)

def build_rig(id,E,S):
    data=bpy.data.armatures.new(id+'_skeleton');rig=bpy.data.objects.new('FounderRig',data);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    B={}
    def b(n,h,t,parent=None):
        v=data.edit_bones.new(n);v.head=h;v.tail=t
        if parent:v.parent=B[parent]
        B[n]=v
    hip=.80*S; chest=E-.30; shoulder=E-.31
    b('root',(0,0,0),(0,0,.12));b('pelvis',(0,0,hip),(0,0,hip+.12*S),'root')
    b('spine',(0,0,hip+.12*S),(0,0,chest-.13*S),'pelvis');b('chest',(0,0,chest-.13*S),(0,0,E-.22),'spine')
    b('neck',(0,0,E-.22),(0,0,E-.12),'chest');b('head',(0,0,E-.12),(0,0,E+.13),'neck')
    for side,sgn in [('L',1),('R',-1)]:
        b('clavicle.'+side,(0,0,shoulder),(sgn*.215*S,0,shoulder),'chest')
        b('upper_arm.'+side,(sgn*.215*S,0,shoulder),(sgn*.27*S,0,shoulder-.255*S),'clavicle.'+side)
        b('forearm.'+side,(sgn*.27*S,0,shoulder-.255*S),(sgn*.29*S,.008,shoulder-.475*S),'upper_arm.'+side)
        b('hand.'+side,(sgn*.29*S,.008,shoulder-.475*S),(sgn*.29*S,.008,shoulder-.55*S),'forearm.'+side)
        for k in range(4):
            x=sgn*(.29*S+(k-1.5)*.019*S);z=shoulder-.54*S
            b(f'finger{k+1}.{side}',(x,.008,z),(x,.022,z-.075*S),'hand.'+side)
        b('thumb.'+side,(sgn*.257*S,.012,shoulder-.49*S),(sgn*.238*S,.04,shoulder-.545*S),'hand.'+side)
        b('thigh.'+side,(sgn*.105*S,0,hip),(sgn*.108*S,.008,.43*S),'pelvis')
        b('shin.'+side,(sgn*.108*S,.008,.43*S),(sgn*.108*S,0,.105*S),'thigh.'+side)
        b('foot.'+side,(sgn*.108*S,0,.105*S),(sgn*.108*S,.13*S,.055*S),'shin.'+side)
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False);rig.show_in_front=True
    return rig

def founder(id,E,pilot):
    global objects,arm_objects
    objects=[];arm_objects=[];S=E/1.51;skin='skin_pilot' if pilot else 'skin_officer';coat='jacket' if pilot else 'uniform';hair='hair_pilot' if pilot else 'hair_officer';beard='beard_pilot' if pilot else 'beard_officer';hip=.80*S
    rig=build_rig(id,E,S);rig.name=id+'_Rig';rigs[id]=rig
    # Continuous shaped torso, waist and pelvis; blended chest/abdomen weights.
    rows=[(.73*S,.15*S,.091*S,0),(.80*S,.175*S,.105*S,0),(.88*S,.158*S,.098*S,0),(.97*S,.159*S,.102*S,0),(1.08*S,.189*S,.111*S,0),(E-.35,.210*S,.102*S,-.003),(E-.29,.190*S,.087*S,-.002),(E-.215,.060,.052,0)]
    ws=[{'pelvis':1},{'pelvis':1},{'pelvis':.7,'spine':.3},{'spine':1},{'spine':.4,'chest':.6},{'chest':1},{'chest':1},{'chest':1}]
    
    if pilot: rows=[(z,rx*.93,ry*.94,y) for z,rx,ry,y in rows]
    loft('Coat_shaped_torso',rows,coat,ws)
    loft('Trousers_hip',[(.755*S,.149*S,.09*S,0),(.78*S,.17*S,.105*S,0),(.83*S,.16*S,.095*S,0)],'trousers_pilot' if pilot else 'trousers_officer',[{'pelvis':1}]*3)
    # Belt and fastener; garment cuts rather than painted directional shadows.
    loft('Waist_belt',[(.819*S,.166*S,.104*S,0),(.848*S,.165*S,.103*S,0)],'harness',[{'pelvis':1}]*2)
    rounded_box('Belt_buckle',(0,.112*S,.835*S),(.05*S,.014,.036*S),'metal','pelvis',.004)
    # Neck and fitted high collar.
    loft('Neck',[(E-.239,.052,.049,0),(E-.123,.050,.047,.003),(E-.10,.058,.049,.003)],skin,[{'neck':1},{'head':.65,'neck':.35},{'head':1}],20)
    loft('Coat_collar',[(E-.245,.074,.061,0),(E-.195 if not pilot else E-.218,.070,.057,0)],'uniform' if not pilot else 'jacket_edge',[{'neck':.45,'chest':.55}]*2,24)
    # Centre zip, seams and subtle shoulder piping.
    ribbon('Coat_front_zip',[(0,.106*S,.86*S),(0,.113*S,1.04*S),(0,.106*S,1.17*S),(0,.065,E-.20)],.003 if not pilot else .0025,'teal_piping' if not pilot else 'metal','chest')
    for s in [-1,1]:
        if pilot:
            # Separate layered lapels, harness straps wrap shoulders and continue down back.
            o=rounded_box('Coat_lapel',(s*.062*S,.112*S,1.19*S),(.05*S,.018,.12*S),'jacket_edge','chest',.009);o.rotation_euler[1]=s*.30
            ribbon('Harness_front',[(s*.13*S,.104*S,.86*S),(s*.145*S,.119*S,1.02*S),(s*.16*S,.107*S,1.18*S),(s*.153*S,.05*S,1.265*S),(s*.15*S,-.065*S,1.23*S),(s*.14*S,-.112*S,1.03*S),(s*.12*S,-.103*S,.86*S)],.024*S,'harness','chest')
            for z in [1.04,1.17]:
                rounded_box('Harness_buckle',(s*.153*S,.137*S,z*S),(.047*S,.012,.039*S),'metal','chest',.004)
                rounded_box('Buckle_opening',(s*.153*S,.145*S,z*S),(.031*S,.003,.022*S),'harness','chest',.002)
            rounded_box('Coat_pocket',(s*.087*S,.105*S,.944*S),(.078*S,.012,.09*S),'jacket_edge','spine',.012)
        else:
            ribbon('Shoulder_teal_seam',[(s*.071*S,.044,E-.214),(s*.14*S,.066,E-.245),(s*.212*S,.04,E-.29),(s*.225*S,-.037,E-.31)],.0045,'teal_piping','chest')
            ribbon('Coat_side_seam',[(s*.143*S,.06*S,.87*S),(s*.16*S,.074*S,1.02*S),(s*.19*S,.046*S,1.16*S)],.0022,'teal_piping','chest')
    # Rounded thigh/knee/calf/ankle sections, continuous deforming trousers.
    for side,s in [('L',1),('R',-1)]:
        thigh='thigh.'+side;shin='shin.'+side;foot='foot.'+side
        rows=[];weights=[]
        for z,rx,ry,y,tw in [(.785,.087,.091,0,1),(.71,.090,.09,-.003,1),(.60,.080,.077,.004,1),(.49,.064,.065,.010,.85),(.435,.060,.061,.012,.5),(.39,.061,.061,.005,.12),(.29,.061,.066,-.006,0),(.19,.046,.051,-.006,0),(.12,.043,.045,0,0)]:
            rows.append((z*S,rx*S,ry*S,y*S,s*.105*S));weights.append({thigh:tw,shin:1-tw})
        loft('Trousers_leg_'+side,rows,'trousers_pilot' if pilot else 'trousers_officer',weights,18)
        loft('Boot_shaft_'+side,[(.07*S,.058*S,.061*S,0,s*.105*S),(.14*S,.051*S,.055*S,0,s*.105*S),(.23*S,.058*S,.060*S,0,s*.105*S)],'boot',[{shin:1}]*3,16)
        ell('Boot_toe_'+side,(s*.105*S,.058*S,.067*S),(.063*S,.13*S,.055*S),'boot',foot,seg=18,rings=8)
        rounded_box('Boot_sole_'+side,(s*.105*S,.049*S,.018*S),(.13*S,.25*S,.035*S),'sole',foot,.018*S)
        ribbon('Boot_welt_'+side,[(s*.165*S,.115*S,.042*S),(s*.105*S,.18*S,.043*S),(s*.046*S,.115*S,.042*S)],.003,'harness',foot)
        # Arms with cloth shaping and radial joint blends.
        shoulder=E-.31; upper='upper_arm.'+side;lower='forearm.'+side;hand='hand.'+side
        pts=[(s*x*S,y*S,shoulder-z*S) for x,y,z in [(.205,0,0),(.239,0,.036),(.256,0,.12),(.271,0,.225),(.277,.003,.268),(.283,.006,.32),(.29,.008,.405),(.29,.008,.465)]]
        w=[{upper:1},{upper:1},{upper:1},{upper:.85,lower:.15},{upper:.4,lower:.6},{lower:1},{lower:1},{lower:1}]
        ell('Coat_shoulder_'+side,(s*.203*S,0,shoulder-.029*S),(.060*S,.057*S,.055*S),coat,upper,seg=12,rings=6,arm=True)
        tube('Coat_sleeve_'+side,pts,[r*S for r in [.056,.061,.058,.050,.049,.050,.042,.035]],coat,seg=16,weights=w,arm=True,flat=.94)
        for dz,rad in [(.455,.039),(.434,.041)]:
            p=(s*.29*S,.008,shoulder-dz*S)
            # Cuff shares exactly the body and FP geometry.
            tube('CoatCuff_'+side,[(p[0],p[1],p[2]-.008),(p[0],p[1],p[2]+.008)],[rad*S]*2,'jacket_edge' if pilot else 'teal_piping',lower,seg=16,arm=True)
        # Palm as shaped, flattened organic volume; articulated five digits.
        palm_z=shoulder-.515*S
        ell('Palm_'+side,(s*.29*S,.008,palm_z),(.043*S,.025*S,.061*S),'harness' if pilot else skin,hand,seg=16,rings=8,arm=True)
        for k in range(4):
            x=s*(.29*S+(k-1.5)*.019*S);base=shoulder-.545*S;length=[.060,.078,.073,.055][k]*S;fn=f'finger{k+1}.{side}'
            pts=[(x,.008,base),(x,.016,base-length*.42),(x,.023,base-length*.76),(x,.030,base-length),(x,.031,base-length-.003)]
            tube('Finger_'+side+str(k),pts,[.0105*S,.0105*S,.0093*S,.0075*S,.002*S],skin,seg=10,weights=[{hand:.7,fn:.3},{fn:1},{fn:1},{fn:1},{fn:1}],arm=True)
            if pilot:
                tube('Glove_finger_base_'+side+str(k),pts[:2],[.0112*S,.0112*S],'harness',fn,seg=10,arm=True)
        thumbpts=[(s*.258*S,.014,shoulder-.49*S),(s*.238*S,.029,shoulder-.52*S),(s*.234*S,.044,shoulder-.547*S),(s*.24*S,.047,shoulder-.555*S)]
        tube('Thumb_'+side,thumbpts,[.015*S,.014*S,.012*S,.005*S],skin,'thumb.'+side,seg=10,arm=True)
        if pilot:
            tube('Glove_thumb_base_'+side,thumbpts[:2],[.016*S,.015*S],'harness','thumb.'+side,seg=10,arm=True)
            rounded_box('Glove_wrist_tab_'+side,(s*.29*S,.036,shoulder-.482*S),(.044*S,.01,.018*S),'metal',hand,.003,True)
    # One continuous, deliberately sampled facial surface. Nose, lips, cheeks and beard
    # share vertices; the beard is a material region on the anatomical head, never a prop.
    W=.108 if pilot else .119
    profiles=[(-.166,.036,.049),(-.152,.063 if pilot else .072,.065),(-.134,.080,.077),(-.112,.093,.085),(-.088,.101,.093),(-.060,W,.098),(-.025,W,.101),(.015,W,.102),(.048,.106 if pilot else .114,.099),(.080,.099,.090),(.108,.078,.073),(.128,.037,.039),(.135,.002,.003)]
    def profile(z):
        z=z-E
        for (a,x,y),(b,u,v) in zip(profiles,profiles[1:]):
            if z<=b:
                t=max(0,min(1,(z-a)/(b-a)));return x*(1-t)+u*t,y*(1-t)+v*t
        return profiles[-1][1:]
    def gauss(x,c,w):return math.exp(-((x-c)/w)**2)
    def facial_y(x,z):
        rx,ry=profile(z);q=min(.999999,abs(x)/rx)
        y=-.006+ry*(1-q*q)**.34
        dz=z-E
        # Broad integrated bridge, rounded tip/ala and softly modelled philtrum/lips.
        y+=.025*gauss(x,0,.015 if pilot else .012)*gauss(dz,-.040,.035)
        y+=.013*gauss(x,0,.022)*gauss(dz,-.057,.011)
        y+=.004*gauss(x,0,.025)*gauss(dz,-.088,.012)
        y+=.004*gauss(x,0,.032)*gauss(dz,-.108,.006)
        y-=.0025*gauss(x,0,.031)*gauss(dz,-.101,.0028)
        for sign in [-1,1]:
            y-=.006*gauss(x,sign*.047,.024)*gauss(dz,0,.012)
            y+=.003*gauss(x,sign*.060,.029)*gauss(dz,-.035,.027)
        # Fuller jaw/beard mass for James, close-cut for Stephen, same facial topology.
        y+=(.005 if pilot else .001)*gauss(x,0,.07)*gauss(dz,-.135,.035)
        return y
    zs=sorted(set([E+t for t in [-.166,-.158,-.152,-.142,-.134,-.122,-.112,-.108,-.104,-.101,-.098,-.094,-.088,-.084,-.080,-.076,-.072,-.071,-.070,-.066,-.062,-.057,-.053,-.049,-.044,-.040,-.035,-.028,-.016,-.009,0,.009,.018,.030,.048,.064,.080,.096,.108,.120,.128,.135]]))
    vs=[];fs=[];N=96
    for z in zs:
        rx,ry=profile(z)
        for i in range(N):
            a=math.tau*i/N;x=rx*math.cos(a);zz=z
            if math.sin(a)>0 and E-.134<z<E-.035:
                edge=-.043-.066*max(0,1-(abs(x)/.094)**2)
                dz=z-E
                hat=(dz+.134)/(.134-.071) if dz<-.071 else (-.035-dz)/(.071-.035)
                zz=z+(edge+.071)*max(0,hat)*max(0,min(1,(abs(x)-.030)/.022))
                rx2,ry2=profile(zz);x=rx2*math.cos(a)
            y=facial_y(x,zz) if math.sin(a)>0 else -.006+ry*math.sin(a)
            if pilot and zz<E-.125:zz-=.009*max(0,min(1,(E-.125-zz)/.041))
            vs.append((x,y,zz))
    for j in range(len(zs)-1):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;fs.append((a,b,b+N,a+N))
    fs.extend([tuple(reversed(range(N))),tuple((len(zs)-1)*N+i for i in range(N))])
    headmesh=mesh('Head_continuous_face',vs,fs,skin,[{'head':1}]*len(vs))
    # Continuous vertex-colour beard boundary/lips on the same face vertices.
    # A narrow interpolated edge avoids grid-stepped detached beard geometry.
    headmesh.data.materials.clear();headmesh.data.materials.append(M['face_palette'])
    colours=headmesh.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
    def smooth(a,b,x):
        t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
    def blend(a,b,t):return tuple(a[i]*(1-t)+b[i]*t for i in range(4))
    for loop in headmesh.data.loops:
        x,y,z=headmesh.data.vertices[loop.vertex_index].co;dz=z-E
        skincolour=M[skin].diffuse_color;beardcolour=M[beard].diffuse_color
        edge=-.043-.066*max(0,1-(abs(x)/.094)**2)
        amount=(1-smooth(edge-.003,edge+.003,dz))*smooth(-.035,-.010,y)
        # Moustache connected laterally to beard and following the philtrum.
        moustache=gauss(dz,-.085-.014*(min(abs(x),.045)/.036)**1.4,.007 if pilot else .005)*smooth(.046,.033,abs(x))
        moustache=max(moustache,gauss(abs(x),.035,.007)*gauss(dz,-.104,.012))
        mouthmask=gauss(x,0,.027)*gauss(dz,-.104,.006)
        amount=max(amount,moustache)*(1-.98*mouthmask)
        c=blend(skincolour,beardcolour,amount)
        lip=gauss(x,0,.026)*gauss(dz,-.103,.0045)*smooth(.065,.085,y)
        c=blend(c,M['lip'].diffuse_color,lip*.68)
        crease=gauss(x,0,.026)*gauss(dz,-.1015,.0013)*smooth(.065,.085,y)
        c=blend(c,M['beard_pilot'].diffuse_color,crease*.75)
        nostril=(gauss(x,-.012,.004)+gauss(x,.012,.004))*gauss(dz,-.065,.0025)*smooth(.09,.115,y)
        c=blend(c,M['lip'].diffuse_color,min(.8,nostril*.8))
        colours.data[loop.index].color=c
    for side,sign in [('L',1),('R',-1)]:
        ell('Ear_'+side,(sign*(W-.002),-.008,E-.040),(.018,.016,.033),skin,'head',seg=12,rings=7)
        # Almond sclera conforms to the face; matching relative eye scale for both founders.
        ES=W/.113
        cx=sign*.047*ES;cy=facial_y(cx,E)+.0035;Neye=24
        vs=[(cx,cy+.004,E)]
        for i in range(Neye):
            a=math.tau*i/Neye;x=cx+.021*ES*math.cos(a);z=E+.008*ES*math.sin(a)*(1-.18*abs(math.cos(a)))
            vs.append((x,facial_y(x,z)+.002,z))
        mesh('Sclera_'+side,vs,[(0,(i+1)%Neye+1,i+1) for i in range(Neye)],'sclera',[{'head':1}]*len(vs))
        def disc(n,r,y,mat):
            v=[(cx,y,E)]+[(cx+r*ES*math.cos(math.tau*i/32),y-.0003,E+r*ES*math.sin(math.tau*i/32)) for i in range(32)]
            return mesh(n,v,[(0,(i+1)%32+1,i+1) for i in range(32)],mat,[{'head':1}]*33)
        disc('Iris_'+side,.0076,cy+.0046,'iris_blue' if pilot else 'iris_blue_hazel')
        if not pilot:
            disc('Green_ring_'+side,.0061,cy+.0048,'iris_green')
            disc('Hazel_centre_'+side,.0042,cy+.0050,'iris_hazel_centre')
        disc('Pupil_'+side,.0035,cy+.0055,'pupil')
        # Eyelids follow the same surface, avoiding detached white staring balls.
        for top in [1,-1]:
            points=[]
            for i in range(13):
                t=-1+2*i/12;x=cx+.022*ES*t;z=E+top*(.0085 if top==1 else .0067)*ES*(1-t*t)**.65
                points.append((x,facial_y(x,z)+.003,z))
            tube('Eyelid_'+side+str(top),points,[.0023 if top==1 else .0015]*13,skin,'head',seg=5)
        pts=[]
        for i in range(7):
            t=-1+2*i/6;x=cx+.026*t;z=E+.022+.005*(1-t*t)
            pts.append((x,facial_y(x,z)+.002,z))
        tube('Brow_'+side,pts,[.0015,.003,.004,.004,.0035,.0025,.001],hair,'head',seg=6,flat=.65)
    # Continuous sculpted hair cap with broad flowing ridges. No strand cylinders.
    vs=[];fs=[];N=64;R=18
    for j in range(R+1):
        t=j/R
        for i in range(N):
            a=math.tau*i/N;front=max(0,math.sin(a));back=max(0,-math.sin(a))
            end=1.46-(.12 if pilot else .34)*front+(.96 if pilot else .48)*back
            end+=.09*math.sin(5*a+.7)*front+.05*math.sin(7*a)*back
            phi=.015+t*end
            wave=.65*math.sin((5 if pilot else 4)*a+3*t+1.3*math.sin(2*a))+.35*math.sin(3*a-4*t)
            mass=(.017 if pilot else .010)*wave*math.sin(math.pi*t)**.6
            rx=W+.016+mass;ry=.128+mass
            x=rx*math.sin(phi)*math.cos(a)
            y=-.015+ry*math.sin(phi)*math.copysign(abs(math.sin(a))**.72,math.sin(a))
            z=E+.031+(.140+mass)*math.cos(phi)
            # Swept crown and James's longer wavy nape are broad connected masses.
            x+=(.007 if pilot else .018)*math.sin(phi)*max(0,math.cos(phi))
            if pilot and back>0:z-=.023*t*t*back
            vs.append((x,y,z))
    for j in range(R):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;fs.append((a,a+N,b+N,b))
    mesh('Hair_sculpted_masses',vs,fs,hair,[{'head':1}]*len(vs))
    # Stable attachment empties parented to bones (not gameplay scripts).
    for n,p,bone in [('head_socket',(0,0,E),'head'),('optical_socket',(.128,0,E+.035),'head'),('hand_socket.L',(.29*S,.02,E-.85*S),'hand.L'),('hand_socket.R',(-.29*S,.02,E-.85*S),'hand.R')]:
        e=bpy.data.objects.new(id+'__'+n,None);bpy.context.collection.objects.link(e);e.parent=rig;e.parent_type='BONE';e.parent_bone=bone
        e.matrix_world.translation=p
    for o in objects:
        mod=o.modifiers.new('Founder_skin','ARMATURE');mod.object=rig;o.parent=rig
    for o in objects:
        for v in o.data.vertices:
            valid=sum(g.weight for g in v.groups if o.vertex_groups[g.group].name in rig.data.bones)
            assert abs(valid-1)<1e-5,(o.name,v.index,valid)
    arm_sources[id]=list(arm_objects)
    records[id]={'id':id,'eyeHeight':E,'legacyCatalogScale':1.03 if pilot else 1.17,'candidateScale':1.0,'assetRevision':4,'objects':list(objects),'rig':rig,'pilot':pilot,'S':S}
    return rig

founder('flight-pilot',1.51,True)
# Separate collection visibility managed at render/export, same authoring scene.
founder('bridge-officer',1.71,False)

# Actions use native Blender armatures/NLA; exported names remain stable and non-retargeted.
def animate(rig):
    rig.animation_data_create()
    for an,length in [('idle',48),('walk',32),('sit',24),('interact',32)]:
        action=bpy.data.actions.new(an);rig.animation_data.action=action
        for f in sorted(set(range(1,length+1,1 if an=='walk' else 3)) | {length}):
            for p in rig.pose.bones:p.rotation_mode='XYZ';p.rotation_euler=(0,0,0);p.location=(0,0,0)
            t=(f-1)/(length-1);phase=t*math.tau
            if an=='idle':
                rig.pose.bones['chest'].rotation_euler.x=.008*math.sin(phase)
                rig.pose.bones['head'].rotation_euler.z=.012*math.sin(phase)
            if an=='walk':
                for side,off in [('L',0),('R',math.pi)]:
                    swing=math.sin(phase+off)
                    rig.pose.bones['thigh.'+side].rotation_euler.x=.40*swing
                    rig.pose.bones['shin.'+side].rotation_euler.x=-max(0,-swing)*.52
                    rig.pose.bones['upper_arm.'+side].rotation_euler.x=-.26*swing
                    rig.pose.bones['forearm.'+side].rotation_euler.x=.10
                rig.pose.bones['root'].location.y=.012*(1-math.cos(phase*2))
            if an=='sit':
                q=t*t*(3-2*t)
                rig.pose.bones['root'].location.y=-.32*records[rig.name.replace('_Rig','')]['S']*q
                for side in ['L','R']:
                    rig.pose.bones['thigh.'+side].rotation_euler.x=math.pi/2*q
                    rig.pose.bones['shin.'+side].rotation_euler.x=-math.pi/2*q
                    rig.pose.bones['upper_arm.'+side].rotation_euler.x=.35*q
                    rig.pose.bones['forearm.'+side].rotation_euler.x=.95*q
                    rig.pose.bones['hand.'+side].rotation_euler.y=math.pi*q
            if an=='interact':
                q=math.sin(math.pi*t)**2
                rig.pose.bones['upper_arm.R'].rotation_euler.x=.9*q
                rig.pose.bones['forearm.R'].rotation_euler.x=.55*q
                rig.pose.bones['head'].rotation_euler.x=-.08*q
                for k in range(4):rig.pose.bones[f'finger{k+1}.R'].rotation_euler.x=-.18*q
            for p in rig.pose.bones:
                p.keyframe_insert('rotation_euler',frame=f,group=p.name)
                if p.name=='root':p.keyframe_insert('location',frame=f,group=p.name)
        # Explicit end keys (sit must reach its full seat).
        if an=='sit':
            # duplicate last evaluated interpolation by using final authored state precisely
            rig.pose.bones['root'].location.y=-.32*records[rig.name.replace('_Rig','')]['S']
            rig.pose.bones['root'].keyframe_insert('location',frame=24)
            for side in ['L','R']:
                for bone,x in [('thigh.',math.pi/2),('shin.',-math.pi/2),('upper_arm.',.35),('forearm.',.95)]:
                    rig.pose.bones[bone+side].rotation_euler.x=x;rig.pose.bones[bone+side].keyframe_insert('rotation_euler',frame=24)
                rig.pose.bones['hand.'+side].rotation_euler.y=math.pi;rig.pose.bones['hand.'+side].keyframe_insert('rotation_euler',frame=24)
        track=rig.animation_data.nla_tracks.new();track.name=an;strip=track.strips.new(an,1,action);strip.action_frame_end=length
        track.mute=True
    rig.animation_data.action=None
    for p in rig.pose.bones:p.rotation_euler=(0,0,0);p.location=(0,0,0)
for rig in rigs.values():animate(rig)

# Optical assemblies in local head-relative coordinates. Lens rotates only about X;
# thus the scouter's positive-X bound is invariant throughout hinge travel.
objects=[];arm_objects=[]
def equipment(kind):
    global objects
    objects=[]
    root=bpy.data.objects.new(kind,None);bpy.context.collection.objects.link(root)
    pivot=bpy.data.objects.new('lens_pivot',None);bpy.context.collection.objects.link(pivot);pivot.parent=root;pivot.location=(0,.095,.045)
    # Hinge above the temple, earpiece and receiver never rotate.
    for s in ([1] if kind=='scouter' else [-1,1]):
        tube('Temple_rail',[(s*.129,.095,.045),(s*.132,-.032,.023),(s*.130,-.060,.005)],[.005,.005,.004],'hinge_dark',seg=10)
        ell('Fixed_earpiece',(s*.130,-.053,-.009),(.009,.016,.025),'hinge_dark',seg=14,rings=8)
        ell('Audio_pad',(s*.125,-.049,-.009),(.006,.013,.021),'metal',seg=12,rings=8)
        rounded_box('Hinge_fixed',(s*.129,.095,.045),(.018,.024,.019),'metal',bevel=.004)
        rounded_box('Socket_cap',(s*.143,-.002,.032),(.008,.020,.014),'hinge_dark',bevel=.003)
        rounded_box('Socket_key',(s*.148,-.002,.032),(.003,.009,.003),'metal',bevel=.001)
    mount=bpy.data.objects.new('accessory_mount',None);bpy.context.collection.objects.link(mount);mount.parent=root;mount.location=(.148,-.002,.032)
    for o in objects:o.parent=root
    fixed=list(objects);objects=[]
    N=16 if kind!='scouter' else 12;v=[];f=[]
    # Curved tapered optical surface, solid thickness ~1 mm; no box lens.
    for j in range(5):
        for i in range(N+1):
            t=i/N
            x=.017+.105*t if kind=='scouter' else -.126+.252*t
            yn=.153-.055*(abs(x)/.13)**1.8
            z=.031-(.063 if kind=='scouter' else .066)*j/4
            if kind=='scouter':z+=.010*t*j/4+.006*math.sin(math.pi*t)*(1-j/4)
            else:z+=.011*(abs(x)/.13)**2*j/4
            v.append((x,yn-.095,z-.045))
    for j in range(4):
        for i in range(N):
            a=j*(N+1)+i;f.append((a,a+1,a+N+2,a+N+1))
    lens=mesh('SingleEyeLens' if kind=='scouter' else 'ContinuousLens',v,f,{'scouter':'pink_glass','visor':'teal_glass','generic':'neutral_glass'}[kind])
    # Face normal two-sided for web alpha; thin curved surface rather than baked transmission.
    lens.data.materials[0].use_backface_culling=False
    border=[]
    border.extend(v[i] for i in range(N+1));border.extend(v[j*(N+1)+N] for j in range(1,5));border.extend(v[4*(N+1)+i] for i in range(N-1,-1,-1));border.extend(v[j*(N+1)] for j in range(3,0,-1));border.append(border[0])
    tube('Lens_rim',border,[.0015]*len(border),'metal',seg=6)
    # Attached stem connects lens to hinge; moving half axle is separate from fixed earpiece.
    tube('Lens_hinge_link',[(.129,0,0),(.126,.004,-.005),(.12,.011,-.014)],[.004,.004,.003],'metal',seg=8)
    moving=list(objects)
    for o in moving:o.parent=pivot
    # Explicit self-contained equipment animations, same geometry every context.
    for state,angle in [('lowered',0),('raised',math.radians(88))]:
        a=bpy.data.actions.new(state);pivot.animation_data_create();pivot.animation_data.action=a;pivot.rotation_euler.x=angle;pivot.keyframe_insert('rotation_euler',frame=1);pivot.keyframe_insert('rotation_euler',frame=12)
        tr=pivot.animation_data.nla_tracks.new();tr.name=state;tr.strips.new(state,1,a);tr.mute=True
    pivot.animation_data.action=None;pivot.rotation_euler=(0,0,0)
    optics[kind]={'root':root,'pivot':pivot,'meshes':fixed+moving,'fixed':fixed,'moving':moving,'lens':lens}
for kind in ['scouter','visor','generic']:equipment(kind)

# Export selected original meshes only, no lights, no reference images, no cameras.
def export(path,selection,animation=True):
    bpy.ops.object.select_all(action='DESELECT')
    for o in selection:o.hide_set(False);o.select_set(True)
    bpy.context.view_layer.objects.active=selection[0]
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_animations=animation,export_animation_mode='NLA_TRACKS',export_nla_strips=True,export_force_sampling=True,export_frame_range=False,export_skins=True,export_all_influences=False,export_def_bones=False,export_extras=True,export_cameras=False,export_lights=False,export_materials='EXPORT')

def descendants(root):return [root]+list(root.children_recursive)
def export_rig(path,rig):
    original=[o for o in rig.children_recursive if o.type=='MESH']
    # Vertex masks: RGB one-hot = primary/trim/leather; black = metal.
    # Consolidate all clothing to one material draw with per-vertex default colour + mask
    # in TEXCOORD_0. Shader reads UV, so no texture/sampler/atlas memory is required.
    zones={'jacket':(1,0),'uniform':(1,0),'trousers_pilot':(1,0),'trousers_officer':(1,0),
           'jacket_edge':(0,1),'teal_piping':(0,1),'harness':(0,0),'boot':(0,0),'sole':(0,0),'metal':(1,1)}
    parts=[]
    for o in original:
        dup=o.copy();dup.data=o.data.copy();bpy.context.collection.objects.link(dup)
        parts.append(dup)
    # Split by material in a temporary copy; source facial connectivity stays editable.
    split=[]
    for dup in parts:
        bpy.ops.object.select_all(action='DESELECT');dup.select_set(True);bpy.context.view_layer.objects.active=dup
        if len(dup.data.materials)>1:
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='MATERIAL');bpy.ops.object.mode_set(mode='OBJECT')
            split.extend(list(bpy.context.selected_objects))
        else:split.append(dup)
    batches={}
    for dup in split:
        mat=dup.data.materials[0].name
        if mat in zones:
            # Primitive operators may have their own active UVMap: remove it so the
            # palette tag is always TEXCOORD_0. glTF flips Blender V on export.
            for old_uv in list(dup.data.uv_layers):dup.data.uv_layers.remove(old_uv)
            uv=dup.data.uv_layers.new(name='palette_zone')
            u,v=zones[mat]
            for loop in uv.data:loop.uv=(u,1-v)
            attr=dup.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
            for c in attr.data:c.color=M[mat].diffuse_color
            dup.data.materials.clear();dup.data.materials.append(M['uniform_palette'])
            key='uniform_palette'
        else:key=mat
        batches.setdefault(key,[]).append(dup)
    merged=[]
    for mat,parts in batches.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts:o.hide_set(False);o.select_set(True)
        bpy.context.view_layer.objects.active=parts[0]
        bpy.ops.object.join();joined=bpy.context.object;joined.name=rig.name+'__'+mat;merged.append(joined)
    extras=[o for o in rig.children_recursive if o.type=='EMPTY']
    export(path,[rig]+merged+extras)
    for o in merged:bpy.data.objects.remove(o,do_unlink=True)
def export_optical(path,v):
    # Same source topology, batch only within a fixed or hinged parent/material.
    batches={};copies=[]
    for o in v['meshes']:
        d=o.copy();d.data=o.data.copy();bpy.context.collection.objects.link(d)
        if o==v['lens']:
            copies.append(d)
        else:batches.setdefault((o.parent,o.data.materials[0].name),[]).append(d)
    for (parent,mat),parts in batches.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts:o.select_set(True)
        bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();d=bpy.context.object
        d.name=('Fixed_earpiece_housing_' if parent==v['root'] else 'Lens_hinge_rim_')+mat
        copies.append(d)
    empties=[o for o in descendants(v['root']) if o.type=='EMPTY']
    export(path,empties+copies)
    for o in copies:bpy.data.objects.remove(o,do_unlink=True)
metrics={}
for id,rec in records.items():
    rig=rec['rig']
    for tr in rig.animation_data.nla_tracks:tr.mute=False
    # Exporter evaluates isolated strips even though overlapping track stack is not a play mode.
    export_rig(OUT/'export'/f'{id}.glb',rig)
    for tr in rig.animation_data.nla_tracks:tr.mute=True
    metrics[id]={'meshObjects':len(rec['objects']),'vertices':sum(len(o.data.vertices) for o in rec['objects']),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in rec['objects']),'materials':sorted(set(o.data.materials[0].name for o in rec['objects'])),'bones':len(rig.data.bones),'unweightedVertices':sum(sum(1 for v in o.data.vertices if not v.groups) for o in rec['objects'])}
    # Exact copies of body sleeve, cuff, palm, glove and digit meshes + same skeleton.
    fp=rig.copy();fp.data=rig.data.copy();fp.name=id+'_FirstPersonRig';bpy.context.collection.objects.link(fp);fp.animation_data_clear()
    for o in arm_sources[id]:
        dup=o.copy();dup.data=o.data.copy();bpy.context.collection.objects.link(dup);dup.parent=fp
        for mod in dup.modifiers:
            if mod.type=='ARMATURE':mod.object=fp
    # Forward relaxed FP pose baked into exported rest geometry; preserve named bones and weights.
    for side in ['L','R']:
        fp.pose.bones['upper_arm.'+side].rotation_euler.x=math.radians(57)
        fp.pose.bones['forearm.'+side].rotation_euler.x=math.radians(32)
    # Keep same rest rig and authored first-person pose as constant clip.
    a=bpy.data.actions.new('first_person_relaxed');fp.animation_data_create();fp.animation_data.action=a
    for p in fp.pose.bones:p.keyframe_insert('rotation_euler',frame=1);p.keyframe_insert('rotation_euler',frame=24)
    tr=fp.animation_data.nla_tracks.new();tr.name='first_person_relaxed';tr.strips.new('first_person_relaxed',1,a);fp.animation_data.action=None
    # Eye-relative root for camera attachment: Blender +Y forward, glTF -Z forward.
    fp.location=(0,0,-rec['eyeHeight']+.24)
    export_rig(OUT/'export'/f'{id}-arms.glb',fp)
    rec['fp']=fp
for kind,v in optics.items():
    for tr in v['pivot'].animation_data.nla_tracks:tr.mute=False
    export_optical(OUT/'export'/f'{kind}.glb',v)
    for tr in v['pivot'].animation_data.nla_tracks:tr.mute=True
    v['pivot'].rotation_euler=(0,0,0)
    metrics[kind]={'vertices':sum(len(o.data.vertices) for o in v['meshes']),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in v['meshes']),'lensXBounds':[min(q.co.x for q in v['lens'].data.vertices),max(q.co.x for q in v['lens'].data.vertices)],'lensMeshCount':1}
(OUT/'geometry.json').write_text(json.dumps(metrics,indent=2)+'\n')
for id,rec in records.items():
    for label,root in [(id+' Body',rec['rig']),(id+' First Person',rec['fp'])]:
        collection=bpy.data.collections.new(label);scene.collection.children.link(collection)
        for o in descendants(root):
            for old in list(o.users_collection):old.objects.unlink(o)
            collection.objects.link(o)
for k,opt in optics.items():
    collection=bpy.data.collections.new(k+' Optical');scene.collection.children.link(collection)
    for o in descendants(opt['root']):
        for old in list(o.users_collection):old.objects.unlink(o)
        collection.objects.link(o)
# Save editable Blender project before adding a review studio; reference footage is not linked.
scene.frame_set(1)
for rig in rigs.values():
    rig.animation_data.action=None
    for p in rig.pose.bones:p.rotation_euler=(0,0,0);p.location=(0,0,0)
for rec in records.values():rec['fp'].hide_render=True
for o in bpy.data.objects:o.select_set(False)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'source'/'commons-founders.blend'))
print('FOUNDER_EXPORT_COMPLETE',json.dumps(metrics))
