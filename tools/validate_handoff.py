#!/usr/bin/env python3
import pathlib,json,xml.etree.ElementTree as ET,hashlib,collections,sys
R=pathlib.Path(__file__).resolve().parents[1]; C=R/'src/content'
def j(p):return json.loads(p.read_text(encoding='utf8'))
m=j(C/'narrative_manifest.json'); a=j(R/'assets/asset-registry.json')['entries']; s=[x for f in m['sceneFiles'] for x in j(C/f)]; ids={x['id'] for x in s}; errors=[]
for k in m['assetKeys']:
 if k not in a:errors.append('missing logical story asset '+k)
for k,v in a.items():
 p=R/v['placeholderPath']
 try:
  if not p.resolve().is_relative_to(R.resolve()):raise ValueError('outside root')
  svg=ET.parse(p).getroot(); assert svg.tag.endswith('svg'); assert int(svg.attrib['width'])==v['width'] and int(svg.attrib['height'])==v['height']; assert v['approvedPath'] is None
 except Exception as e:errors.append(f'{k}: invalid placeholder {e}')
cal=j(C/'calendar/first30.json');ev=[e for d in cal['days'] for e in d['events']]; q=j(C/'vocabulary/questions.json')['questions'];words=j(C/'vocabulary/words.json')['words'];mem=j(C/'collectibles/memories.json')['items'];out=j(C/'calendar/outing_catalog.json'); coverage=j(R/'config/content-coverage.json')
for e in ev:
 if e.get('sceneId') and e['sceneId'] not in ids:errors.append('unknown calendar scene '+e['sceneId'])
for item in mem:
 if item['assetKey'] not in a or 'memory.'+item['id'] not in a:errors.append('memory asset '+item['id'])
for x in q:
 if x['wordId'] not in {w['id'] for w in words if w['gradedEligible']}:errors.append('question ineligible '+x['id'])
 if 'options' in x and not 0<=x['correctIndex']<len(x['options']):errors.append('question index '+x['id'])
for name,n,expected in [('scenes',len(s),1000),('calendar events',len(ev),221),('calendar days',len(cal['days']),30),('words',len(words),196),('questions',len(q),567),('memories',len(mem),70),('outings',len(out),35)]:
 if n!=expected:errors.append(f'{name}: {n} != {expected}')
if {x['id'] for x in s} != {i for v in coverage['triggerSceneIds'].values() for i in v}:errors.append('trigger coverage inventory mismatch')
report={'status':'FAIL' if errors else 'PASS','scenes':len(s),'placeholderKeys':len(a),'svgFiles':len(list((R/'assets/greybox').glob('*.svg'))),'calendarEvents':len(ev),'words':len(words),'questions':len(q),'memories':len(mem),'mapTemplates':len(j(R/'config/world-layouts.json')['scenes']),'errors':errors,'limitations':['static only; no actual game implementation or runtime tests','map templates and balance are proposed','vocabulary semantic review pending','no Muse final art, real account credentials, live backend, installers or deployment']}
(R/'handoff_validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));sys.exit(bool(errors))
