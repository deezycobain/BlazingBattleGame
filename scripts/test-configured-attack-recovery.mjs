import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const root = process.argv[2] || 'dist';
for (const entry of ['legacy-portrait.html', 'index.html']) {
  const html = await fs.readFile(path.join(root, entry), 'utf8');
  const controllerPath = html.match(/src="([^"]*\/combat-presentation-controller(?:-ironveil)?\.js)"/)?.[1];
  assert.ok(controllerPath, 'generated page must load a combat controller');
  const controller = await fs.readFile(path.join(root, controllerPath), 'utf8');
  const globals = html.match(/^let ACTION_WATCHDOG=null;[\s\S]*?(?=^function animateLegacyLunge)/m)?.[0];
  const functions = ['animateLunge', 'finishAction'].map(name =>
    html.match(new RegExp('^function ' + name + '\\([^\\n]*\\)\\{[\\s\\S]*?^\\}', 'm'))?.[0]);
  assert.ok(globals && functions.every(Boolean), 'generated action lifecycle missing');
  for (const scenario of ['impact', 'completion', 'victory', 'defeat', 'long', 'checkpoint', ...(entry === 'index.html' ? ['deferred', 'wave'] : [])]) {
    let time = 0, next = 0, impacts = 0, completions = 0, chakraTurns = 0, wins = 0, waves = 0;
    const work = new Map();
    const schedule = (callback, delay = 0) => { work.set(++next, { callback, at: time + delay }); return next; };
    const S = {phase:'resolve',ready:{},drag:!['long','checkpoint'].includes(scenario),dragFacing:1,action:'normal',anim:{positions:{}},enemyHp:2,teamHp:2,
      bbArenaEncounter:entry === 'index.html' ? {} : null};
    const window = {
      BlazingAttackPresentation: {
        lockFacing(state, actor) { (state.facing ??= {})[actor] = 1; },
        clearFacing(state, actor) { if (state.facing) delete state.facing[actor]; }
      },
      BlazingArenaEncounters: { hasNext: () => scenario === 'wave' },
      BlazingChakra: { complete() { chakraTurns++; }, checkpoint() { if(scenario==='checkpoint')throw Error('storage unavailable'); } }
    };
    const unit = {abilities:{basic:{delivery:'melee'}},animation_standard:{animations:{
      basic_attack:{frame_ms:scenario === 'long' ? 500 : 90,frames:['a','b','c','d','e','f','g','h']}
    }}};
    const context = vm.createContext({
      window, S, gameStarted:true, performance:{now:()=>time}, console:{error(){},warn(){}},
      setTimeout:schedule, clearTimeout:id=>work.delete(id), requestAnimationFrame:cb=>schedule(cb,16),
      BATTLE_BOUNDS:{left:0,top:0,right:900,bottom:600}, canonicalUnit:()=>unit,
      unitAttackFrames:()=>unit.animation_standard.animations.basic_attack.frames, commonFire:()=>null,
      clearMeteorFullscreenFlash(){}, aliveEnemies:()=>S.enemyHp>0?[{}]:[], alivePairs:()=>S.teamHp>0?[{}]:[],
      startVictorySequence(){ wins++; S.victoryFX={}; },
      bbArenaAdvanceWave(){ if (scenario !== 'wave') return false; waves++; S.phase='charge'; return true; }
    });
    vm.runInContext(controller + '\n' + globals + '\n' + functions.join('\n'), context);
    context.impact = () => {
      impacts++;
      S.enemyHp -= scenario === 'victory' || scenario === 'wave' ? 2 : 1;
      if (scenario === 'defeat') S.teamHp = 0;
      if (['impact','victory','defeat','wave'].includes(scenario)) throw Error('impact threw after mutating HP');
    };
    context.done = () => {
      completions++;
      if (scenario === 'completion' || scenario === 'deferred') throw Error('completion threw');
      vm.runInContext('finishAction();finishAction()', context);
    };
    context.scenario = scenario;
    const actor = entry === 'index.html' ? 'Nio' : 'Test';
    vm.runInContext(`const token=beginActionToken();
      S.bbChakraTurn={unit:{},partner:null,token};armActionWatchdog('player attack',token);
      animateLunge('${actor}',{x:30,y:80},{x:120,y:80},impact,done,'basic_attack',scenario==='deferred');`,context);
    while (work.size) {
      const [id, task] = [...work.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
      work.delete(id); time=task.at;
      assert.ok(time<10_000,'action left callbacks running');
      task.callback(time);
    }
    assert.equal(impacts,1,entry + ' ' + scenario + ' applied damage more or less than once');
    assert.equal(S.enemyHp,scenario === 'victory' || scenario === 'wave' ? 0 : 1);
    assert.equal(chakraTurns,1,entry + ' ' + scenario + ' did not settle exactly once');
    assert.equal(S.bbChakraTurn,null);
    assert.equal(S.anim,null);
    assert.equal(S.ready,null);
    assert.equal(S.drag,false);
    assert.equal(S.phase,scenario === 'victory' || scenario === 'defeat' ? 'resolve' : 'charge');
    assert.equal(wins,scenario === 'victory' ? 1 : 0);
    assert.equal(waves,scenario === 'wave' ? 1 : 0);
    assert.equal(completions,['completion','long','checkpoint','deferred'].includes(scenario) ? 1 : 0);
    console.log('Configured attack PASS:',entry,scenario);
  }

  const cpuTurn = html.match(/^function cpuTurn\(\)\{[\s\S]*?^\}/m)?.[0];
  assert.ok(cpuTurn, 'generated enemy turn missing');
  for (const scenario of ['cancelled movement', 'cancelled windup', 'active turn']) {
    const enemy = { name:'Test Enemy', x:300, y:100, hp:2, gauge:100 };
    const pair = { x:100, y:100, hp:2, maxHp:2 };
    const S = { phase:'cpu', ready:{ ref:enemy }, enemies:[enemy], pairs:[pair], bbRunMode:'road' };
    const frames = [], timeouts = [];
    let token = 0, attacks = 0;
    const context = vm.createContext({
      S, window:{BlazingUltimate:{tickBurn:()=>null}}, W:960, BATTLE_BOUNDS:{ top:275, bottom:512 }, performance:{now:()=>0},
      beginActionToken:()=>++token, actionTokenAlive:value=>value===token, armActionWatchdog(){},
      pairAlive:()=>true, ensureFront(){}, front:value=>value, hits:()=>true, normalShape:()=>({}),
      clampToBattlefield:value=>value, d:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), resolveEnemyOverlap(){},
      requestAnimationFrame:callback=>frames.push(callback), setTimeout:callback=>timeouts.push(callback),
      cpuAttack:()=>attacks++
    });
    vm.runInContext(cpuTurn + '\ncpuTurn();', context);
    const cancel = () => { token++; S.anim = null; S.ready = null; S.phase = 'charge'; };
    if (scenario === 'cancelled movement') cancel();
    frames.shift()(1500);
    if (scenario === 'cancelled windup') cancel();
    for (const callback of timeouts) callback();
    assert.equal(attacks, scenario === 'active turn' ? 1 : 0, entry + ' ' + scenario + ' hit count');
    if (scenario !== 'active turn') assert.equal(S.anim, null, 'stale enemy work restored animation');
    if (scenario === 'cancelled movement') assert.equal(enemy.x, 300, 'stale enemy work moved the actor');
    console.log('Enemy movement PASS:', entry, scenario);
  }
}
