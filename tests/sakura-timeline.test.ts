import { expect,it } from 'vitest';
import { CORE_ROMANCE_CANDIDATES, SCENES_BY_ID } from '@hsiabo/content';
import {
  createNewGameState, createDefaultAccountMeta, getActiveNode, advanceActiveScene,
  selectActiveSceneChoice, getAvailableOutingsForCharacter, bookOutingOrDateAction,
  executeBookingAction, getDayIndex, getRouteChapterMinDay, toAbsoluteMinute,
  talkToNpcAction, getEventsForDay, filterPhoneScenesByContext, isPhoneSceneContextEligible,
  evaluateDeviceAccess, planOrDepartJapanAction, munAction, startScene, advanceClockWithBoundaries,
  getCharacterStoryStatus, evaluateConditions, triggerAnyEligibleEnding, type GameState
} from '@hsiabo/game-core';

const meta = createDefaultAccountMeta();
function fresh(day=1,time=420) {
  const state = createNewGameState({ startWithIntroScene:false, fictionalRomanceEnabled:true, giaFictionalPeerApproved:true });
  state.virtualMinute = toAbsoluteMinute(day,time);
  return state;
}
function finish(s:GameState,choice=0) {
  for(let i=0;s.activeScene && i<150;i++) {
    const node = getActiveNode(s.activeScene);
    s = node?.type==='choice' ? selectActiveSceneChoice(s,choice).state : advanceActiveScene(s).state;
  }
  expect(s.activeScene).toBeNull();
  return s;
}
const done = { count:1,firstDay:1,lastDay:1 };
for(const who of CORE_ROMANCE_CANDIDATES) {
  it('plays every main chapter, required appointments and final decision for '+who,()=>{
    let s=fresh();
    for(const id of ['common.02','common.03','common.04','common.09','common.11','melody.route.01']) s.completedScenes[id]=done;
    if(who==='melody') delete s.completedScenes['melody.route.01'];
    s.calendar.attendedEventIds.push('d06.scrimmage');
    s.player.rizz=60;
    s.player.cashTwd=5000;
    const jp=['melody','big_j'].includes(who);
    for(const suffix of ['01','02','03','04','05','06','07','mutual_interest','08']) {
      const id=who+(suffix==='mutual_interest'?'.':'.route.')+suffix;
      let day=Math.max(getDayIndex(s.virtualMinute)+1,getRouteChapterMinDay(who,id),jp && suffix==='06'?27:0);
      if(id==='qvb.route.06') while(day%7!==6) day++;
      if(who==='big_c') while(day%7===6 || day%7===0) day++;
      if(id==='big_c.route.01') s.currentMapId='classroom';
      if(id==='big_c.route.04') s.currentMapId='cafeteria';
      if(id==='big_c.route.08') s.currentMapId='corridor';
      const minute=id==='big_c.route.01'?510:id==='big_c.route.04'?735:id==='big_c.route.08'?955:
        id==='qvb.route.06'?900:['qvb.route.02','melody.route.04'].includes(id)?1260:who==='gia' && suffix==='06'?1140 : who==='jj' && suffix==='02'?1290 : who==='melody' && suffix==='08'?720:1080;
      if(jp && suffix==='06') {
        s.virtualMinute=toAbsoluteMinute(26,990);
        s=finish(planOrDepartJapanAction(s,meta,'approve_plan').result.state);
        s=planOrDepartJapanAction(s,meta,'depart').result.state;
        expect(s.inJapan).toBe(true);
      }
      s.virtualMinute=toAbsoluteMinute(day,minute);
      s.player.energy=100;
      const scene=SCENES_BY_ID[id];
      if(scene.trigger==='interaction'){
        const status=getCharacterStoryStatus(s,who,evaluateConditions,'in_person');
        expect(status.nextSceneId,id+' '+status.hint).toBe(id);
        const result=talkToNpcAction(s,meta,who,status.actionKind).result;
        expect(result.triggeredSceneId,id+' '+result.message).toBe(id);
        s=result.state;
      }else{
        const offer=getAvailableOutingsForCharacter(s,who).find(o=>o.sceneId===id);
        expect(offer?.eligible,id+' '+offer?.blockedReason).toBe(true);
        const booked=bookOutingOrDateAction(s,meta,{character:who,sceneId:id,day,minuteOfDay:minute}).result;
        expect(booked.ok,id+' '+booked.message).toBe(true);
        const result=executeBookingAction(booked.state,meta,booked.state.bookings[0].id).result;
        expect(result.triggeredSceneId,id+' '+result.message).toBe(id);
        s=result.state;
      }
      s=finish(s);
      expect(s.completedScenes[id],id).toBeDefined();
    }
    expect(s.flags[who+'.outcome']).toBe('romance');
    expect(s.completedScenes[who+'.ending.romance']).toBeDefined();
    expect(s.worldlineEnded).toBe(false);
  });
}
it('does not debit cash, grant stats or start a story on invalid bookings',()=>{
  const s=fresh(10,1080);
  s.player.rizz=90;
  const before=structuredClone(s);
  expect(bookOutingOrDateAction(s,meta,{character:'melody',sceneId:'melody.route.06',day:26,minuteOfDay:1080}).result.ok).toBe(false);
  expect(startScene(s,'melody.route.06').started).toBe(false);
  expect(bookOutingOrDateAction(s,meta,{character:'qvb',sceneId:'qvb.outing.park.01',day:11,minuteOfDay:500}).result.ok).toBe(false);
  expect(s).toEqual(before);
  const b=bookOutingOrDateAction(s,meta,{character:'qvb',sceneId:'qvb.outing.park.01',day:11,minuteOfDay:1200}).result.state;
  expect(executeBookingAction(b,meta,b.bookings[0].id).result.ok).toBe(false);
});
it('preserves a late JJ friendship without reopening registration',()=>{
  const s=fresh(10,1170);
  s.completedScenes['jj.route.01']=done;
  const after=finish(talkToNpcAction(s,meta,'jj','route_next','phone').result.state);
  expect(after.completedScenes['jj.route.02']).toBeDefined();
  expect(after.munState.registered).toBe(false);
  expect(munAction(after,meta,'register').result.ok).toBe(false);
  const pending=fresh(9,1260);
  pending.completedScenes['jj.route.02']=done;
  pending.flags['jj.mun_pending']=true;
  expect(munAction(pending,meta,'register').result.ok).toBe(false);
  pending.virtualMinute--;
  const start=munAction(pending,meta,'register').result;
  expect(start.ok).toBe(true);
  expect(start.state.munState.registered).toBe(false);
  expect(finish(start.state,1).munState.registered).toBe(false);
});
it('applies travel leave, returns on D31 and permits a video farewell',()=>{
  const s=fresh(26,955);
  s.japanPlanApproved=s.japanBudgetArranged=true;
  expect(planOrDepartJapanAction(s,meta,'depart').result.ok).toBe(false);
  s.virtualMinute+=15;
  const trip=planOrDepartJapanAction(s,meta,'depart').result.state;
  expect(getEventsForDay(trip,29).some(e=>e.kind==='class')).toBe(false);
  expect(getEventsForDay(trip,29).some(e=>e.kind==='deadline')).toBe(true);
  const home=advanceClockWithBoundaries(trip,toAbsoluteMinute(31,1080)).state;
  expect(home.inJapan).toBe(false);
  home.completedScenes['melody.route.07']=done;
  home.completedScenes['melody.mutual_interest']=done;
  const call=talkToNpcAction(home,meta,'melody','route_finale','phone').result;
  expect(call.state.activeScene?.history[0].text).toContain('視訊');
  expect(triggerAnyEligibleEnding(home,meta).result.ok).toBe(false);
});
it('checks exact campus boundaries, weekday, sleep and strict empty pools',()=>{
  for(const [minute,allowed] of [[459,true],[460,false],[949,false],[950,true]] as const)
    expect(evaluateDeviceAccess({...fresh(1,minute),currentMapId:'classroom'}).phone.allowed).toBe(allowed);
  expect(evaluateDeviceAccess({...fresh(1,490),currentMapId:'classroom'}).computer.messagingAllowed).toBe(false);
  expect(evaluateDeviceAccess({...fresh(6,490),currentMapId:'classroom'}).phone.allowed).toBe(true);
  expect(filterPhoneScenesByContext(fresh(),[{id:'boys.normal.01'}])).toEqual([]);
  expect(isPhoneSceneContextEligible(fresh(10,900),'exp3.group.045')).toBe(false);
  expect(isPhoneSceneContextEligible(fresh(2,5),'exp3.daily.big_j.25')).toBe(false);
  const night=finish(startScene(fresh(1,1320),'exp3.daily.jj.26').state);
  expect(isPhoneSceneContextEligible(night,'jj.daily.01')).toBe(false);
});

