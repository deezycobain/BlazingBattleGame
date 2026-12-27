(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const arena = document.documentElement.hasAttribute('data-bb-ironveil');
  const dedicatedQa = document.documentElement.hasAttribute('data-bb-preview-qa');
  const unified = document.documentElement.hasAttribute('data-bb-unified');
  const qa = unified || dedicatedQa || params.get('qa') === '1';
  window.BlazingPreview = Object.freeze({ arena, qa, unified });
  // The unified entry shares the existing primary account with its battlefield.
  if (unified) return;
  // Keep old shared QA URLs valid, but install from a static, query-free page.
  if (qa && !dedicatedQa) {
    document.querySelector('link[rel="manifest"]').href = arena ? 'ironveil-qa.webmanifest' : 'widescreen-qa.webmanifest';
    const canonical = new URL(arena ? 'ironveil-qa.html' : 'widescreen-qa.html', location.href);
    params.delete('qa');
    canonical.search = params.toString();
    location.replace(canonical.href);
  }
  if (!arena && !qa) return;

  const prefix = arena ? (qa ? 'bbIronveilLayeredQaV1:' : 'bbIronveilLayeredV1:') : 'bbWidescreenQaV1:';
  const prototype = Storage.prototype;
  const { getItem, setItem, removeItem, key, clear } = prototype;
  const keys = storage => {
    const result = [];
    for (let i = 0, name; (name = key.call(storage, i)) !== null; i++) {
      if (name.startsWith(prefix)) result.push(name);
    }
    return result;
  };
  const namespaced = name => prefix + String(name);
  const isolated = storage => storage === localStorage || storage === sessionStorage;
  prototype.getItem = function (name) {
    return getItem.call(this, isolated(this) ? namespaced(name) : name);
  };
  prototype.setItem = function (name, value) {
    return setItem.call(this, isolated(this) ? namespaced(name) : name, value);
  };
  prototype.removeItem = function (name) {
    return removeItem.call(this, isolated(this) ? namespaced(name) : name);
  };
  prototype.clear = function () {
    if (!isolated(this)) return clear.call(this);
    for (const name of keys(this)) removeItem.call(this, name);
  };
})();
