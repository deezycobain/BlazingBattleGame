(() => {
  'use strict';
  const version = 1;
  const storageKey = 'bb.design-lab.v1';
  const categories = {
    confirmation: {
      style: ['Crescent Lock', ['Crescent Lock', 'Chakra Outline', 'Hybrid']],
      color: ['#ffc573', 'color'],
      thickness: [2, .5, 6, .5],
      opacity: [.8, .1, 1, .05],
      glow: [.2, 0, 1, .05],
      pulse: [.15, 0, 1, .05],
      marker: [true, 'boolean'],
    },
    geometry: {
      shape: ['Existing', ['Existing', 'Circle', 'Ellipse', 'Rectangle', 'Cone']],
      range: [100, 100, 200, 5],
      width: [100, 10, 1400, 1],
      depth: [100, 10, 1400, 1],
      offset: [0, -300, 600, 1],
      centered: [false, 'boolean'],
      thickness: [2, .5, 10, .5],
      corner: [0, 0, 100, 1],
      opacity: [.12, 0, .65, .01],
      color: ['#ffc573', 'color'],
      boundary: ['Solid', ['Solid', 'Gradient', 'Energy']],
    },
    amaterasu: {
      width: [340, 10, 1400, 1],
      depth: [440, 10, 1400, 1],
      offset: [220, -300, 600, 1],
      delay: [300, 0, 900, 10],
      stagger: [175, 0, 500, 5],
    },
  };
  const defaults = Object.fromEntries(Object.entries(categories).map(([name, fields]) =>
    [name, Object.fromEntries(Object.entries(fields).map(([key, [value]]) => [key, value]))]));
  for (const values of Object.values(defaults)) Object.freeze(values);
  Object.freeze(defaults);
  const empty = () => ({version, overrides: {}});
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const scopePattern = /^(global|[a-z0-9_-]{1,60}(\/(basic|jutsu|ultimate))?)$/;
  const reserved = new Set(['__proto__', 'constructor', 'prototype']);
  const validScope = scope => scopePattern.test(scope) && !reserved.has(scope);
  let config = empty();
  let presets = new Map();
  let cache = new Map();
  let experimental = false;
  let openPanel;

  function validate(candidate) {
    if (!record(candidate) || candidate.version !== version || !record(candidate.overrides) ||
        Object.keys(candidate).some(key => key !== 'version' && key !== 'overrides')) {
      throw new Error('Expected a version 1 Design Lab configuration.');
    }
    const result = empty();
    const scopes = Object.entries(candidate.overrides);
    if (scopes.length > 256) throw new Error('Too many override scopes.');
    for (const [scope, values] of scopes) {
      if (!validScope(scope) || !record(values)) throw new Error('Invalid scope: ' + scope);
      const clean = {};
      for (const [path, value] of Object.entries(values)) {
        const parts = path.split('.');
        const [category, key] = parts;
        const fields = own(categories, category) && categories[category];
        const field = fields && own(fields, key) && fields[key];
        if (parts.length !== 2 || !field || !validateValue(field, value)) {
          throw new Error('Invalid setting: ' + path);
        }
        clean[path] = value;
      }
      if (Object.keys(clean).length) result.overrides[scope] = clean;
    }
    return result;
  }

  function validateValue([, kind, max], value) {
    if (Array.isArray(kind)) return kind.includes(value);
    if (kind === 'color') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
    if (kind === 'boolean') return typeof value === 'boolean';
    return Number.isFinite(value) && value >= kind && value <= max;
  }

  function setConfig(next) {
    config = validate(next);
    cache = new Map();
  }

  function setField(scope, path, value) {
    const next = structuredClone(config);
    const values = next.overrides[scope] ??= {};
    if (value === undefined) delete values[path];
    else values[path] = value;
    setConfig(next);
  }

  function get(category, character = '', ability = '', inspect = false) {
    if (!experimental && !inspect) return defaults[category];
    const key = [category, character, ability].join(':');
    if (cache.has(key)) return cache.get(key);
    const fields = {...defaults[category]};
    for (const scope of [...new Set(['global', 'global/' + ability, character, character + '/' + ability])]) {
      const values = config.overrides[scope];
      if (!values) continue;
      for (const field of Object.keys(fields)) {
        const path = category + '.' + field;
        if (own(values, path)) fields[field] = values[path];
      }
    }
    Object.freeze(fields);
    cache.set(key, fields);
    return fields;
  }

  function mount(parent, scopes) {
    if (!parent || parent.querySelector('[data-bb-design-lab]')) return;
    const root = document.createElement('details');
    root.dataset.bbDesignLab = '';
    openPanel = root;
    root.innerHTML = '<summary>Targeting Design Lab</summary><div class="bb-lab-tools"></div>';
    const tools = root.lastChild;
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    const mode = document.createElement('label');
    mode.append(toggle, ' Apply experimental settings');
    const scope = document.createElement('select');
    scope.setAttribute('aria-label', 'Override scope');
    for (const [id, label] of [['global', 'All characters'], ...['basic', 'jutsu', 'ultimate'].map(tier => ['global/' + tier, 'All characters · ' + tier]), ...scopes]) {
      if (validScope(id)) scope.add(new Option(label, id));
    }
    const picker = document.createElement('select');
    picker.setAttribute('aria-label', 'Experimental preset');
    const name = document.createElement('input');
    name.placeholder = 'Preset name';
    name.setAttribute('aria-label', 'Preset name');
    name.maxLength = 60;
    const json = document.createElement('textarea');
    json.setAttribute('aria-label', 'Configuration JSON');
    json.rows = 4;
    json.spellcheck = false;
    const status = document.createElement('output');
    status.setAttribute('aria-live', 'polite');

    const builtin = new Map([['Reach +25%', 125], ['Reach +40%', 140], ['Reach +50%', 150], ['Forward reach', 125]]
      .map(([label, range]) => [label, {version, overrides: {'global/basic': {
        'geometry.range': range, ...(label === 'Forward reach' ? {'geometry.offset': 18} : {}),
      }}}]));
    // Global ability overrides are also inherited by each character.
    const fields = [];
    const refresh = () => {
      toggle.checked = experimental;
      for (const {category, key, input, reset} of fields) {
        const values = config.overrides[scope.value] ?? {};
        const path = category + '.' + key;
        const [character, ability] = scope.value.split('/');
        const value = get(category, character, ability, true)[key];
        if (input.type === 'checkbox') input.checked = value;
        else input.value = value;
        reset.disabled = !own(values, path);
      }
    };
    function refreshPresets() {
      picker.replaceChildren(new Option('Choose preset', ''));
      for (const label of [...builtin.keys(), ...presets.keys()]) picker.add(new Option(label, label));
    }
    const action = (label, callback) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        try { status.value = callback(); refresh(); }
        catch (error) { status.value = error.message; }
      });
      return button;
    };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (saved) {
        setConfig(saved.config);
        presets = new Map(Object.entries(saved.presets ?? {}).filter(([label]) => label.length <= 60 && !builtin.has(label))
          .map(([label, value]) => [label, validate(value)]));
      }
    } catch { status.value = 'Saved Design Lab settings could not be loaded.'; }
    const persist = () => localStorage.setItem(storageKey, JSON.stringify({config, presets: Object.fromEntries(presets)}));
    tools.append(mode, scope, picker, name,
      action('Save preset', () => {
        const label = name.value.trim();
        if (!label || builtin.has(label)) throw new Error('Enter a unique preset name.');
        presets.set(label, validate(config));
        persist(); refreshPresets(); picker.value = label;
        return 'Preset saved locally.';
      }),
      action('Save settings', () => { persist(); return 'Settings saved locally.'; }),
      action('Load settings', () => {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (!saved) throw new Error('No saved settings.');
        setConfig(saved.config);
        return 'Saved experimental configuration loaded.';
      }),
      action('Restore approved baseline', () => {
        setConfig(empty()); experimental = false; persist();
        return 'Approved baseline restored.';
      }),
      json,
      action('Export JSON', () => { json.value = JSON.stringify(config, null, 2); return 'Configuration exported to the JSON field.'; }),
      action('Import JSON', () => {
        if (json.value.length > 100000) throw new Error('Configuration exceeds 100 KB.');
        setConfig(JSON.parse(json.value));
        return 'Experimental configuration imported.';
      }), status);
    refreshPresets();
    picker.addEventListener('change', () => {
      const next = builtin.get(picker.value) ?? presets.get(picker.value);
      if (next) { setConfig(next); experimental = true; refresh(); }
    });
    toggle.addEventListener('change', () => { experimental = toggle.checked; refresh(); });
    scope.addEventListener('change', refresh);
    for (const [category, entries] of Object.entries(categories)) {
      const section = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = {confirmation: 'Enemy confirmation', geometry: 'Attack geometry', amaterasu: 'Amaterasu cascade'}[category];
      const labels = {
        range: 'Range', width: 'Width (world units)', depth: 'Depth (world units)',
        offset: 'Forward offset', centered: 'Center on target', corner: 'Corner radius',
        delay: 'First secondary delay (ms)', stagger: 'Secondary stagger (ms)',
      };
      section.append(summary);
      for (const [key, [, type, max, step]] of Object.entries(entries)) {
        const row = document.createElement('div');
        const label = document.createElement('label');
        label.append((labels[key] ?? key.replace(/^./, letter => letter.toUpperCase())) + ' ');
        const input = document.createElement(Array.isArray(type) ? 'select' : 'input');
        if (Array.isArray(type)) for (const option of type) input.add(new Option(option, option));
        else if (typeof type === 'number') {
          input.type = 'number'; input.min = type; input.max = max; input.step = step;
        } else input.type = type === 'boolean' ? 'checkbox' : 'color';
        const path = category + '.' + key;
        input.addEventListener('input', () => {
          const value = input.type === 'number' ? input.valueAsNumber : input.type === 'checkbox' ? input.checked : input.value;
          if (validateValue(entries[key], value)) {
            setField(scope.value, path, value);
            reset.disabled = false;
          }
        });
        const reset = action('Reset', () => { setField(scope.value, path); return key + ' reset to its inherited value.'; });
        label.append(input);
        row.append(label, reset);
        section.append(row);
        fields.push({category, key, input, reset});
      }
      root.append(section);
    }
    refresh();
    parent.append(root);
  }

  window.BlazingDesignLab = Object.freeze({mount, get, enabled: () => experimental, previewing: () => !!openPanel?.open});
})();
