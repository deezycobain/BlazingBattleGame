(() => {
  'use strict';

  // Offsets are world units at a tactical perspective scale of 1.
  // Only sockets and body bounds scale with actor size. Ground stays fixed
  // under the actor's world position, regardless of pose, facing or lift.
  const groundOffset = 12;
  const profiles = Object.freeze({
    Nio: { height: 96, width: 45, attackX: 33, attackY: -66 },
    ashbound: { height: 92, width: 46 },
    cinder_brute: { height: 94, width: 58 },
  });

  function depthAt(y) {
    return window.BlazingIronveil?.actorScale(y) ?? 1;
  }

  function ground(pos) {
    return { x: pos.x, y: pos.y + groundOffset * depthAt(pos.y) };
  }

  function body(pos, unit, facing = 1) {
    const profile = profiles[unit.bbBasicEnemyId] || profiles[unit.name] || {};
    const origin = ground(pos);
    const depth = depthAt(pos.y);
    const scale = depth * (unit.sizeScale || unit.renderScale || 1);
    const height = (profile.height ?? 96) * scale;
    const width = (profile.width ?? 45) * scale;
    const chest = { x: origin.x, y: origin.y - height * .66 };
    return {
      ground: origin,
      chest,
      head: { x: origin.x, y: origin.y - height * .94 },
      attack: {
        x: origin.x + facing * (profile.attackX ?? 22) * scale,
        y: profile.attackY === undefined ? chest.y : pos.y + profile.attackY * scale,
      },
      bounds: { x: origin.x - width / 2, y: origin.y - height, width, height },
    };
  }

  window.BlazingArenaAnchors = Object.freeze({ ground, body });
})();
