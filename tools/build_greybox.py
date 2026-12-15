#!/usr/bin/env python3
"""Build original, intentionally schematic SVG placeholders; no external assets."""
import json, pathlib, re, html, hashlib, collections
R=pathlib.Path(__file__).resolve().parents[1]; C=R/'src/content'; A=R/'assets'; G=A/'greybox'; G.mkdir(exist_ok=True)
def load(p): return json.loads(p.read_text(encoding='utf-8'))
def dump(p,d): p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
m=load(C/'narrative_manifest.json'); chars=load(C/'characters.json'); names={x['id']:x['displayName'] for x in chars}; names.update(npc_male_gray='Bro',npc_female_gray='Classmate'); heroes=['hsiabo','qvb','big_c','big_a','gia','jj','big_j','melody']; scenes=[s for f in m['sceneFiles'] for s in load(C/f)]; entries={}
colors=dict(zip(heroes,['#b8a36d','#b9a6cb','#94a4c2','#9cb6a6','#bda08d','#d2b76e','#c69cac','#a69dc5']))
def txt(x,y,t,size=18,fill='#e9e7ed'):
 return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="sans-serif" font-size="{size}" fill="{fill}">{html.escape(str(t))}</text>'
def svg(w,h,body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>\n'
def register(key,kind,w,h,body,anchor=(.5,1),pack='core',label=None,shared=None):
 if key in entries:return
 fn=shared or (re.sub(r'[^a-zA-Z0-9_-]','_',key)[:95]+'_'+hashlib.sha1(key.encode()).hexdigest()[:8]+'.svg'); f=G/fn
 if not f.exists(): f.write_text(svg(w,h,body),encoding='utf-8')
 entries[key]={'kind':kind,'placeholderPath':f'assets/greybox/{fn}','approvedPath':None,'status':'placeholder','width':w,'height':h,'anchor':list(anchor),'pack':pack,'label':label or key,'rights':'original schematic placeholder'}
def portrait(c,exp):
 color=colors.get(c,'#92969f'); label=names[c]; eyes='<path d="M131 105h13 M176 105h13" stroke="#393b46" stroke-width="4" stroke-linecap="round"/>'
 mouth={'smile':'M145 130Q160 145 175 130','laugh':'M145 129Q160 151 175 129Z','annoyed':'M147 135h26','surprised':'M153 135a7 8 0 1 0 14 0a7 8 0 1 0 -14 0'}.get(exp,'M148 134h24')
 body=f'<circle cx="160" cy="109" r="63" fill="#a4a7ae" stroke="#666b76" stroke-width="3"/><path d="M65 355V264Q65 192 160 192Q255 192 255 264V355Z" fill="{color}" stroke="#626571" stroke-width="3"/>{eyes}<path d="{mouth}" fill="none" stroke="#393b46" stroke-width="4"/>'
 if exp=='head_scratch':body+='<path d="M240 270L263 176L211 75" stroke="#a4a7ae" stroke-width="28" fill="none" stroke-linecap="round"/>'
 body+='<rect x="35" y="373" width="250" height="70" rx="9" fill="#303340"/>'+txt(160,400,label,24)+txt(160,426,exp,17,'#b8b8c6')
 register(f'characters/{c}/vn/{exp}.png','portrait',320,480,body,pack='characters',label=f'{label} / {exp}')
def bg(key,label=None,kind='background',pack='world'):
 label=label or key.split('/')[-1].rsplit('.',1)[0].replace('_',' ').title(); body='<rect width="960" height="540" fill="#424651"/><path d="M0 0H960V335H0Z" fill="#555b65"/><path d="M0 335L960 335L960 540H0Z" fill="#393e48"/><path d="M0 335H960 M480 335V540 M240 335L90 540 M720 335L870 540" stroke="#777e89" stroke-width="2" opacity=".5"/><rect x="260" y="35" width="440" height="80" rx="10" fill="#2c303b"/>'+txt(480,69,label,24)+txt(480,95,'GREYBOX · replaceable asset',15,'#b4b7c0')
 register(key,kind,960,540,body,pack=pack,label=label)
def chibi(c,d,pose,frame):
 color=colors.get(c,'#969ba4'); label=names[c]; y=96 if pose=='sleep' else 52 if pose=='sit' else 36; # simple pose geometry, feet anchor 112
 if pose=='sleep': body='<rect x="22" y="78" width="84" height="28" rx="14" fill="#a3a6af"/>'
 else:
  bob=frame%2*2 if pose in ['idle','walk'] else 0; y+=bob; offset=5 if pose=='walk' and frame%2 else 0
  body=f'<ellipse cx="64" cy="112" rx="26" ry="6" fill="#303340" opacity=".3"/><circle cx="64" cy="{y}" r="18" fill="#a9adb5" stroke="#5b606c" stroke-width="2"/><rect x="46" y="{y+18}" width="36" height="35" rx="11" fill="{color}" stroke="#666b76" stroke-width="2"/><path d="M54 {y+51} L{54-offset} 112 M74 {y+51} L{74+offset} 112" stroke="#565a67" stroke-width="9" stroke-linecap="round"/>'
  if pose in ['scratch','head_scratch']:body+=f'<path d="M80 {y+31} L96 {y+12} L80 {y-11}" stroke="#a9adb5" stroke-width="7" fill="none" stroke-linecap="round"/>'
  if pose in ['study','pc','phone']:body+=f'<rect x="58" y="{y+35}" width="23" height="15" rx="2" fill="#d7d9df" stroke="#5b606b"/>'
  # visible directional chevron on head, no likeness
  dx=8 if d in ['ne','se'] else -8; dy=-5 if d in ['ne','nw'] else 5
  body+=f'<path d="M64 {y}l{dx} {dy}" stroke="#363945" stroke-width="4" stroke-linecap="round"/>'
 body+=txt(64,13,label,12,'#383c48')+txt(64,126,f'{d.upper()} · {pose}',10,'#383c48')
 register(f'characters/{c}/chibi/{d}/{pose}_{frame:02}.png','sprite',128,128,body,anchor=(.5,.875),pack='characters',label=f'{label} {d} {pose} {frame}')
for c in heroes:
 for exp in ['master','neutral','smile','laugh','annoyed','surprised','embarrassed','serious','thoughtful']+(['head_scratch','confident','skeptical','tired'] if c=='hsiabo' else []):portrait(c,exp)
for c in heroes+['npc_male_gray','npc_female_gray']:
 for d in ['ne','nw','se','sw']:
  for pose,n in [('idle',4),('walk',6)]+([('scratch',8),('sit',4),('study',4),('pc',4),('phone',4),('sleep',4),('thinking',4),('talking',4),('embarrassed',4)] if c=='hsiabo' else []):
   for f in range(n):chibi(c,d,pose,f)
for c in ['qvb','big_c','big_a']:
 for f,pose in enumerate(['FORWARD','SHOULDER','WARNING','TURNING','LOOKING BACK','COMPLETE']):
  # intentionally distinct geometric orientations; stage labels used only for debug/tutorial if desired
  cx=130+f*3; body=f'<path d="M45 210V166Q45 {128-f*3} 130 128Q215 128 215 166V210Z" fill="{colors[c]}" stroke="#777c85" stroke-width="3"/><ellipse cx="{cx}" cy="78" rx="{50-f*3}" ry="59" fill="#a2a6ae" stroke="#676d77" stroke-width="3"/>'
  if f>=1:body+=f'<path d="M{cx-30} 122 Q{cx} 130 {cx+32} {117-f*2}" stroke="#626875" stroke-width="5" fill="none"/>'
  if f>=2:body+=f'<path d="M{cx+12} 77l{10+f*2} 8 -{10+f*2} 6" fill="none" stroke="#343946" stroke-width="4"/>'
  if f>=4:body+=f'<circle cx="{cx+10}" cy="70" r="4" fill="#333946"/><circle cx="{cx-10}" cy="70" r="4" fill="#333946"/>'
  body+=txt(130,238,names[c],18,'#333946')+txt(130,254,pose,12,'#333946')
  register(f'characters/{c}/rizz/turn_{f:02}.png','rizz_frame',260,260,body,pack='school',label=f'{names[c]} {pose}')
for k in m['assetKeys']:
 if k not in entries:bg(k)
for k in ['backgrounds/pov/classroom_forward.webp','backgrounds/pov/classroom_target.webp','ui/title.webp']:
 bg(k,'Hsiabo’s Harem' if k=='ui/title.webp' else k.split('/')[-1].split('.')[0].replace('_',' ').title(),pack='core')
locations=['bedroom','school_gate','classroom','corridor','school_library','cafeteria','science_lab','english_classroom','vex_lab','sports_field','courtyard','cafe','park','cinema','arcade','restaurant','mall','amusement_park','vex_venue','mun_venue','airport','japan_station','japan_street','japan_riverside']
for loc in locations:bg(f'world/{loc}/concept.webp',loc.replace('_',' ').title(),'world_reference')
props=['bed','desk','pc','keyboard','chair','bookshelf','books','school_desk','school_chair','blackboard','teacher_desk','door','window','cafe_table','cafe_chair','counter','workbench','robot','cabinet','floor_tile','wall_tile','memory_shelf','portal','spawn_marker']
def prop(k,label,kind='prop'):
 body='<path d="M10 65L64 36L118 65L64 95Z" fill="#9b9fa7" stroke="#555b66" stroke-width="2"/><path d="M10 65V89L64 119V95Z" fill="#747a84"/><path d="M118 65V89L64 119V95Z" fill="#878d96"/><rect x="7" y="4" width="114" height="24" rx="4" fill="#353945"/>'+txt(64,20,label[:22],10)
 register(k,kind,128,128,body,anchor=(.5,.85),pack='world',label=label)
for p in props:prop('world/props/'+p+'.png',p)
for mem in load(C/'collectibles/memories.json')['items']:
 prop(mem['assetKey'],mem['name'],'memory'); prop('memory.'+mem['id'],mem['name'],'memory')
for s in scenes:bg('cg/'+s['id']+'.webp',s['title'],'cg','story')
dump(A/'asset-registry.json',{'schemaVersion':1,'rootRelativeToHandoff':True,'policy':'approvedPath when verified and selected; else placeholderPath; unknown key -> generated labeled local fallback. Logical extension is not MIME. No external network.','entries':entries})
# Exact dispatch inventory, plus calendar-specific flags that may not be in scene manifest.
cal=load(C/'calendar/first30.json'); ev=[e for d in cal['days'] for e in d['events']]; bytrigger=collections.defaultdict(list)
for s in scenes:bytrigger[s['trigger']].append(s['id'])
calflags=sorted({r.split(':',1)[1] for e in ev for r in e.get('requires',[]) if r.startswith('flag:')}); ext=sorted(set(m['externalOrDefaultFlags'])|set(calflags)-set(m['authoredFlags']))
dump(R/'config/content-coverage.json',{'note':'Inventory only, not implementation. All entries require actual handlers or documented default; QA fixture does not prove normal reachability.','triggerSceneIds':dict(bytrigger),'externalOrDefaultFlags':ext,'authoredFlags':m['authoredFlags'],'calendarRequires':sorted({r for e in ev for r in e.get('requires',[])}),'calendarMissHandlers':sorted({e.get('onMiss','none') for e in ev}),'calendarKinds':sorted({e['kind'] for e in ev}),'logicalStoryAssetKeys':m['assetKeys']})
# Illustrative scene topology, not actual school layout. Explicit grid footprint/spawn templates for implementation.
links={'bedroom':[],'school_gate':['courtyard'],'courtyard':['school_gate','corridor','sports_field','cafeteria','vex_lab'],'corridor':['courtyard','classroom','school_library','science_lab','english_classroom']}
for a,bs in list(links.items()):
 for b in bs:
  links.setdefault(b,[])
  if a not in links[b]:links[b].append(a)
world={}
for loc in locations:
 large=loc in ['courtyard','corridor','sports_field','vex_venue','mun_venue','japan_street','mall']; w,h=(24,18) if large else (14,12)
 ps=[]
 if loc=='bedroom': ps=[{'id':p,'assetKey':f'world/props/{p}.png','cell':cell,'footprint':fp,'interaction':act} for p,cell,fp,act in [('bed',[2,2],[2,3],'sleep'),('desk',[9,2],[3,2],'book'),('pc',[10,2],[1,1],'hsr'),('memory_shelf',[2,8],[3,1],'memories')]]
 if loc=='classroom':ps=[{'id':f'desk_{i}','assetKey':'world/props/school_desk.png','cell':[2+(i%5)*2,2+(i//5)*2],'footprint':[1,1],'interaction':'class' if i==0 else None} for i in range(15)]
 portals=[{'to':b,'cell':[w-1,2+i*2],'spawn':[w-2,2+i*2]} for i,b in enumerate(links.get(loc,[]))]
 world[loc]={'size':[w,h],'camera':'follow' if large else 'fixed','spawn':[1,h-2],'props':ps,'portals':portals,'travelMenu':loc in ['bedroom','school_gate','cafe','park','cinema','arcade','restaurant','mall','amusement_park','vex_venue','mun_venue','airport','japan_station','japan_street','japan_riverside']}
dump(R/'config/world-layouts.json',{'note':'Provisional fictional greybox layouts; agent should complete interaction and collision design, NPC seats and return spawn mapping. Geometry is independent of art.','tile':[64,32],'scenes':world,'aliases':{'library':'school_library','school_cafeteria':'cafeteria','school_corridor':'corridor','school_entrance':'school_gate','mun_committee':'mun_venue'},'travelFromCampusMinutes':{'bedroom':25,'cafe':20,'mall':30,'cinema':25,'arcade':30,'vex_venue':45,'mun_venue':40,'park':20,'restaurant':30,'amusement_park':60}})
print('Generated',len(entries),'registry keys,',len(list(G.glob('*.svg'))),'SVGs,',len(world),'map templates')
