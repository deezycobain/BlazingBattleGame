import assert from 'node:assert/strict';

// Passed directly to Playwright. Inspect the rendered SVG and its owning fighter.
export function readChakraRings(probe = false) {
  const dock = document.getElementById('bbBattleDock');
  const front = globalThis.eval('front');
  const units = [...dock.querySelectorAll('.bb-dock-unit')].filter(button => button._bbPair);
  const info = button => {
    const unit = front(button._bbPair);
    const ring = button.querySelector('svg.bb-chakra-ring');
    const style = ring && getComputedStyle(ring);
    return {
      name: unit.name, max: unit.maxChakra, value: unit.chakra,
      segments: ring?.querySelectorAll('circle').length,
      filled: ring?.querySelectorAll('circle.filled').length,
      numeric: button.querySelector(':scope>em')?.textContent?.trim() || '',
      visible: !!(ring?.getBoundingClientRect().width && style.visibility !== 'hidden' && style.display !== 'none'),
      noninteractive: style?.pointerEvents === 'none'
    };
  };
  window.BlazingBattleDock.sync();
  const rings = units.map(info);
  if (!probe) return { rings };
  const active = units.find(button => button.classList.contains('active'));
  if (!active) throw Error('No active fighter to test Chakra segment updates');
  const unit = front(active._bbPair), original = unit.chakra;
  const reduced = original === 0 ? Math.min(1, unit.maxChakra) : original - 1;
  try {
    unit.chakra = reduced;
    window.BlazingBattleDock.sync();
    return { rings, changed: info(active), delta: active.dataset.chakraChange,
      expectedDelta: reduced > original ? 'gain' : 'spend' };
  } finally {
    unit.chakra = original;
    window.BlazingBattleDock.sync();
  }
}

export function assertChakraRings(report, label) {
  assert.ok(report.rings.length > 0, label + ': missing Chakra portraits');
  for (const row of [...report.rings, ...(report.changed ? [report.changed] : [])]) {
    assert.equal(row.segments, row.max, label + ': segment count ' + row.name);
    assert.equal(row.filled, Math.max(0, Math.min(row.max, Math.trunc(row.value))), label + ': filled segments ' + row.name);
    assert.equal(row.numeric, '', label + ': legacy numeric Chakra overlay');
    assert.ok(row.visible && row.noninteractive, label + ': SVG visibility or pointer handling ' + row.name);
  }
  if (report.changed) {
    const original = report.rings.find(row => row.name === report.changed.name);
    assert.notEqual(report.changed.filled, original?.filled, label + ': SVG did not update after Chakra changed');
    assert.equal(report.delta, report.expectedDelta, label + ': Chakra change feedback');
  }
}
