import assert from 'node:assert/strict';

// Passed directly to Playwright. Inspect the rendered SVG and its owning fighter.
export async function readChakraRings(probe = false) {
  const dock = document.getElementById('bbBattleDock');
  const front = globalThis.eval('front');
  const units = [...dock.querySelectorAll('.bb-dock-unit')].filter(button => button._bbPair);
  const info = button => {
    const unit = front(button._bbPair);
    const ring = button.querySelector('svg.bb-chakra-ring');
    const style = ring && getComputedStyle(ring);
    return {
      name: unit.name, max: unit.maxChakra, value: unit.chakra,
      style: ring?.dataset.style,
      charged: ring?.querySelectorAll('circle.charged').length,
      segments: ring?.querySelectorAll('circle').length,
      filled: ring?.querySelectorAll('circle.filled').length,
      numeric: button.querySelector(':scope>em')?.textContent?.trim() || '',
      visible: !!(ring?.getBoundingClientRect().width && style.visibility !== 'hidden' && style.display !== 'none'),
      noninteractive: style?.pointerEvents === 'none'
    };
  };
  async function waitForValue(button,value){
    const ring=button.querySelector('.bb-chakra-ring');
    if(ring?.dataset.style!=='orbs')return;
    const expected=Math.min(8,value),deadline=performance.now()+4000;
    while(Number(ring.dataset.chakra)!==expected){
      if(performance.now()>deadline)throw Error('Chakra visual transition did not settle at '+expected);
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  }
  window.BlazingBattleDock.sync();
  // The fixture can seed several seats immediately before this probe. Inspect
  // their rendered counts after each visual queue catches up to gameplay.
  await Promise.all(units.map(button=>waitForValue(button,front(button._bbPair).chakra)));
  const rings = units.map(info);
  if (!probe) return { rings };
  const active = units.find(button => button.classList.contains('active'));
  if (!active) throw Error('No active fighter to test Chakra segment updates');
  const unit = front(active._bbPair), original = unit.chakra;
  const reduced = original === 0 ? Math.min(1, unit.maxChakra) : original - 1;
  try {
    const tiers=[];
    if(active.querySelector('.bb-chakra-ring')?.dataset.style==='orbs'){
      for(let v=0;v<=Math.min(8,unit.maxChakra);v++){
        unit.chakra=v;window.BlazingBattleDock.sync();
        await waitForValue(active,v);tiers.push(info(active));
      }
      unit.chakra=original;window.BlazingBattleDock.sync();
    }
    await waitForValue(active,original);
    unit.chakra = reduced;
    window.BlazingBattleDock.sync();
    await waitForValue(active,reduced);
    return { rings, tiers, changed: info(active), delta: active.dataset.chakraChange,
      expectedDelta: reduced > original ? 'gain' : 'spend' };
  } finally {
    unit.chakra = original;
    window.BlazingBattleDock.sync();
  }
}

export function assertChakraRings(report, label) {
  assert.ok(report.rings.length > 0, label + ': missing Chakra portraits');
  for (const row of [...report.rings, ...(report.changed ? [report.changed] : []),...(report.tiers||[])]) {
    const slots=row.style==='orbs'?4:row.max;
    assert.equal(row.segments, slots, label + ': segment count ' + row.name);
    assert.equal(row.filled, Math.max(0, Math.min(slots, Math.trunc(row.value))), label + ': filled segments ' + row.name);
    assert.equal(row.charged,row.style==='orbs'?Math.max(0,Math.min(slots,Math.trunc(row.value)-4)):0,label+': charged slots '+row.name);
    assert.equal(row.numeric, '', label + ': legacy numeric Chakra overlay');
    assert.ok(row.visible && row.noninteractive, label + ': SVG visibility or pointer handling ' + row.name);
  }
  if (report.changed) {
    const original = report.rings.find(row => row.name === report.changed.name);
    if(original?.value<=8 || original?.style!=='orbs')assert.notEqual([report.changed.filled,report.changed.charged].join(','), [original?.filled,original?.charged].join(','), label + ': SVG did not update after Chakra changed');
    assert.equal(report.delta, report.expectedDelta, label + ': Chakra change feedback');
  }
}