it('keeps the opening tutorial and all 25 feature gates aligned',async()=>{
  const {FEATURE_GATES,isFeatureUnlocked}=await import('../apps/game/src/ui/featureGates');
  expect(Object.keys(FEATURE_GATES)).toHaveLength(25);
  const s=fresh();
  s.hsiabopedia.secretBookMinutes=30;
  expect(isFeatureUnlocked('evening_free_life',s)).toBe(false);
  expect(isFeatureUnlocked('grades',s)).toBe(false);
  s.completedScenes['common.09']=done;
  expect(isFeatureUnlocked('outings',s)).toBe(false);
  s.virtualMinute=toAbsoluteMinute(2,610);
  s.completedScenes['common.05']=done;
  expect(isFeatureUnlocked('grades',s)).toBe(true);
  expect(isFeatureUnlocked('annotation',s)).toBe(false);
  expect(isFeatureUnlocked('city_map',s)).toBe(false);
  expect(isFeatureUnlocked('city_map',fresh(2,950))).toBe(true);
  expect(isFeatureUnlocked('vocab',fresh(3,599))).toBe(false);
  expect(isFeatureUnlocked('vocab',fresh(3,600))).toBe(true);
  expect(isFeatureUnlocked('vex_venue',fresh(5))).toBe(false);
  expect(isFeatureUnlocked('endings_progress',fresh(6))).toBe(false);
  expect(isFeatureUnlocked('endings_progress',fresh(7))).toBe(true);
  expect(isFeatureUnlocked('japan_trip',fresh(23))).toBe(true);
});
it('runs the D6 scrimmage introductions and D7 invitation through the event dispatcher',async()=>{
  const {attendSpecialCalendarEventAction,movePlayerToMap,commitVexMatchAction}=await import('@hsiabo/game-core');
  let s=fresh(6,495);
  s.completedScenes['common.02']=done;
  s=finish(movePlayerToMap(s,meta,'vex_venue',[6,5]).result.state);
  expect(s.completedScenes['common.11']).toBeDefined();
  s=finish(commitVexMatchAction(s,meta,{score:60,opponentScore:50,simulated:true}).result.state);
  for(const [event,d,t,id] of [['d06.gia',6,740,'gia.route.01'],['d06.jj',6,800,'jj.route.01'],['d07.mun_invite',7,1290,'jj.route.02']] as const) {
    s=advanceClockWithBoundaries(s,toAbsoluteMinute(d,t)).state;
    const res=attendSpecialCalendarEventAction(s,meta,event).result;
    expect(res.triggeredSceneId,res.message).toBe(id);
    s=finish(res.state);
  }
  expect(s.munState.registered).toBe(true);
});
it('keeps all 46 message rules out of the fallback pool at 04:00', async()=>{
  const {PHONE_SCENE_CONSTRAINTS}=await import('@hsiabo/game-core');
  const pool=Object.keys(PHONE_SCENE_CONSTRAINTS).map(id=>({id}));
  expect(pool.length).toBe(46);
  for(let day=1;day<=7;day++) expect(filterPhoneScenesByContext(fresh(day,240),pool)).toEqual([]);
});

