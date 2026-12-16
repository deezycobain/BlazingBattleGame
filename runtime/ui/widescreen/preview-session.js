(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const arena = document.documentElement.hasAttribute('data-bb-ironveil');
  const qa = params.get('qa') === '1';
  window.BlazingPreview = Object.freeze({ arena, qa });
  if (arena && qa) document.querySelector('link[rel="manifest"]').href = 'ironveil-qa.webmanifest';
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
