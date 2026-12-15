#!/usr/bin/env python3
"""Validate authored content, without requiring the unbuilt game runtime."""
import json, pathlib, collections, re, sys
from jsonschema import Draft202012Validator
R=pathlib.Path(__file__).resolve().parents[1]; C=R/'src/content'
def load(p):return json.loads(p.read_text(encoding='utf-8'))
m=load(C/'narrative_manifest.json'); schema=load(C/'scene.schema.json'); Draft202012Validator.check_schema(schema); v=Draft202012Validator(schema)
all_s=[]; errors=[]; speakers={c['id']:c for c in load(C/'characters.json')}; expressions=set('neutral smile laugh annoyed surprised embarrassed serious thoughtful head_scratch confident skeptical tired'.split()); assets=set(); counters=collections.Counter(); options=0
for file in m['sceneFiles']:
 data=load(C/file)
 for e in v.iter_errors(data):errors.append(f'{file}: {e.json_path}: {e.message}')
 all_s.extend(data)
by={s['id']:s for s in all_s}
if len(by)!=len(all_s):errors.append('duplicate scene IDs')
for s in all_s:
 sid=s['id']; nodes={n['id']:n for n in s['nodes']}; assets.add(s['background'])
 if len(nodes)!=len(s['nodes']):errors.append(sid+': duplicate node IDs')
 if s['character'] is not None and s['character'] not in speakers:errors.append(sid+': unknown character')
 reached=set(); active=set()
 def walk(k):
  if k in active:errors.append(sid+': cycle at '+k);return
  if k in reached:return
  if k not in nodes:errors.append(sid+': unknown next '+k);return
  reached.add(k);active.add(k);n=nodes[k]
  if n['type']=='line':walk(n['next'])
  if n['type']=='choice':
   if not any(not o['conditions'] for o in n['choices']):errors.append(sid+': no unconditional choice')
   for o in n['choices']:walk(o['next'])
  active.remove(k)
 walk(s['entry'])
 if reached!=set(nodes):errors.append(sid+': unreachable nodes')
 conds=list(s['conditions']); effects=[]
 for n in s['nodes']:
  counters[n['type']]+=1; effects.extend(n.get('effects',[]))
  if n['type']=='line':
   if n['speaker'] not in speakers:errors.append(sid+': invalid speaker')
   if n['portrait']:
    assets.add(n['portrait'])
    if n['expression'] not in expressions or n['portrait']!=f"characters/{n['speaker']}/vn/{n['expression']}.png":errors.append(sid+': invalid expression path')
   for token in re.findall(r'\{\{(.*?)\}\}',n['text']):
    if token!='resources.stellar_jade':errors.append(sid+': invalid interpolation')
  for o in n.get('choices',[]):
   options+=1;conds.extend(o['conditions']);effects.extend(o['effects'])
 for c in conds:
  if c['type']=='scene_completed' and c['sceneId'] not in by:errors.append(sid+': missing prerequisite '+c['sceneId'])
 for e in effects:
  if e['type']=='unlock_ending' and (e['endingId'] not in by or by[e['endingId']]['category']!='endings'):errors.append(sid+': missing ending')
 if s['category']=='endings' and not any(e['type']=='unlock_ending' for e in effects):errors.append(sid+': ending not unlocked')
# Check dependency cycles for hard scene prerequisites.
seen=set();visiting=set()
def deps(k):
 if k in visiting:errors.append('prerequisite cycle at '+k);return
 if k in seen or k not in by:return
 visiting.add(k)
 for c in by[k]['conditions']:
  if c['type']=='scene_completed':deps(c['sceneId'])
 visiting.remove(k);seen.add(k)
for k in by:deps(k)
counts=collections.Counter(s['category'] for s in all_s)
if dict(counts)!=m['counts'] or dict(counters)!=m['nodes'] or options!=m['choiceOptions']:errors.append('manifest counts differ')
if assets!=set(m['assetKeys']):errors.append('manifest asset keys differ')
for c in ['qvb','big_c','big_a','gia','jj','big_j','melody']:
 for n in range(1,9):
  if f'{c}.route.{n:02}' not in by:errors.append(f'{c}: missing route {n}')
 for e in ['romance','friendship','bad']:
  if f'{c}.ending.{e}' not in by:errors.append(f'{c}: missing ending {e}')
 if f'{c}.mutual_interest' not in by:errors.append(f'{c}: missing consent event')
report={'status':'PASS' if not errors else 'FAIL','scenes':len(all_s),'categories':dict(counts),'nodes':dict(counters),'choiceOptions':options,'logicalAssetKeys':len(assets),'errors':errors,'notTested':['actual game runtime','asset files from Muse','scheduler and external flags','balance and full route reachability in engine','semantic review of user-provided vocabulary and distractors']}
(R/'validation_report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2));sys.exit(bool(errors))