import { getEligibleStageChat, markMessageThreadRead, resolveSceneLineText } from '@hsiabo/game-core';

it('reserves the worksheet for school mornings and lunch for the cafeteria',()=>{
  const s=fresh(1,990);
  s.completedScenes['common.02']=done;
  s.currentMapId='school_library';
  expect(startScene(s,'big_c.route.01').started).toBe(false);
  s.virtualMinute=toAbsoluteMinute(2,510);
  s.currentMapId='classroom';
  expect(startScene(s,'big_c.route.01').started).toBe(true);
  s.completedScenes['big_c.route.03']=done;
  s.virtualMinute=toAbsoluteMinute(9,735);
  s.currentMapId='cafeteria';
  expect(startScene(s,'big_c.route.04').started).toBe(true);
  s.flags.lunchDay=9;
  expect(startScene(s,'big_c.route.04').started).toBe(false);
});
it('distinguishes reading, replying and finishing HSR without losing Jeanelle',()=>{
  const s=fresh();
  const line=(state:GameState,id:string)=>{
    const node=SCENES_BY_ID['common.09'].nodes.find(n=>n.id===id);
    if(node?.type!=='line') throw Error(id);
    return resolveSceneLineText(state,node,'common.09');
  };
  expect(line(s,'s03')).toContain('未讀');
  const read=markMessageThreadRead(s,meta,'dm_melody').result.state;
  expect(line(read,'s03')).not.toContain('未讀');
  expect(line(read,'s04')).toContain('回 Melody');
  read.completedScenes['exp3.daily.melody.03']=done;
  expect(line(read,'s04')).not.toContain('回 Melody');
  for(const state of [read,s]){
    state.virtualMinute=toAbsoluteMinute(1,1100);
    state.completedScenes['common.09']=done;
    if(state===s) state.player.hsrDailyDoneDay=1;
    const result=startScene(state,'melody.route.01');
    expect(result.state.activeScene?.nodeId).toBe('x0_6');
    const end=finish(result.state);
    expect(end.completedScenes['melody.route.01']).toBeDefined();
    expect(end.messages.threads.dm_melody.unreadCount).toBe(0);
    expect(end.messages.threads.dm_melody.messages.some(m=>m.senderId==='narrator')).toBe(false);
  }
});
it('never samples physical base conversations over the phone',()=>{
  const s=fresh(6,860);
  let sampled=0;
  for(const who of CORE_ROMANCE_CANDIDATES) for(let seed=1;seed<=40;seed++){
    s.rngSeed=seed;
    const pick=getEligibleStageChat(s,who,evaluateConditions,{contextMode:'phone'}).scene;
    if(pick && !pick.id.startsWith('exp3.')){ sampled++; expect(pick.mode).toBe('phone'); }
  }
  expect(sampled).toBeGreaterThan(0);
});
it('blocks morning goodnights and duplicate MUN submissions',()=>{
  const s=fresh(8,500);
  for(const id of ['exp3.arc.gia.05.06','exp3.arc.jj.05.06','exp3.arc.melody.05.06','exp3.arc.big_j.03.04'])
    expect(isPhoneSceneContextEligible(s,id)).toBe(false);
  s.munState.registered=true;
  s.munState.paperSubmitted=true;
  expect(munAction(s,meta,'write_paper').result.ok).toBe(false);
});
it('expires practice and skips obsolete Friday notifications on a delayed assignment',()=>{
  const s=fresh(7,900);
  s.completedScenes['common.02']=done;
  s.completedScenes['common.05']=done;
  expect(startScene(s,'common.07b').started).toBe(false);
  expect(startScene(s,'common.08').state.activeScene?.nodeId).toBe('s05b');
});
it('rejects incorrect appointment times before spending a booking slot',()=>{
  const s=fresh(15,600);
  const wrongDay=bookOutingOrDateAction(s,meta,{character:'qvb',sceneId:'qvb.route.06',day:16,minuteOfDay:1020});
  expect(wrongDay.result.message).toContain('星期六');
  const morning=bookOutingOrDateAction(s,meta,{character:'big_j',sceneId:'big_j.route.07',day:28,minuteOfDay:600});
  expect(morning.result.message).toContain('日本傍晚');
});

