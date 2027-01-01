(() => {
  'use strict';
  const radians = Math.PI / 180;
  const scaleFields = {
    circle: ['r'], rect: ['w', 'h', 'offset_x', 'offset_y'], square: ['s'],
    cone: ['r'], cross: ['l', 't'], donut: ['i', 'o'], pear: ['rear', 'reach', 'width'],
  };

  function geometry(original, config) {
    if (!original) return original;
    const scale = config.range / 100;
    const {depth, width, offset, corner} = config;
    let shape;
    switch (config.shape) {
      case 'Circle': shape = {type: 'circle', r: depth / 2}; break;
      case 'Ellipse': shape = {type: 'ellipse', rx: depth / 2, ry: width / 2}; break;
      case 'Rectangle': shape = {type: 'rect', w: depth, h: width}; break;
      case 'Cone':
        shape = {type: 'cone', r: depth, a: Math.min(180, 2 * Math.atan2(width / 2, depth) / radians) * radians};
        break;
      default:
        shape = {...original};
        // Legacy circular reach includes the standard 20-unit enemy radius.
        // Anchor the experimental multipliers to that effective reach.
        if (shape.type === 'circle') shape.r += 20;
    }
    for (const key of scaleFields[shape.type] ?? ['rx', 'ry']) {
      if (Number.isFinite(shape[key])) shape[key] *= scale;
    }
    if (shape.type === 'rect') shape.corner = Math.min(corner, shape.w / 2, shape.h / 2);
    return {...shape, labOffset: offset, lab: config};
  }

  function contains(shape, point) {
    const x = point.x - shape.labOffset;
    const y = point.y;
    const epsilon = 1e-7;
    if (shape.type === 'ellipse') return (x / shape.rx) ** 2 + (y / shape.ry) ** 2 <= 1 + epsilon;
    if (shape.type === 'rect') {
      const radius = shape.corner || 0;
      const dx = Math.abs(x - (shape.offset_x || 0)) - shape.w / 2;
      const dy = Math.abs(y - (shape.offset_y || 0)) - shape.h / 2;
      return dx <= epsilon && dy <= epsilon && Math.hypot(Math.max(0, dx + radius), Math.max(0, dy + radius)) <= radius + epsilon;
    }
    return null;
  }

  window.BlazingAttackGeometryLab = Object.freeze({geometry, contains});
})();
