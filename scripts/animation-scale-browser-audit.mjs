import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const base = process.env.BB_SMOKE_URL || 'http://127.0.0.1:3000/';
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    await page.goto(base, {waitUntil:'domcontentloaded'});
    const report = await page.evaluate(async () => {
      const runtime = window.BlazingCombatPresentation;
      const get = globalThis.eval;
      const idle = get('unitIdleFrames'), attack = get('unitAttackFrames'), renderable = get('getRenderableSprite');
      const packs = {
        Nio: [get('NIO_IDLE_FRAMES'), get('NIO_RUN_FRAMES'), get('NIO_ATTACK_FRAMES'), get('NIO_CAST_FRAMES')],
        'Johnny Fore': get('[JOHN_ART.idle, JOHN_ART.run, JOHN_ART.basic, JOHN_ART.jutsu]'),
        Itachi: [idle('Itachi'), get('ITACHI_RUN_FRAMES'), attack('Itachi','basic_attack'), attack('Itachi','jutsu')],
        Scorpion: [idle('Scorpion'), get('RECOVERY_SCORPION_RUN'), attack('Scorpion','basic_attack')],
        'Sadao Maou': get("['idle','run','basic_attack','special'].map(kind=>MAOU_RUNTIME.frames(kind))")
      };
      const sprites = window.BlazingBasicEnemySprites;
      await sprites.prepareMany(['ashbound','cinder_brute']);
      for (const [human,id] of [['Ashbound Foot Soldier','ashbound'], ['Cinder Brute','cinder_brute']]) {
        packs[human] = ['idle','run','attack'].map(action=>sprites.fixedFrames(id,action));
      }
      const report = {};
      for (const [actor, groups] of Object.entries(packs)) {
        const entries = Object.values(window.BLAZING_UNIT_DATA);
        const unit = entries.find(u=>u.display_name===actor);
        await Promise.all(groups.flatMap(frames=>frames.map(img=>runtime.decodeImage(img,actor))));
        const common = sprites.resolve(actor)?.fixed;
        const pivot = common ? 461/512 : 700/768;
        report[actor] = {
          fixed: unit.render?.frame_registration === 'fixed_canvas', pivot,
          sequences: groups.map(frames=>{
            const sizes = frames.map(img=>{
              const sprite=renderable(img,actor);
              const placement=runtime.spritePlacement(actor,sprite,groups[0],{baseHeight:100*(common?.scale ?? 1),footY:12});
              let final=runtime.approvedBodyPlacement(actor,sprite,{
                height:placement.height,width:placement.height*img.naturalWidth/img.naturalHeight,
                y:placement.y,depthScale:1
              });
              if(actor==='Johnny Fore'&&groups[1]===frames)final=get('johnRunPlacement')(final);
              const bounds=runtime.measureFrame(sprite);
              return {source:[img.naturalWidth,img.naturalHeight],height:final.height,pivotY:final.y+final.height*pivot,
                bodyRatio:bounds && bounds.bodyHeight/bounds.height};
            });
            const range=key=>[Math.min(...sizes.map(p=>p[key])),Math.max(...sizes.map(p=>p[key]))];
            // Offline pilot for Itachi's Basic only. Keep the first pose's
            // displayed canvas scale and compare the other poses at that scale.
            const pilot = actor==='Itachi' && frames===groups[2] ? {
              fixedHeight:sizes[0].height,
              maxCanvasHeightChange:Math.max(...sizes.map(p=>Math.abs(p.height-sizes[0].height))),
              bodyHeights:sizes.map(p=>p.bodyRatio*sizes[0].height)
            } : undefined;
            return { count:sizes.length, pilot, canvas:[...new Set(sizes.map(p=>p.source.join('x')))],
              heights:range('height'), pivotY:range('pivotY') };
          })
        };
      }
      return report;
    });
    for(const [actor,info] of Object.entries(report)) {
      assert.ok(info.sequences.every(group=>group.count>1), actor + ' must have decoded action sequences');
      if (['Nio','Johnny Fore','Sadao Maou','Ashbound Foot Soldier','Cinder Brute'].includes(actor)) {
        assert.equal(info.fixed,true,actor + ' fixed canvas registration');
        for(const group of info.sequences) {
          assert.equal(group.canvas.length,1,actor + ' mixed canvases in one sequence');
          assert.ok(group.heights[1]-group.heights[0]<.0001,actor + ' per-frame height drift');
          assert.ok(group.pivotY[1]-group.pivotY[0]<.0001,actor + ' per-frame pivot drift');
        }
      }
    }
    assert.ok(Math.abs(report['Cinder Brute'].sequences[0].heights[0]/report['Ashbound Foot Soldier'].sequences[0].heights[0]-1.18)<1e-6,
      'Common Fire authored size ratio');
    assert.ok(Math.abs(report['Johnny Fore'].sequences[1].heights[0]/report['Johnny Fore'].sequences[0].heights[0]-.98)<1e-6,
      'Johnny Fore authored run correction');
    console.log(name,JSON.stringify(report));
  } finally { await browser.close(); }
}