import { computeNormalizedStage } from '@hsiabo/game-core';

it('allows JJ and other Taiwan heroines to reach mutual_interest and dating before Day 20', () => {
  let s = fresh(15, 1080);
  for (const id of ['common.11', 'jj.route.01', 'jj.route.02', 'jj.route.03', 'jj.route.04', 'jj.route.05', 'jj.route.06']) {
    s.completedScenes[id] = { count: 1, firstDay: 12, lastDay: 12 };
  }
  s.completedScenes['jj.route.07'] = { count: 1, firstDay: 14, lastDay: 14 };
  s.relationships.jj.rawStage = 'friend';
  s.relationships.jj.familiarity = 60;
  s.relationships.jj.trust = 60;
  s.relationships.jj.affection = 60;
  s.player.rizz = 60;
  s.player.cashTwd = 3000;

  expect(computeNormalizedStage('jj', s)).toBe('close_friends');

  // Day 15: jj.mutual_interest unlocks (was Day 25 before fix)
  const miStatus = getCharacterStoryStatus(s, 'jj', evaluateConditions, 'in_person');
  expect(miStatus.nextSceneId).toBe('jj.mutual_interest');
  const miRes = talkToNpcAction(s, meta, 'jj', 'route_next', 'in_person').result;
  expect(miRes.triggeredSceneId).toBe('jj.mutual_interest');
  s = finish(miRes.state, 0);
  expect(computeNormalizedStage('jj', s)).toBe('mutual_interest');

  // Completing an outing after mutual_interest promotes stage to dating
  const booked = bookOutingOrDateAction(s, meta, { character: 'jj', sceneId: 'jj.outing.arcade.01', day: 16, minuteOfDay: 1020 }).result;
  expect(booked.ok, booked.message).toBe(true);
  const execState = { ...booked.state, virtualMinute: toAbsoluteMinute(16, 1020) };
  const outingRes = executeBookingAction(execState, meta, execState.bookings[0].id).result;
  expect(outingRes.ok, outingRes.message).toBe(true);
  s = finish(outingRes.state, 0);
  expect(computeNormalizedStage('jj', s)).toBe('dating');

  // Verify dayLockedUntil extracts unlock day properly from routeBlock
  const locked = fresh(10, 1080);
  for (const id of ['common.11', 'jj.route.01', 'jj.route.02', 'jj.route.03', 'jj.route.04', 'jj.route.05']) {
    locked.completedScenes[id] = { count: 1, firstDay: 8, lastDay: 8 };
  }
  const lockedStatus = getCharacterStoryStatus(locked, 'jj', evaluateConditions, 'in_person');
  expect(lockedStatus.dayLockedUntil).toBe(12);
});
